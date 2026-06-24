"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Phone,
  MessageCircle,
  UserPlus,
  Trash2,
  User,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Radio,
  X,
  ShieldAlert,
} from "lucide-react";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  addedAt: number;
}

type GeoState = "idle" | "fetching" | "done" | "error";

// ─── Constants ─────────────────────────────────────────────────────────────────

const STORAGE_KEY = "panicpath_sos_contacts";
const MAX_CONTACTS = 5;

// ─── Helpers ───────────────────────────────────────────────────────────────────

function loadContacts(): EmergencyContact[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function saveContacts(contacts: EmergencyContact[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
  } catch {
    // Storage might be full — fail silently
  }
}

function sanitizePhone(raw: string): string {
  // Keep + prefix and digits only
  return raw.trim().replace(/[^\d+]/g, "");
}

function whatsappURL(phone: string, lat: number, lng: number): string {
  const msg = encodeURIComponent(
    `🚨 I am in an emergency. Please help immediately.\n\nMy live location: https://maps.google.com/?q=${lat},${lng}`
  );
  const number = phone.startsWith("+") ? phone.slice(1) : phone;
  return `https://wa.me/${number}?text=${msg}`;
}

function callURL(phone: string): string {
  return `tel:${phone}`;
}

// ─── Add contact form ──────────────────────────────────────────────────────────

function AddContactForm({
  onAdd,
  onCancel,
  existingCount,
}: {
  onAdd: (name: string, phone: string) => void;
  onCancel: () => void;
  existingCount: number;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});

  const validate = (): boolean => {
    const e: { name?: string; phone?: string } = {};
    if (!name.trim()) e.name = "Name is required";
    else if (name.trim().length < 2) e.name = "Name too short";

    const clean = sanitizePhone(phone);
    if (!clean) e.phone = "Phone number is required";
    else if (clean.replace("+", "").length < 7)
      e.phone = "Enter a valid phone number";

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onAdd(name.trim(), sanitizePhone(phone));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSubmit();
    if (e.key === "Escape") onCancel();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22 }}
      className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <UserPlus size={15} className="text-red-400" />
          <span className="text-white font-semibold text-sm">
            Add Emergency Contact
          </span>
        </div>
        <button
          onClick={onCancel}
          className="w-7 h-7 flex items-center justify-center rounded-lg border border-white/8 hover:border-white/20 text-white/40 hover:text-white transition-all duration-200"
        >
          <X size={13} />
        </button>
      </div>

      {existingCount >= MAX_CONTACTS && (
        <div className="flex items-start gap-2 mb-4 px-3 py-2.5 rounded-lg bg-orange-500/10 border border-orange-500/25">
          <AlertTriangle size={13} className="text-orange-400 mt-0.5 flex-shrink-0" />
          <p className="text-orange-300 text-xs">
            Maximum {MAX_CONTACTS} contacts allowed. Remove one to add another.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {/* Name field */}
        <div>
          <label className="text-white/40 text-xs font-medium mb-1.5 block">
            Full Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
            }}
            onKeyDown={handleKeyDown}
            placeholder="e.g. Riya Sharma"
            autoFocus
            disabled={existingCount >= MAX_CONTACTS}
            className={`w-full bg-white/[0.05] border rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 outline-none transition-all duration-200 disabled:opacity-40 ${
              errors.name
                ? "border-red-500/60 focus:border-red-500"
                : "border-white/10 focus:border-red-500/50 focus:ring-1 focus:ring-red-500/20"
            }`}
          />
          {errors.name && (
            <p className="text-red-400 text-xs mt-1">{errors.name}</p>
          )}
        </div>

        {/* Phone field */}
        <div>
          <label className="text-white/40 text-xs font-medium mb-1.5 block">
            Phone Number
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
            }}
            onKeyDown={handleKeyDown}
            placeholder="e.g. +91 9876543210"
            disabled={existingCount >= MAX_CONTACTS}
            className={`w-full bg-white/[0.05] border rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/20 outline-none transition-all duration-200 disabled:opacity-40 ${
              errors.phone
                ? "border-red-500/60 focus:border-red-500"
                : "border-white/10 focus:border-red-500/50 focus:ring-1 focus:ring-red-500/20"
            }`}
          />
          {errors.phone && (
            <p className="text-red-400 text-xs mt-1">{errors.phone}</p>
          )}
          <p className="text-white/20 text-[10px] mt-1.5">
            Include country code for WhatsApp (e.g. +91 for India)
          </p>
        </div>

        {/* Buttons */}
        <div className="flex gap-2 pt-1">
          <button
            onClick={onCancel}
            className="flex-1 text-xs font-semibold text-white/50 hover:text-white bg-white/5 hover:bg-white/10 border border-white/8 hover:border-white/20 px-4 py-2.5 rounded-xl transition-all duration-200"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={existingCount >= MAX_CONTACTS}
            className="flex-1 flex items-center justify-center gap-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2.5 rounded-xl transition-colors duration-200"
          >
            <UserPlus size={13} />
            Save Contact
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Contact card ──────────────────────────────────────────────────────────────

