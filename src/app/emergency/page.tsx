"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Mic,
  MicOff,
  AlertTriangle,
  Flame,
  Car,
  Shield,
  CloudLightning,
  HeartPulse,
  MapPin,
  Phone,
  BookOpen,
  ChevronRight,
  Siren,
  CheckCircle2,
  XCircle,
  Info,
  ArrowLeft,
  Zap,
  X,
  Radio,
} from "lucide-react";
import Link from "next/link";
import EmergencyMap from "@/components/map/EmergencyMap";
import SOSPanel from "@/components/sos/SOSPanel";

// ─── Types ─────────────────────────────────────────────────────────────────────

type EmergencyType = "medical" | "fire" | "accident" | "crime" | "disaster";
type UrgencyLevel = "low" | "medium" | "high" | "critical";
type MapServiceType = "hospital" | "police" | "fire";

interface EmergencyResponse {
  emergencyType: EmergencyType;
  urgencyLevel: UrgencyLevel;
  immediateActions: string[];
  nextActions: string[];
  avoidActions: string[];
  advice: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  response?: EmergencyResponse;
  timestamp: Date;
  error?: boolean;
}

// ─── Config maps ───────────────────────────────────────────────────────────────

const URGENCY_CONFIG: Record<
  UrgencyLevel,
  { label: string; color: string; bg: string; border: string; dot: string }
> = {
  low: {
    label: "Low",
    color: "text-green-400",
    bg: "bg-green-500/10",
    border: "border-green-500/30",
    dot: "bg-green-400",
  },
  medium: {
    label: "Medium",
    color: "text-yellow-400",
    bg: "bg-yellow-500/10",
    border: "border-yellow-500/30",
    dot: "bg-yellow-400",
  },
  high: {
    label: "High",
    color: "text-orange-400",
    bg: "bg-orange-500/10",
    border: "border-orange-500/30",
    dot: "bg-orange-400",
  },
  critical: {
    label: "CRITICAL",
    color: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/30",
    dot: "bg-red-400",
  },
};

const EMERGENCY_TYPE_CONFIG: Record<
  EmergencyType,
  { label: string; icon: React.ReactNode; color: string }
> = {
  medical: {
    label: "Medical",
    icon: <HeartPulse size={14} />,
    color: "text-red-400",
  },
  fire: {
    label: "Fire",
    icon: <Flame size={14} />,
    color: "text-orange-400",
  },
  accident: {
    label: "Accident",
    icon: <Car size={14} />,
    color: "text-yellow-400",
  },
  crime: {
    label: "Crime",
    icon: <Shield size={14} />,
    color: "text-violet-400",
  },
  disaster: {
    label: "Disaster",
    icon: <CloudLightning size={14} />,
    color: "text-blue-400",
  },
};

