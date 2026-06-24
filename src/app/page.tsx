"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Flame,
  Car,
  Shield,
  CloudLightning,
  HeartPulse,
  Phone,
  BookOpen,
  ChevronRight,
  Radio,
  Wifi,
  WifiOff,
  Siren,
} from "lucide-react";
import { useState } from "react";
import Link from "next/link";

// ─── Types ────────────────────────────────────────────────────────────────────

interface EmergencyCategory {
  id: string;
  label: string;
  icon: React.ReactNode;
  description: string;
  color: string;
  glow: string;
  border: string;
}

interface OfflineGuide {
  id: string;
  title: string;
  steps: string[];
  icon: React.ReactNode;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const EMERGENCY_CATEGORIES: EmergencyCategory[] = [
  {
    id: "medical",
    label: "Medical",
    icon: <HeartPulse size={28} />,
    description: "Heart attacks, unconsciousness, severe bleeding, overdose",
    color: "text-red-400",
    glow: "hover:shadow-red-900/60",
    border: "hover:border-red-500/70",
  },
  {
    id: "fire",
    label: "Fire",
    icon: <Flame size={28} />,
    description: "Structure fires, wildfires, gas leaks, chemical burns",
    color: "text-orange-400",
    glow: "hover:shadow-orange-900/60",
    border: "hover:border-orange-500/70",
  },
  {
    id: "accident",
    label: "Accident",
    icon: <Car size={28} />,
    description: "Vehicle collisions, trapped persons, road hazards",
    color: "text-yellow-400",
    glow: "hover:shadow-yellow-900/60",
    border: "hover:border-yellow-500/70",
  },
  {
    id: "crime",
    label: "Crime",
    icon: <Shield size={28} />,
    description: "Active threats, break-ins, assault, suspicious activity",
    color: "text-violet-400",
    glow: "hover:shadow-violet-900/60",
    border: "hover:border-violet-500/70",
  },
  {
    id: "disaster",
    label: "Disaster",
    icon: <CloudLightning size={28} />,
    description: "Earthquakes, floods, cyclones, building collapse",
    color: "text-blue-400",
    glow: "hover:shadow-blue-900/60",
    border: "hover:border-blue-500/70",
  },
];

const OFFLINE_GUIDES: OfflineGuide[] = [
  {
    id: "cpr",
    title: "CPR",
    icon: <HeartPulse size={16} />,
    steps: [
      "Call 112 immediately",
      "Tilt head, lift chin",
      "30 chest compressions",
      "2 rescue breaths",
      "Repeat until help arrives",
    ],
  },
  {
    id: "fire-escape",
    title: "Fire Escape",
    icon: <Flame size={16} />,
    steps: [
      "Alert everyone — shout FIRE",
      "Stay low under smoke",
      "Feel door before opening",
      "Use stairs, never lifts",
      "Meet at assembly point",
    ],
  },
  {
    id: "earthquake",
    title: "Earthquake",
    icon: <CloudLightning size={16} />,
    steps: [
      "Drop, Cover, Hold On",
      "Stay away from windows",
      "Do not run outside",
      "After shaking: check for gas",
      "Evacuate if structure unsafe",
    ],
  },
];

// ─── Sub-components ────────────────────────────────────────────────────────────

function PulsingDot() {
  return (
    <span className="relative flex h-2.5 w-2.5">
      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
    </span>
  );
}

function Navbar() {
  return (
    <motion.nav
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-10 py-4 bg-black/70 backdrop-blur-md border-b border-white/5"
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5">
        <div className="relative">
          <Siren size={22} className="text-red-500" />
          <span className="absolute -top-0.5 -right-0.5">
            <PulsingDot />
          </span>
        </div>
        <span className="text-white font-bold text-lg tracking-tight">
          Panic<span className="text-red-500">Path</span>
        </span>
      </div>

      {/* Nav links */}
      <div className="hidden md:flex items-center gap-8 text-sm text-white/50 font-medium">
        <a
          href="#categories"
          className="hover:text-white transition-colors duration-200"
        >
          Emergency Types
        </a>
        <a
          href="#guides"
          className="hover:text-white transition-colors duration-200"
        >
          Offline Guides
        </a>
        <a
          href="#about"
          className="hover:text-white transition-colors duration-200"
        >
          About
        </a>
      </div>

      {/* Emergency CTA */}
      <Link href="/emergency">
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors duration-200"
        >
          <Phone size={14} />
          Emergency
        </motion.button>
      </Link>
    </motion.nav>
  );
}

function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden px-6 pt-20">
      {/* Background grid */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      {/* Radial red glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-red-700/10 blur-[120px] pointer-events-none" />

      <div className="relative z-10 max-w-4xl mx-auto text-center">
        {/* Status badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="inline-flex items-center gap-2 border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-semibold uppercase tracking-widest px-4 py-1.5 rounded-full mb-8"
        >
          <PulsingDot />
          AI Emergency Response — Always On
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.6 }}
          className="text-5xl md:text-7xl font-black text-white leading-[1.05] tracking-tight mb-6"
        >
          Every second
          <br />
          <span className="text-red-500">counts.</span>
        </motion.h1>

        {/* Sub-headline */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="text-white/50 text-lg md:text-xl max-w-xl mx-auto leading-relaxed mb-10"
        >
          AI-powered emergency guidance, instant service location, and offline
          survival protocols — available the moment you need them most.
        </motion.p>

        {/* CTA group */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.5 }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          <Link href="/emergency">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="group flex items-center gap-2.5 bg-red-600 hover:bg-red-500 text-white font-bold text-base px-8 py-4 rounded-xl shadow-lg shadow-red-900/40 transition-all duration-200"
            >
              <AlertTriangle size={18} />
              Get Emergency Help
              <ChevronRight
                size={16}
                className="group-hover:translate-x-1 transition-transform duration-200"
              />
            </motion.button>
          </Link>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              document
                .getElementById("guides")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
            className="flex items-center gap-2.5 border border-white/10 hover:border-white/25 text-white/70 hover:text-white font-semibold text-base px-8 py-4 rounded-xl transition-all duration-200"
          >
            <BookOpen size={16} />
            View Offline Guides
          </motion.button>
        </motion.div>

        {/* Stats strip */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 0.6 }}
          className="flex flex-wrap justify-center gap-8 mt-16 text-center"
        >
          {[
            { value: "< 3s", label: "AI response time" },
            { value: "5", label: "Emergency types" },
            { value: "100%", label: "Works offline" },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col gap-1">
              <span className="text-2xl font-black text-white">
                {stat.value}
              </span>
              <span className="text-xs text-white/35 uppercase tracking-widest">
                {stat.label}
              </span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function EmergencyCategoryCards() {
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <section id="categories" className="py-24 px-6 max-w-6xl mx-auto">
      {/* Section header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="mb-14"
      >
        <p className="text-red-500 text-xs font-bold uppercase tracking-widest mb-3">
          Emergency Types
        </p>
        <h2 className="text-3xl md:text-4xl font-black text-white">
          What's your situation?
        </h2>
        <p className="text-white/40 mt-3 text-base max-w-md">
          Select your emergency type and get instant, AI-guided steps tailored
          to the crisis.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {EMERGENCY_CATEGORIES.map((cat, i) => (
          <Link href="/emergency" key={cat.id}>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, duration: 0.45 }}
              onHoverStart={() => setHovered(cat.id)}
              onHoverEnd={() => setHovered(null)}
              className={`relative group cursor-pointer rounded-2xl border border-white/8 bg-white/[0.03] p-6 flex flex-col gap-4 transition-all duration-300 hover:shadow-xl hover:bg-white/[0.06] ${cat.glow} ${cat.border}`}
            >
              {/* Icon */}
              <div className={`${cat.color} transition-transform duration-300 group-hover:scale-110`}>
                {cat.icon}
              </div>

              {/* Label */}
              <div>
                <h3 className="text-white font-bold text-base mb-1.5">
                  {cat.label}
                </h3>
                <p className="text-white/35 text-xs leading-relaxed">
                  {cat.description}
                </p>
              </div>

              {/* Arrow reveal */}
              <AnimatePresence>
                {hovered === cat.id && (
                  <motion.div
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -6 }}
                    transition={{ duration: 0.2 }}
                    className={`flex items-center gap-1.5 text-xs font-semibold ${cat.color}`}
                  >
                    Get guidance
                    <ChevronRight size={13} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function OfflineGuidePreview() {
  const [activeGuide, setActiveGuide] = useState<string>("cpr");
  const guide = OFFLINE_GUIDES.find((g) => g.id === activeGuide)!;

  return (
    <section id="guides" className="py-24 px-6 max-w-6xl mx-auto">
      <div className="rounded-3xl border border-white/8 bg-white/[0.02] overflow-hidden">
        <div className="grid md:grid-cols-2">
          {/* Left: info */}
          <div className="p-10 md:p-14 flex flex-col justify-center">
            <div className="flex items-center gap-2 mb-5">
              <WifiOff size={14} className="text-green-400" />
              <span className="text-green-400 text-xs font-bold uppercase tracking-widest">
                Works Offline
              </span>
            </div>

            <h2 className="text-3xl md:text-4xl font-black text-white leading-tight mb-4">
              Life-saving guides,
              <br />
              <span className="text-red-500">no signal needed.</span>
            </h2>
            <p className="text-white/40 text-sm leading-relaxed mb-8 max-w-sm">
              Critical emergency protocols are cached locally. When networks
              fail, PanicPath doesn't.
            </p>

            {/* Guide tabs */}
            <div className="flex flex-wrap gap-2">
              {OFFLINE_GUIDES.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setActiveGuide(g.id)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
                    activeGuide === g.id
                      ? "bg-red-600 text-white"
                      : "bg-white/5 text-white/50 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {g.icon}
                  {g.title}
                </button>
              ))}
            </div>
          </div>

          {/* Right: guide card */}
          <div className="border-t md:border-t-0 md:border-l border-white/8 p-10 md:p-14 flex flex-col justify-center bg-white/[0.02]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeGuide}
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.25 }}
              >
                <div className="flex items-center gap-2.5 mb-6">
                  <span className="text-red-400">{guide.icon}</span>
                  <h3 className="text-white font-bold text-lg">{guide.title} Protocol</h3>
                </div>

                <ol className="flex flex-col gap-3">
                  {guide.steps.map((step, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.07, duration: 0.3 }}
                      className="flex items-start gap-3.5"
                    >
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-red-500/15 border border-red-500/25 flex items-center justify-center text-red-400 text-xs font-black">
                        {i + 1}
                      </span>
                      <span className="text-white/65 text-sm leading-relaxed pt-0.5">
                        {step}
                      </span>
                    </motion.li>
                  ))}
                </ol>