function ContactCard({
  contact,
  index,
  onDelete,
  onSendSOS,
  geoState,
  userLat,
  userLng,
}: {
  contact: EmergencyContact;
  index: number;
  onDelete: (id: string) => void;
  onSendSOS: (contact: EmergencyContact) => void;
  geoState: GeoState;
  userLat: number | null;
  userLng: number | null;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const canWhatsApp = geoState === "done" && userLat !== null && userLng !== null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20, height: 0, marginBottom: 0 }}
      transition={{ delay: index * 0.05, duration: 0.25 }}
      className="rounded-2xl border border-white/8 bg-white/[0.03] p-4"
    >
      {/* Top row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Avatar */}
          <div className="flex-shrink-0 w-9 h-9 rounded-full bg-red-500/15 border border-red-500/25 flex items-center justify-center">
            <span className="text-red-400 text-sm font-bold">
              {contact.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-white font-semibold text-sm truncate">
              {contact.name}
            </p>
            <p className="text-white/40 text-xs mt-0.5 font-mono">
              {contact.phone}
            </p>
          </div>
        </div>

        {/* Delete */}
        <AnimatePresence mode="wait">
          {confirmDelete ? (
            <motion.div
              key="confirm"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex items-center gap-1.5"
            >
              <span className="text-white/40 text-[10px]">Remove?</span>
              <button
                onClick={() => onDelete(contact.id)}
                className="text-[10px] font-bold text-white bg-red-600 hover:bg-red-500 px-2 py-1 rounded-lg transition-colors duration-200"
              >
                Yes
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="text-[10px] font-bold text-white/50 hover:text-white bg-white/5 hover:bg-white/10 px-2 py-1 rounded-lg transition-colors duration-200"
              >
                No
              </button>
            </motion.div>
          ) : (
            <motion.button
              key="trash"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDelete(true)}
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-white/8 hover:border-red-500/40 text-white/25 hover:text-red-400 transition-all duration-200"
            >
              <Trash2 size={12} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 mt-3">
        {/* Call */}
        <a
          href={callURL(contact.phone)}
          className="flex items-center justify-center gap-1.5 flex-1 text-xs font-semibold text-white/70 hover:text-white bg-white/5 hover:bg-white/10 border border-white/8 hover:border-white/20 px-3 py-2 rounded-xl transition-all duration-200"
        >
          <Phone size={12} className="text-green-400" />
          Call
        </a>

        {/* WhatsApp SOS */}
        <button
          onClick={() => onSendSOS(contact)}
          disabled={!canWhatsApp}
          title={
            geoState === "fetching"
              ? "Getting your location…"
              : geoState === "error"
              ? "Location unavailable"
              : "Send WhatsApp SOS with your location"
          }
          className="flex items-center justify-center gap-1.5 flex-1 text-xs font-bold text-white bg-green-700 hover:bg-green-600 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2 rounded-xl transition-colors duration-200"
        >
          {geoState === "fetching" ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <MessageCircle size={12} />
          )}
          WhatsApp SOS
        </button>
      </div>
    </motion.div>
  );
}

