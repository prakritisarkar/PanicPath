import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

// ─── Types ─────────────────────────────────────────────────────────────────────

type EmergencyType = "medical" | "fire" | "accident" | "crime" | "disaster";
type UrgencyLevel = "low" | "medium" | "high" | "critical";

interface EmergencyResponse {
  emergencyType: EmergencyType;
  urgencyLevel: UrgencyLevel;
  immediateActions: string[];
  nextActions: string[];
  avoidActions: string[];
  advice: string;
}

interface ChatRequestBody {
  message: string;
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const VALID_EMERGENCY_TYPES: EmergencyType[] = [
  "medical",
  "fire",
  "accident",
  "crime",
  "disaster",
];

const VALID_URGENCY_LEVELS: UrgencyLevel[] = [
  "low",
  "medium",
  "high",
  "critical",
];

const SYSTEM_PROMPT = `You are PanicPath, an AI emergency response assistant.
Your ONLY job is to assess emergency situations and return structured, actionable guidance.

STRICT RULES:
1. You must ALWAYS respond with a single valid JSON object — no markdown, no preamble, no explanation outside the JSON.
2. Every response must follow this exact schema:
{
  "emergencyType": "medical" | "fire" | "accident" | "crime" | "disaster",
  "urgencyLevel": "low" | "medium" | "high" | "critical",
  "immediateActions": [string, string, ...],  // 2–5 items, ordered by priority
  "nextActions": [string, string, ...],        // 2–4 items, what to do after immediate steps
  "avoidActions": [string, string, ...],       // 2–3 items, dangerous mistakes to avoid
  "advice": string                             // 1–2 sentences of calm, direct context
}

CONTENT RULES:
- immediateActions must be life-saving, specific, and executable in under 60 seconds each.
- Start each action with a strong imperative verb (Call, Press, Move, Apply, Shout).
- Keep every string under 12 words.
- urgencyLevel logic:
    critical = life is in immediate danger right now
    high     = serious risk, act within minutes
    medium   = stable but needs prompt attention
    low      = precautionary or non-life-threatening
- Never invent drug names, doses, or medical procedures you cannot verify.
- If the situation is ambiguous, classify conservatively (higher urgency).
- Never recommend actions that could cause harm (e.g. removing embedded objects, inducing vomiting without instruction).
- advice must be calm, factual, and free of alarm language.
- If the message contains no emergency context, return emergencyType "medical", urgencyLevel "low", and advice that asks for more detail.

You are saving lives. Be clear. Be fast. Be accurate.`;

// ─── Fallback response ──────────────────────────────────────────────────────────

function buildFallback(reason: string): EmergencyResponse {
  return {
    emergencyType: "medical",
    urgencyLevel: "high",
    immediateActions: [
      "Call 112 or your local emergency number immediately",
      "Stay calm and assess the situation",
      "Do not leave the affected person alone",
    ],
    nextActions: [
      "Describe the situation clearly to the dispatcher",
      "Unlock doors so responders can enter",
      "Gather any relevant medical information",
    ],
    avoidActions: [
      "Do not move an injured person unless in immediate danger",
      "Do not give food or water to an unconscious person",
    ],
    advice: `Unable to assess details (${reason}). Call emergency services immediately and follow dispatcher instructions.`,
  };
}

// ─── JSON extraction ────────────────────────────────────────────────────────────

function extractJSON(raw: string): string {
  // Strip markdown code fences if Gemini wraps in ```json ... ```
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) return fenced[1].trim();

  // Extract first { ... } block
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    return raw.slice(start, end + 1).trim();
  }

  return raw.trim();
}

// ─── Validation ─────────────────────────────────────────────────────────────────

function validateResponse(data: unknown): data is EmergencyResponse {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;

  if (!VALID_EMERGENCY_TYPES.includes(d.emergencyType as EmergencyType))
    return false;
  if (!VALID_URGENCY_LEVELS.includes(d.urgencyLevel as UrgencyLevel))
    return false;
  if (
    !Array.isArray(d.immediateActions) ||
    d.immediateActions.length < 1 ||
    d.immediateActions.some((a) => typeof a !== "string")
  )
    return false;
  if (
    !Array.isArray(d.nextActions) ||
    d.nextActions.some((a) => typeof a !== "string")
  )
    return false;
  if (
    !Array.isArray(d.avoidActions) ||
    d.avoidActions.some((a) => typeof a !== "string")
  )
    return false;
  if (typeof d.advice !== "string" || d.advice.trim().length === 0)
    return false;

  return true;
}

// ─── Route handler ──────────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse> {
  // ── 1. Parse request body ──
  let body: ChatRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body", response: buildFallback("malformed request") },
      { status: 400 }
    );
  }

  const message = body?.message?.trim();
  if (!message || typeof message !== "string") {
    return NextResponse.json(
      { error: "Missing or empty 'message' field", response: buildFallback("no message provided") },
      { status: 400 }
    );
  }

  // Enforce a reasonable input length to avoid prompt injection via giant payloads
  if (message.length > 2000) {
    return NextResponse.json(
      { error: "Message too long (max 2000 chars)", response: buildFallback("message too long") },
      { status: 413 }
    );
  }

  // ── 2. Validate API key ──
  const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) {
    console.error("[PanicPath] NEXT_PUBLIC_GEMINI_API_KEY is not set");
    return NextResponse.json(
      { error: "Server configuration error", response: buildFallback("service unavailable") },
      { status: 503 }
    );
  }

  // ── 3. Call Gemini ──
  try {
    const genAI = new GoogleGenerativeAI(apiKey);

    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: {
        temperature: 0.2,       // Low temperature — emergency advice must be consistent
        topP: 0.8,
        topK: 20,
        maxOutputTokens: 1024,
        responseMimeType: "application/json", // Ask Gemini to return JSON directly
      },
      systemInstruction: SYSTEM_PROMPT,
    });

    const result = await model.generateContent(message);
    const rawText = result.response.text();

    if (!rawText || rawText.trim().length === 0) {
      console.error("[PanicPath] Gemini returned empty response");
      return NextResponse.json(
        { response: buildFallback("empty AI response") },
        { status: 200 }
      );
    }

    // ── 4. Parse and validate ──
    let parsed: unknown;
    try {
      parsed = JSON.parse(extractJSON(rawText));
    } catch (parseErr) {
      console.error("[PanicPath] Failed to parse Gemini JSON:", rawText, parseErr);
      return NextResponse.json(
        { response: buildFallback("AI response parse error") },
        { status: 200 }
      );
    }

    if (!validateResponse(parsed)) {
      console.error("[PanicPath] Gemini response failed schema validation:", parsed);
      return NextResponse.json(
        { response: buildFallback("AI response schema mismatch") },
        { status: 200 }
      );
    }

    // ── 5. Return validated response ──
    return NextResponse.json({ response: parsed }, { status: 200 });

  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Unknown error";
    console.error("[PanicPath] Gemini API error:", message);

    // Surface rate limit errors explicitly
    if (message.includes("429") || message.toLowerCase().includes("quota")) {
      return NextResponse.json(
        { error: "Rate limit reached. Try again shortly.", response: buildFallback("rate limit") },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: "Emergency AI service temporarily unavailable", response: buildFallback("API error") },
      { status: 503 }
    );
  }
}

// Block non-POST methods
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}