                <div className="mt-8 flex items-center gap-2 text-xs text-white/25">
                  <Wifi size={12} />
                  Cached for offline use · Updated with latest protocols
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function SOSFloatingButton() {
  const [pressed, setPressed] = useState(false);

  const handleClick = () => {
    setPressed(true);
    window.location.href = "/emergency?sos=true";
  };

  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 1.1, type: "spring", stiffness: 260, damping: 20 }}
      className="fixed bottom-7 right-7 z-50"
    >
      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.93 }}
        onClick={handleClick}
        className={`relative flex items-center justify-center w-16 h-16 rounded-full shadow-2xl font-black text-white text-sm transition-colors duration-300 ${
          pressed ? "bg-red-400" : "bg-red-600 hover:bg-red-500"
        }`}
        style={{ boxShadow: "0 0 0 0 rgba(239,68,68,0.4)" }}
      >
        {/* Ripple rings */}
        <span className="absolute inset-0 rounded-full animate-ping bg-red-500 opacity-25" />
        <span
          className="absolute inset-0 rounded-full animate-ping bg-red-500 opacity-15"
          style={{ animationDelay: "0.4s" }}
        />

        <div className="relative flex flex-col items-center gap-0.5">
          <Radio size={18} />
          <span className="text-[10px] font-black tracking-widest">SOS</span>
        </div>
      </motion.button>

      {/* Tooltip */}
      <AnimatePresence>
        {!pressed && (
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="absolute right-[72px] top-1/2 -translate-y-1/2 bg-zinc-900 border border-white/10 text-white text-xs font-semibold px-3 py-1.5 rounded-lg whitespace-nowrap pointer-events-none"
          >
            Send SOS alert
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Footer() {
  return (
    <footer
      id="about"
      className="border-t border-white/5 py-10 px-6 text-center"
    >
      <div className="flex items-center justify-center gap-2 mb-3">
        <Siren size={16} className="text-red-500" />
        <span className="text-white font-bold text-sm">
          Panic<span className="text-red-500">Path</span>
        </span>
      </div>
      <p className="text-white/25 text-xs max-w-xs mx-auto leading-relaxed">
        AI-powered emergency response. Built for the moments that matter most.
        Always available — even offline.
      </p>
      <p className="text-white/15 text-xs mt-6">
        PanicPath is a hackathon project · Not a substitute for calling emergency services
      </p>
    </footer>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#080808] text-white antialiased">
      <Navbar />
      <HeroSection />
      <EmergencyCategoryCards />
      <OfflineGuidePreview />
      <Footer />
      <SOSFloatingButton />
    </main>
  );
}