// ─── Empty state ───────────────────────────────────────────────────────────────

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center py-12 gap-4 text-center"
    >
      <div className="w-14 h-14 rounded-full bg-white/[0.04] border border-white/8 flex items-center justify-center">
        <User size={22} className="text-white/20" />
      </div>
      <div>
        <p className="text-white/50 text-sm font-medium mb-1">
          No emergency contacts yet
        </p>
        <p className="text-white/25 text-xs leading-relaxed max-w-[200px]">
          Add contacts to call or send your location in one tap
        </p>
      </div>
      <button
        onClick={onAdd}
        className="flex items-center gap-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 px-4 py-2 rounded-xl transition-colors duration-200"
      >
        <UserPlus size={13} />
        Add First Contact
      </button>
    </motion.div>
  );
}

// ─── SOS broadcast bar ─────────────────────────────────────────────────────────

function BroadcastBar({
  contacts,
  geoState,
  userLat,
  userLng,
  onBroadcast,
}: {
  contacts: EmergencyContact[];
  geoState: GeoState;
  userLat: number | null;
  userLng: number | null;
  onBroadcast: () => void;
}) {
  if (contacts.length < 2) return null;
  const canBroadcast =
    geoState === "done" && userLat !== null && userLng !== null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-red-500/25 bg-red-500/8 p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldAlert size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-white text-xs font-bold mb-0.5">
              Broadcast SOS to All
            </p>
            <p className="text-white/35 text-[11px] leading-relaxed">
              Opens WhatsApp for each contact with your location
            </p>
          </div>
        </div>
        <button
          onClick={onBroadcast}
          disabled={!canBroadcast}
          className="flex-shrink-0 flex items-center gap-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2 rounded-xl transition-colors duration-200"
        >
          <Radio size={12} />
          SOS All
        </button>
      </div>
    </motion.div>
  );
}

// ─── Toast ─────────────────────────────────────────────────────────────────────