// ─── Subcomponents ─────────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-end gap-3 max-w-2xl">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-red-600/20 border border-red-500/30 flex items-center justify-center">
        <Siren size={14} className="text-red-400" />
      </div>
      <div className="bg-white/[0.04] border border-white/8 rounded-2xl rounded-bl-sm px-4 py-3">
        <div className="flex items-center gap-1.5 h-4">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-white/40"
              animate={{ y: [0, -4, 0] }}
              transition={{
                duration: 0.7,
                repeat: Infinity,
                delay: i * 0.15,
                ease: "easeInOut",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function UserMessage({ msg, mounted }: { msg: Message; mounted: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex justify-end"
    >
      <div className="max-w-[75%] bg-red-600/20 border border-red-500/25 rounded-2xl rounded-br-sm px-4 py-3">
        <p className="text-white text-sm leading-relaxed">{msg.content}</p>
        <p className="text-white/25 text-[10px] mt-1.5 text-right">
          {mounted
            ? msg.timestamp.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : ""}
        </p>
      </div>
    </motion.div>
  );
}

function ResponseCard({ response }: { response: EmergencyResponse }) {
  const urgency = URGENCY_CONFIG[response.urgencyLevel];
  const eType = EMERGENCY_TYPE_CONFIG[response.emergencyType];
  const isCritical = response.urgencyLevel === "critical";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={`rounded-2xl border overflow-hidden ${
        isCritical
          ? "border-red-500/40 shadow-lg shadow-red-900/20"
          : "border-white/10"
      }`}
    >
      {/* Header bar */}
      <div
        className={`flex items-center justify-between px-4 py-3 ${urgency.bg} border-b ${urgency.border}`}
      >
        <div className="flex items-center gap-2.5">
          <span className={eType.color}>{eType.icon}</span>
          <span className="text-white font-semibold text-sm">
            {eType.label} Emergency
          </span>
        </div>
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${urgency.bg} border ${urgency.border}`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${urgency.dot} ${
              isCritical ? "animate-pulse" : ""
            }`}
          />
          <span className={`text-xs font-bold ${urgency.color}`}>
            {urgency.label}
          </span>
        </div>
      </div>

      <div className="bg-white/[0.02] divide-y divide-white/5">
        {/* Immediate actions */}
        <div className="px-4 py-4">
          <div className="flex items-center gap-2 mb-3">
            <Zap size={13} className="text-red-400" />
            <span className="text-red-400 text-xs font-bold uppercase tracking-widest">
              Do Right Now
            </span>
          </div>
          <ol className="flex flex-col gap-2">
            {response.immediateActions.map((action, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center text-red-400 text-[10px] font-black mt-0.5">
                  {i + 1}
                </span>
                <span className="text-white text-sm leading-relaxed">
                  {action}
                </span>
              </li>
            ))}
          </ol>
        </div>

        {/* Next actions */}
        {response.nextActions.length > 0 && (
          <div className="px-4 py-4">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 size={13} className="text-green-400" />
              <span className="text-green-400 text-xs font-bold uppercase tracking-widest">
                Then Do This
              </span>
            </div>
            <ul className="flex flex-col gap-2">
              {response.nextActions.map((action, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <ChevronRight
                    size={14}
                    className="text-green-400/60 flex-shrink-0 mt-0.5"
                  />
                  <span className="text-white/75 text-sm leading-relaxed">
                    {action}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Avoid actions */}
        {response.avoidActions.length > 0 && (
          <div className="px-4 py-4">
            <div className="flex items-center gap-2 mb-3">
              <XCircle size={13} className="text-orange-400" />
              <span className="text-orange-400 text-xs font-bold uppercase tracking-widest">
                Do NOT Do This
              </span>
            </div>
            <ul className="flex flex-col gap-2">
              {response.avoidActions.map((action, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="flex-shrink-0 text-orange-400/60 text-xs font-black mt-0.5">
                    ✕
                  </span>
                  <span className="text-white/65 text-sm leading-relaxed">
                    {action}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Advice */}
        <div className="px-4 py-4">
          <div className="flex items-start gap-2.5">
            <Info size={14} className="text-blue-400 flex-shrink-0 mt-0.5" />
            <p className="text-white/55 text-xs leading-relaxed">
              {response.advice}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function AssistantMessage({ msg, mounted }: { msg: Message; mounted: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex items-start gap-3 max-w-2xl w-full"
    >
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-red-600/20 border border-red-500/30 flex items-center justify-center mt-0.5">
        <Siren size={14} className="text-red-400" />
      </div>
      <div className="flex-1 min-w-0">
        {msg.error ? (
          <div className="bg-orange-500/10 border border-orange-500/25 rounded-2xl rounded-tl-sm px-4 py-3">
            <p className="text-orange-300 text-sm">{msg.content}</p>
          </div>
        ) : msg.response ? (
          <ResponseCard response={msg.response} />
        ) : (
          <div className="bg-white/[0.04] border border-white/8 rounded-2xl rounded-tl-sm px-4 py-3">
            <p className="text-white/80 text-sm leading-relaxed">
              {msg.content}
            </p>
          </div>
        )}
        <p className="text-white/20 text-[10px] mt-1.5 ml-1">
          {mounted
            ? msg.timestamp.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : ""}
        </p>
      </div>
    </motion.div>
  );
}

function QuickActionBar({
  onOpenMap,
  onOpenSOS,
  onGuide,
}: {
  onOpenMap: (type: MapServiceType) => void;
  onOpenSOS: () => void;
  onGuide: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 px-4 py-3 border-b border-white/5 bg-black/40">
      <button
        onClick={() => onOpenMap("hospital")}
        className="flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white bg-white/5 hover:bg-white/10 border border-white/8 hover:border-white/20 px-3 py-1.5 rounded-lg transition-all duration-200"
      >
        <MapPin size={12} className="text-red-400" />
        Find Hospital
      </button>
      <button
        onClick={onOpenSOS}
        className="flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white bg-white/5 hover:bg-white/10 border border-white/8 hover:border-white/20 px-3 py-1.5 rounded-lg transition-all duration-200"
      >
        <Radio size={12} className="text-green-400" />
        Emergency Contact
      </button>
      <button
        onClick={onGuide}
        className="flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white bg-white/5 hover:bg-white/10 border border-white/8 hover:border-white/20 px-3 py-1.5 rounded-lg transition-all duration-200"
      >
        <BookOpen size={12} className="text-blue-400" />
        Offline Guide
      </button>
      <a
        href="tel:112"
        className="ml-auto flex items-center gap-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 px-3 py-1.5 rounded-lg transition-colors duration-200"
      >
        <Phone size={12} />
        Call 112
      </a>
    </div>
  );
}

// ─── Reusable modal shell ──────────────────────────────────────────────────────

function ModalShell({
  open,
  onClose,
  title,
  icon,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm"
          />

          {/* Panel */}
          <motion.div
            key="modal-panel"
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.97 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="fixed inset-x-4 bottom-0 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:bottom-8 z-50 w-full md:w-[600px] max-h-[88vh] flex flex-col rounded-t-2xl md:rounded-2xl border border-white/10 bg-[#0e0e0e] overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/8 flex-shrink-0">
              <div className="flex items-center gap-2">
                {icon}
                <span className="text-white font-semibold text-sm">{title}</span>
              </div>
              <button
                onClick={onClose}
                className="flex items-center justify-center w-7 h-7 rounded-lg border border-white/8 hover:border-white/20 text-white/40 hover:text-white transition-all duration-200"
                aria-label="Close"
              >
                <X size={14} />
              </button>
            </div>

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto p-4">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────

export default function EmergencyPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "",
      response: undefined,
      timestamp: new Date(),
      error: false,
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Modal states
  const [showMap, setShowMap] = useState(false);
  const [activeMapType, setActiveMapType] = useState<MapServiceType>("hospital");
  const [showSOS, setShowSOS] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // ── Scroll to bottom ──
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // ── Check voice support ──
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    setVoiceSupported(!!SpeechRecognition);
  }, []);

  // ── Replace welcome placeholder ──
  useEffect(() => {
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content:
          "I'm PanicPath. Describe your emergency clearly — what's happening, where you are, and how many people are involved. I'll give you immediate guidance.",
        timestamp: new Date(),
      },
    ]);
  }, []);

  // ── Quick action handlers ──
  const handleOpenMap = useCallback((type: MapServiceType) => {
    setActiveMapType(type);
    setShowMap(true);
  }, []);

  const handleCloseMap = useCallback(() => setShowMap(false), []);

  const handleOpenSOS = useCallback(() => setShowSOS(true), []);
  const handleCloseSOS = useCallback(() => setShowSOS(false), []);

  const handleGuide = useCallback(() => {
    alert("Offline emergency survival guides coming next");
  }, []);

  // ── Voice input ──
  const toggleVoice = useCallback(() => {
    if (!voiceSupported) return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (e: SpeechRecognitionEvent) => {
      const transcript = e.results[0][0].transcript;
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      inputRef.current?.focus();
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [isListening, voiceSupported]);

  // ── Send message ──
  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const data = await res.json();

      if (!res.ok || !data.response) {
        throw new Error(data.error || "Failed to get response");
      }

      const aiMsg: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "",
        response: data.response,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const errorMsg: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content:
          "Unable to reach the AI service right now. Please call 112 immediately if this is a life-threatening emergency.",
        timestamp: new Date(),
        error: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  }, [input, isLoading]);

  // ── Handle keyboard ──
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // ── Auto-resize textarea ──
  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
  };

  return (
    <main className="flex flex-col h-screen bg-[#080808] text-white antialiased overflow-hidden">
      {/* ── Top navbar ── */}
      <motion.header
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="flex items-center gap-3 px-4 md:px-6 py-3.5 border-b border-white/5 bg-black/60 backdrop-blur-md flex-shrink-0"
      >
        <Link
          href="/"
          className="flex items-center justify-center w-8 h-8 rounded-lg border border-white/8 hover:border-white/20 text-white/50 hover:text-white transition-all duration-200"
        >
          <ArrowLeft size={15} />
        </Link>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Siren size={18} className="text-red-500" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-red-500">
              <span className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-75" />
            </span>
          </div>
          <span className="font-bold text-base">
            Panic<span className="text-red-500">Path</span>
          </span>
          <span className="text-white/20 text-xs">/ Emergency Assistant</span>
        </div>

        <div className="ml-auto flex items-center gap-1.5 text-green-400 text-xs font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          AI Online
        </div>
      </motion.header>

      {/* ── Quick actions ── */}
      <QuickActionBar
        onOpenMap={handleOpenMap}
        onOpenSOS={handleOpenSOS}
        onGuide={handleGuide}
      />

      {/* ── Chat area ── */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6 space-y-5 scroll-smooth">
        <AnimatePresence initial={false}>
          {messages.map((msg) =>
            msg.role === "user" ? (
              <UserMessage key={msg.id} msg={msg} mounted={mounted} />
            ) : (
              <AssistantMessage key={msg.id} msg={msg} mounted={mounted} />
            )
          )}
        </AnimatePresence>

        {/* Typing indicator */}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              key="typing"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
            >
              <TypingIndicator />
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* ── Input area ── */}
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="flex-shrink-0 border-t border-white/5 bg-black/60 backdrop-blur-md px-4 md:px-6 py-4"
      >
        {/* Voice listening indicator */}
        <AnimatePresence>
          {isListening && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 mb-3 text-red-400 text-xs font-semibold"
            >
              <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
              Listening… speak your emergency
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-end gap-3">
          {/* Textarea */}
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="Describe your emergency… (e.g. 'Person collapsed, not breathing')"
              rows={1}
              disabled={isLoading}
              className="w-full resize-none bg-white/[0.05] border border-white/10 focus:border-red-500/50 focus:ring-1 focus:ring-red-500/20 rounded-xl px-4 py-3 text-sm text-white placeholder-white/25 outline-none transition-all duration-200 leading-relaxed disabled:opacity-50"
              style={{ minHeight: "46px", maxHeight: "140px" }}
            />
          </div>

          {/* Voice button */}
          {voiceSupported && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={toggleVoice}
              disabled={isLoading}
              className={`flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center border transition-all duration-200 disabled:opacity-40 ${
                isListening
                  ? "bg-red-500/20 border-red-500/50 text-red-400"
                  : "bg-white/5 border-white/10 hover:border-white/25 text-white/50 hover:text-white"
              }`}
              title={isListening ? "Stop recording" : "Voice input"}
            >
              {isListening ? <MicOff size={16} /> : <Mic size={16} />}
            </motion.button>
          )}

          {/* Send button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            className="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center bg-red-600 hover:bg-red-500 disabled:bg-white/10 disabled:text-white/20 text-white transition-all duration-200 shadow-lg shadow-red-900/30"
          >
            <Send size={15} />
          </motion.button>
        </div>

        <p className="text-white/15 text-[10px] mt-2.5 text-center">
          Not a substitute for emergency services · Always call 112 in
          life-threatening situations
        </p>
      </motion.div>

      {/* ── Map modal ── */}
      <ModalShell
        open={showMap}
        onClose={handleCloseMap}
        title="Nearby Emergency Services"
        icon={<MapPin size={15} className="text-red-400" />}
      >
        <EmergencyMap initialServiceType={activeMapType} />
      </ModalShell>

      {/* ── SOS modal ── */}
      <ModalShell
        open={showSOS}
        onClose={handleCloseSOS}
        title="SOS Emergency Contacts"
        icon={<Radio size={15} className="text-green-400" />}
      >
        <SOSPanel />
      </ModalShell>
    </main>
  );
}