function Toast({
  message,
  type,
}: {
  message: string;
  type: "success" | "error";
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.2 }}
      className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold shadow-xl whitespace-nowrap ${
        type === "success"
          ? "bg-green-900/80 border-green-500/40 text-green-300"
          : "bg-red-900/80 border-red-500/40 text-red-300"
      }`}
    >
      {type === "success" ? (
        <CheckCircle2 size={13} />
      ) : (
        <AlertTriangle size={13} />
      )}
      {message}
    </motion.div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────

export default function SOSPanel() {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Geolocation
  const [geoState, setGeoState] = useState<GeoState>("idle");
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);

  // Toast
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  // ── Load from localStorage on mount ──
  useEffect(() => {
    setMounted(true);
    setContacts(loadContacts());
  }, []);

  // ── Fetch geolocation once on mount ──
  const fetchLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoState("error");
      return;
    }
    setGeoState("fetching");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLat(pos.coords.latitude);
        setUserLng(pos.coords.longitude);
        setGeoState("done");
      },
      () => setGeoState("error"),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  useEffect(() => {
    fetchLocation();
  }, [fetchLocation]);

  // ── Auto-dismiss toast ──
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // ── Add contact ──
  const handleAdd = useCallback(
    (name: string, phone: string) => {
      const newContact: EmergencyContact = {
        id: crypto.randomUUID(),
        name,
        phone,
        addedAt: Date.now(),
      };
      const updated = [...contacts, newContact];
      setContacts(updated);
      saveContacts(updated);
      setShowForm(false);
      setToast({ message: `${name} added as emergency contact`, type: "success" });
    },
    [contacts]
  );

  // ── Delete contact ──
  const handleDelete = useCallback(
    (id: string) => {
      const updated = contacts.filter((c) => c.id !== id);
      setContacts(updated);
      saveContacts(updated);
      setToast({ message: "Contact removed", type: "success" });
    },
    [contacts]
  );

  // ── Send WhatsApp SOS to one contact ──
  const handleSendSOS = useCallback(
    (contact: EmergencyContact) => {
      if (userLat === null || userLng === null) {
        setToast({ message: "Location not available yet", type: "error" });
        return;
      }
      const url = whatsappURL(contact.phone, userLat, userLng);
      window.open(url, "_blank", "noopener,noreferrer");
    },
    [userLat, userLng]
  );

  // ── Broadcast SOS to all contacts (sequential window.open) ──
  const handleBroadcast = useCallback(() => {
    if (userLat === null || userLng === null) {
      setToast({ message: "Location not available", type: "error" });
      return;
    }
    contacts.forEach((contact, i) => {
      // Stagger opens to avoid popup blocker
      setTimeout(() => {
        const url = whatsappURL(contact.phone, userLat, userLng);
        window.open(url, "_blank", "noopener,noreferrer");
      }, i * 600);
    });
    setToast({
      message: `SOS sent to ${contacts.length} contact${contacts.length > 1 ? "s" : ""}`,
      type: "success",
    });
  }, [contacts, userLat, userLng]);

  // ─── Render ───────────────────────────────────────────────────────────────────

  if (!mounted) return null;

  return (
    <div className="flex flex-col gap-4">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-red-500/15 border border-red-500/25 flex items-center justify-center">
            <Radio size={15} className="text-red-400" />
          </div>
          <div>
            <h2 className="text-white font-bold text-sm">SOS Contacts</h2>
            <p className="text-white/30 text-[11px]">
              {contacts.length}/{MAX_CONTACTS} saved
            </p>
          </div>
        </div>

        {/* Geo status badge */}
        <div className="flex items-center gap-1.5">
          {geoState === "fetching" && (
            <span className="flex items-center gap-1.5 text-[10px] text-blue-400 font-semibold">
              <Loader2 size={10} className="animate-spin" />
              Locating…
            </span>
          )}
          {geoState === "done" && (
            <span className="flex items-center gap-1.5 text-[10px] text-green-400 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
              Location ready
            </span>
          )}
          {geoState === "error" && (
            <button
              onClick={fetchLocation}
              className="flex items-center gap-1.5 text-[10px] text-orange-400 font-semibold hover:text-orange-300 transition-colors"
            >
              <AlertTriangle size={10} />
              No location · Retry
            </button>
          )}

          {/* Add button */}
          {!showForm && contacts.length < MAX_CONTACTS && (
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 px-3 py-1.5 rounded-lg transition-colors duration-200 ml-2"
            >
              <UserPlus size={12} />
              Add
            </button>
          )}
        </div>
      </div>

      {/* ── Broadcast bar ── */}
      <BroadcastBar
        contacts={contacts}
        geoState={geoState}
        userLat={userLat}
        userLng={userLng}
        onBroadcast={handleBroadcast}
      />

      {/* ── Add contact form ── */}
      <AnimatePresence>
        {showForm && (
          <AddContactForm
            onAdd={handleAdd}
            onCancel={() => setShowForm(false)}
            existingCount={contacts.length}
          />
        )}
      </AnimatePresence>

      {/* ── Contacts list ── */}
      <AnimatePresence mode="popLayout">
        {contacts.length === 0 && !showForm ? (
          <EmptyState key="empty" onAdd={() => setShowForm(true)} />
        ) : (
          contacts.map((contact, i) => (
            <ContactCard
              key={contact.id}
              contact={contact}
              index={i}
              onDelete={handleDelete}
              onSendSOS={handleSendSOS}
              geoState={geoState}
              userLat={userLat}
              userLng={userLng}
            />
          ))
        )}
      </AnimatePresence>

      {/* ── Location disclaimer ── */}
      {geoState === "error" && contacts.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-orange-500/8 border border-orange-500/20"
        >
          <AlertTriangle size={13} className="text-orange-400 flex-shrink-0 mt-0.5" />
          <p className="text-orange-300/80 text-[11px] leading-relaxed">
            Location unavailable. WhatsApp SOS will not include your coordinates.
            Grant location access and tap retry above.
          </p>
        </motion.div>
      )}

      {/* ── Footer note ── */}
      <p className="text-white/15 text-[10px] text-center leading-relaxed px-2">
        Contacts are stored locally on this device only · Never shared with any server
      </p>

      {/* ── Toast ── */}
      <AnimatePresence>
        {toast && <Toast key="toast" message={toast.message} type={toast.type} />}
      </AnimatePresence>
    </div>
  );
}