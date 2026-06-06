import { useState, useEffect, useRef } from "react";
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence, useInView } from "framer-motion";
import { useNavigate } from "react-router-dom";

/* ── CONSTANTS ────────────────────────────────────────────────── */

const BOOT_LINES = [
  { text: "> INITIALIZING MOCROVERSE OS v2.0.26...",       delay: 0 },
  { text: "> LOADING QUANTUM GAMING ENGINE...",            delay: 0.4 },
  { text: "> ESTABLISHING MOROCCAN GRID CONNECTION...",    delay: 0.8 },
  { text: "> NEURAL NETWORK STATUS: ONLINE ✓",             delay: 1.2 },
  { text: "> SCANNING PLAYER DATABASE... 10,247 FOUND",    delay: 1.6 },
  { text: "> LOADING TOURNAMENT SYSTEM... DONE ✓",         delay: 2.0 },
  { text: "> ACTIVATING MOCROBOT AI CORE...",              delay: 2.4 },
  { text: "> WARNING: EXTREME GAMING DETECTED",            delay: 2.8 },
  { text: "> OVERRIDE ACCEPTED. LAUNCHING...",             delay: 3.2 },
  { text: "> ██████████████████████ 100%",                 delay: 3.6 },
  { text: "> ACCESS GRANTED. WELCOME GAMER.",              delay: 4.0 },
];

const FEATURES = [
  { icon: "📰", title: "Social Feed",       desc: "Share clips and gaming moments with 10K+ players.", stat: "50K+ posts",        color: "#7c3aed" },
  { icon: "💬", title: "Real-Time Chat",    desc: "WebSocket powered. Under 50ms latency.",            stat: "<50ms",             color: "#06b6d4" },
  { icon: "🎯", title: "Looking For Group", desc: "Find perfect teammates for ranked matches.",        stat: "1K+ active squads", color: "#a855f7" },
  { icon: "🏆", title: "Tournaments",       desc: "Compete and become a Moroccan legend.",             stat: "500+ tournaments",  color: "#22d3ee" },
  { icon: "👥", title: "Friend System",     desc: "Build your squad and dominate together.",           stat: "25K+ friendships",  color: "#7c3aed" },
  { icon: "🤖", title: "MocroBot AI",       desc: "Gemini-powered gaming assistant.",                  stat: "Powered by Gemini", color: "#06b6d4" },
  { icon: "🎬", title: "Clip Sharing",      desc: "Go viral with your best highlights.",               stat: "100K+ views",       color: "#a855f7" },
  { icon: "🔔", title: "Notifications",     desc: "Real-time alerts for everything that matters.",     stat: "Instant",           color: "#22d3ee" },
];

const STATS = [
  { value: 10247, suffix: "+", label: "Players",      icon: "👾" },
  { value: 50000, suffix: "+", label: "Clips Shared", icon: "🎬" },
  { value: 500,   suffix: "+", label: "Tournaments",  icon: "🏆" },
  { value: 25000, suffix: "+", label: "Friendships",  icon: "👥" },
];

const CHAT_MESSAGES = [
  { role: "user", text: "Best Valorant agent for ranked?" },
  { role: "bot",  text: "Jett or Reyna for solo carry 🎯 High impact, great escape tools." },
  { role: "user", text: "How do I rank up faster?" },
  { role: "bot",  text: "Play 2-3 agents max, focus on utility usage and communication 💪" },
  { role: "user", text: "Any Moroccan teams to watch?" },
  { role: "bot",  text: "Check the MocroVerse tournament section — top squads compete weekly! 🇲🇦" },
];

/* ── CURSOR GLOW ──────────────────────────────────────────────── */

function CursorGlow() {
  const [pos, setPos] = useState({ x: -400, y: -400 });
  useEffect(() => {
    const move = (e) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);
  return (
    <motion.div
      className="pointer-events-none fixed left-0 top-0 z-50 rounded-full"
      animate={{ x: pos.x - 200, y: pos.y - 200 }}
      transition={{ type: "spring", stiffness: 120, damping: 18 }}
      style={{
        width: 400,
        height: 400,
        background:
          "radial-gradient(circle, rgba(168,85,247,0.10) 0%, transparent 70%)",
      }}
    />
  );
}

/* ── FLOATING PARTICLES ───────────────────────────────────────── */

function FloatingParticles() {
  // Lazy useState (pure init) — react-hooks/purity rejects Math.random in useMemo.
  const [particles] = useState(() =>
    Array.from({ length: 40 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      size: Math.random() * 3 + 1,
      duration: Math.random() * 20 + 12,
      delay: Math.random() * 15,
      color: Math.random() > 0.5 ? "#a855f7" : "#06b6d4",
      opacity: Math.random() * 0.4 + 0.1,
    }))
  );
  const viewportH =
    typeof window !== "undefined" ? window.innerHeight : 800;
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: `${p.x}%`,
            bottom: -10,
            width: p.size,
            height: p.size,
            background: p.color,
          }}
          animate={{
            y: [0, -(viewportH + 40)],
            opacity: [0, p.opacity, p.opacity, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      ))}
    </div>
  );
}

/* ── HEX GRID BACKGROUND ──────────────────────────────────────── */

function HexGrid() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 opacity-10">
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="hex" x="0" y="0" width="56" height="48" patternUnits="userSpaceOnUse">
            <polygon
              points="28,4 52,16 52,40 28,52 4,40 4,16"
              fill="none"
              stroke="#7c3aed"
              strokeWidth="0.8"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hex)" />
      </svg>
    </div>
  );
}

/* ── GLITCH TEXT ──────────────────────────────────────────────── */

function GlitchText({ text, className }) {
  const [glitching, setGlitching] = useState(false);
  // Memoise a stable skew so it doesn't change every render.
  const [skew] = useState(() => Math.random() * 4 - 2);
  useEffect(() => {
    const interval = setInterval(() => {
      setGlitching(true);
      setTimeout(() => setGlitching(false), 150);
    }, 4000 + Math.random() * 3000);
    return () => clearInterval(interval);
  }, []);
  return (
    <span
      className={className}
      style={{
        filter: glitching
          ? "drop-shadow(2px 0 #ff0080) drop-shadow(-2px 0 #00ffff)"
          : "none",
        transform: glitching ? `skewX(${skew}deg)` : "none",
        transition: "filter 0.05s, transform 0.05s",
        display: "inline-block",
      }}
    >
      {text}
    </span>
  );
}

/* ── TYPEWRITER LINE ──────────────────────────────────────────── */

function TypewriterLine({ text, onDone }) {
  const [displayed, setDisplayed] = useState("");
  useEffect(() => {
    let i = 0;
    const t = setInterval(() => {
      i += 1;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(t);
        onDone?.();
      }
    }, 22);
    return () => clearInterval(t);
    // onDone is intentionally stable from the parent's closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return (
    <span className="font-mono text-sm text-green-400">
      {displayed}
      <span className="animate-pulse">▋</span>
    </span>
  );
}

/* ── BOOT SCREEN ──────────────────────────────────────────────── */

function BootScreen({ onComplete }) {
  const [visibleLines, setVisibleLines] = useState([]);
  const [currentLine, setCurrentLine] = useState(0);

  useEffect(() => {
    if (currentLine >= BOOT_LINES.length) {
      const finish = setTimeout(() => {
        setTimeout(onComplete, 800);
      }, 600);
      return () => clearTimeout(finish);
    }
    const line = BOOT_LINES[currentLine];
    const timer = setTimeout(
      () => {
        setVisibleLines((prev) => [...prev, line.text]);
        setCurrentLine((prev) => prev + 1);
      },
      currentLine === 0 ? 400 : 480
    );
    return () => clearTimeout(timer);
    // onComplete is read from the latest closure when the boot finishes —
    // we don't want this effect to re-run on every parent render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLine]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col items-start justify-center overflow-hidden bg-black px-12"
      exit={{ opacity: 0, scale: 1.05, filter: "blur(10px)" }}
      transition={{ duration: 0.8 }}
    >
      {/* Scanlines */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,255,0,0.015) 2px, rgba(0,255,0,0.015) 4px)",
        }}
      />

      {/* Top bar */}
      <div className="absolute left-12 right-12 top-6 flex items-center justify-between">
        <span className="font-mono text-xs tracking-widest text-green-500">
          MOCROVERSE_OS v2.0.26
        </span>
        <span className="animate-pulse font-mono text-xs text-green-500">
          ● BOOTING...
        </span>
      </div>

      {/* Boot lines */}
      <div className="w-full max-w-2xl space-y-2">
        {visibleLines.map((line, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className={`font-mono text-sm ${
              line.includes("✓")
                ? "text-green-400"
                : line.includes("WARNING")
                ? "text-yellow-400"
                : line.includes("GRANTED")
                ? "text-base font-bold text-cyan-400"
                : line.includes("██")
                ? "text-green-300"
                : "text-green-500"
            }`}
          >
            {line}
          </motion.div>
        ))}
        {currentLine < BOOT_LINES.length && (
          <TypewriterLine text={BOOT_LINES[currentLine]?.text || ""} />
        )}
      </div>

      {/* Bottom bar */}
      <div className="absolute bottom-6 left-12 right-12">
        <div className="mb-3 h-px bg-green-900" />
        <div className="flex justify-between font-mono text-xs text-green-800">
          <span>BIOS v4.2.1 | QUANTUM CORE x64</span>
          <span>🇲🇦 MOROCCAN GAMING NETWORK</span>
        </div>
      </div>
    </motion.div>
  );
}

/* ── COUNTUP ──────────────────────────────────────────────────── */

function CountUp({ target, suffix }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView) return undefined;
    let start = 0;
    const step = target / 80;
    const timer = setInterval(() => {
      start += step;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 1000 / 60);
    return () => clearInterval(timer);
  }, [inView, target]);
  return (
    <span ref={ref}>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
}

/* ── MOROCCO MAP ──────────────────────────────────────────────── */

function MoroccoMap() {
  // Stable border path shared between the fill stroke and the soft glow layer.
  const borderPath = `M 48,5
       L 55,5 L 60,6 L 65,8 L 67,11 L 65,14
       L 62,15 L 60,17 L 58,20 L 57,23
       L 60,24 L 63,23 L 66,24 L 68,27
       L 67,30 L 65,32 L 63,34 L 62,37
       L 60,39 L 58,40 L 55,41 L 53,43
       L 52,46 L 51,50 L 50,55 L 49,60
       L 48,65 L 47,70 L 46,75 L 45,80
       L 44,85 L 43,90 L 42,95
       L 22,95 L 20,90 L 19,85
       L 18,78 L 17,70 L 16,62
       L 15,54 L 15,47 L 16,42
       L 17,38 L 18,34 L 19,30
       L 20,26 L 20,22 L 21,18
       L 23,14 L 26,11 L 29,9
       L 33,7 L 38,6 L 43,5 L 48,5 Z`;

  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <svg
        viewBox="0 0 100 100"
        className="w-full"
        style={{ filter: "drop-shadow(0 0 20px rgba(124,58,237,0.4))" }}
      >
        {/* Border fill */}
        <path
          d={borderPath}
          fill="rgba(124,58,237,0.08)"
          stroke="#7c3aed"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
        {/* Glow duplicate */}
        <path
          d={borderPath}
          fill="none"
          stroke="#a855f7"
          strokeWidth="0.3"
          opacity="0.4"
        />

        {/* Atlantic coast */}
        <path
          d="M 20,22 L 18,30 L 17,38 L 16,48 L 15,58 L 16,68 L 18,78 L 20,88 L 22,95"
          fill="none"
          stroke="#06b6d4"
          strokeWidth="0.6"
          opacity="0.5"
          strokeDasharray="1 2"
        />
        {/* Mediterranean coast */}
        <path
          d="M 28,9 L 33,7 L 38,6 L 43,5 L 48,5 L 53,5 L 58,6 L 63,8 L 67,11"
          fill="none"
          stroke="#06b6d4"
          strokeWidth="0.6"
          opacity="0.5"
          strokeDasharray="1 2"
        />

        {/* Casablanca */}
        <circle cx="22" cy="42" r="1.2" fill="#a855f7" opacity="0.9">
          <animate attributeName="r" values="1.2;2.5;1.2" dur="2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0.3;0.9" dur="2s" repeatCount="indefinite" />
        </circle>
        <circle cx="22" cy="42" r="0.6" fill="#e879f9" />

        {/* Rabat */}
        <circle cx="20" cy="36" r="1" fill="#a855f7" opacity="0.9">
          <animate attributeName="r" values="1;2;1" dur="2.3s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0.3;0.9" dur="2.3s" repeatCount="indefinite" />
        </circle>
        <circle cx="20" cy="36" r="0.5" fill="#e879f9" />

        {/* Fes */}
        <circle cx="38" cy="28" r="1" fill="#a855f7" opacity="0.9">
          <animate attributeName="r" values="1;2;1" dur="1.8s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0.3;0.9" dur="1.8s" repeatCount="indefinite" />
        </circle>
        <circle cx="38" cy="28" r="0.5" fill="#e879f9" />

        {/* Tangier */}
        <circle cx="27" cy="10" r="1" fill="#a855f7" opacity="0.9">
          <animate attributeName="r" values="1;2;1" dur="2.5s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0.3;0.9" dur="2.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="27" cy="10" r="0.5" fill="#e879f9" />

        {/* Marrakech */}
        <circle cx="30" cy="58" r="1" fill="#a855f7" opacity="0.9">
          <animate attributeName="r" values="1;2;1" dur="2.1s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0.3;0.9" dur="2.1s" repeatCount="indefinite" />
        </circle>
        <circle cx="30" cy="58" r="0.5" fill="#e879f9" />

        {/* Agadir */}
        <circle cx="20" cy="72" r="1" fill="#a855f7" opacity="0.9">
          <animate attributeName="r" values="1;2;1" dur="2.7s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0.3;0.9" dur="2.7s" repeatCount="indefinite" />
        </circle>
        <circle cx="20" cy="72" r="0.5" fill="#e879f9" />

        {/* Meknes */}
        <circle cx="33" cy="31" r="0.8" fill="#a855f7" opacity="0.9">
          <animate attributeName="r" values="0.8;1.8;0.8" dur="3s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0.3;0.9" dur="3s" repeatCount="indefinite" />
        </circle>
        <circle cx="33" cy="31" r="0.4" fill="#e879f9" />

        {/* Oujda */}
        <circle cx="60" cy="26" r="0.8" fill="#a855f7" opacity="0.9">
          <animate attributeName="r" values="0.8;1.8;0.8" dur="2.2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0.3;0.9" dur="2.2s" repeatCount="indefinite" />
        </circle>
        <circle cx="60" cy="26" r="0.4" fill="#e879f9" />

        {/* Connection lines */}
        <line x1="20" y1="36" x2="22" y2="42" stroke="#7c3aed" strokeWidth="0.3" opacity="0.5" strokeDasharray="1 2" />
        <line x1="22" y1="42" x2="30" y2="58" stroke="#7c3aed" strokeWidth="0.3" opacity="0.5" strokeDasharray="1 2" />
        <line x1="20" y1="36" x2="27" y2="10" stroke="#7c3aed" strokeWidth="0.3" opacity="0.5" strokeDasharray="1 2" />
        <line x1="27" y1="10" x2="33" y2="31" stroke="#7c3aed" strokeWidth="0.3" opacity="0.5" strokeDasharray="1 2" />
        <line x1="33" y1="31" x2="38" y2="28" stroke="#7c3aed" strokeWidth="0.3" opacity="0.5" strokeDasharray="1 2" />
        <line x1="38" y1="28" x2="60" y2="26" stroke="#7c3aed" strokeWidth="0.3" opacity="0.5" strokeDasharray="1 2" />
        <line x1="30" y1="58" x2="20" y2="72" stroke="#7c3aed" strokeWidth="0.3" opacity="0.5" strokeDasharray="1 2" />

        {/* City labels */}
        <text x="24" y="41" fill="#22d3ee" fontSize="2.5" fontFamily="monospace">Casablanca</text>
        <text x="22" y="34" fill="#22d3ee" fontSize="2.5" fontFamily="monospace">Rabat</text>
        <text x="40" y="27" fill="#22d3ee" fontSize="2.5" fontFamily="monospace">Fes</text>
        <text x="29" y="9"  fill="#22d3ee" fontSize="2.5" fontFamily="monospace">Tangier</text>
        <text x="32" y="57" fill="#22d3ee" fontSize="2.5" fontFamily="monospace">Marrakech</text>
        <text x="22" y="71" fill="#22d3ee" fontSize="2.5" fontFamily="monospace">Agadir</text>
        <text x="35" y="30" fill="#22d3ee" fontSize="2.5" fontFamily="monospace">Meknes</text>
        <text x="62" y="25" fill="#22d3ee" fontSize="2.5" fontFamily="monospace">Oujda</text>
      </svg>
    </div>
  );
}

/* ── OS WINDOW ────────────────────────────────────────────────── */

function OSWindow({ title, children, delay = 0, color = "#7c3aed" }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85, y: 40 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ type: "spring", stiffness: 80, damping: 15, delay }}
      whileHover={{ scale: 1.02, zIndex: 10 }}
      className="relative overflow-hidden rounded-2xl border"
      style={{
        borderColor: `${color}40`,
        background: "rgba(5,5,20,0.85)",
        backdropFilter: "blur(20px)",
        boxShadow: `0 0 40px ${color}20, inset 0 0 40px ${color}05`,
      }}
    >
      <div
        className="flex items-center gap-2 border-b px-4 py-3"
        style={{ borderColor: `${color}30`, background: `${color}10` }}
      >
        <div className="flex gap-1.5">
          <div className="h-3 w-3 rounded-full bg-red-500/80" />
          <div className="h-3 w-3 rounded-full bg-yellow-500/80" />
          <div className="h-3 w-3 rounded-full bg-green-500/80" />
        </div>
        <span className="ml-2 font-mono text-xs" style={{ color }}>
          {title}
        </span>
        <div className="ml-auto flex gap-3 font-mono text-xs text-gray-600">
          <span>_</span>
          <span>□</span>
          <span>×</span>
        </div>
      </div>
      <div className="p-5">{children}</div>
    </motion.div>
  );
}

/* ── MOCROBOT CHAT ────────────────────────────────────────────── */

function MocroBotChat() {
  const [visible, setVisible] = useState(1);
  const [typing, setTyping] = useState(false);
  const inViewRef = useRef(null);
  const inView = useInView(inViewRef, { once: true });

  useEffect(() => {
    if (!inView) return undefined;
    const timeouts = [];
    const show = (i) => {
      if (i >= CHAT_MESSAGES.length) return;
      if (CHAT_MESSAGES[i].role === "bot") {
        setTyping(true);
        timeouts.push(
          setTimeout(() => {
            setTyping(false);
            setVisible(i + 1);
            timeouts.push(setTimeout(() => show(i + 1), 2000));
          }, 1500)
        );
      } else {
        setVisible(i + 1);
        timeouts.push(setTimeout(() => show(i + 1), 1200));
      }
    };
    timeouts.push(setTimeout(() => show(1), 800));
    return () => timeouts.forEach(clearTimeout);
  }, [inView]);

  return (
    <div ref={inViewRef} className="max-h-72 space-y-3 overflow-hidden">
      <AnimatePresence>
        {CHAT_MESSAGES.slice(0, visible).map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
            className={`flex ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {msg.role === "bot" && (
              <div className="mr-2 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-600 text-sm">
                🤖
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "rounded-tr-sm bg-purple-600/80 text-white"
                  : "rounded-tl-sm border border-purple-500/20 bg-gray-800/80 text-gray-200"
              }`}
            >
              {msg.text}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      {typing && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center gap-2"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-purple-600 text-sm">
            🤖
          </div>
          <div className="flex gap-1 rounded-2xl rounded-tl-sm border border-purple-500/20 bg-gray-800/80 px-4 py-3">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="h-1.5 w-1.5 rounded-full bg-purple-400"
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
              />
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

/* ── MAIN SCENE ───────────────────────────────────────────────── */

// Pre-seed the hero parallax stars ONCE per mount via lazy state — otherwise
// cursor-driven re-renders re-randomise 190 stars every mousemove frame.
function useParallaxLayers() {
  return useState(() =>
    [
      { depth: 0.02, count: 120, size: 1, opacity: 0.4, glow: "none" },
      { depth: 0.05, count: 50,  size: 2, opacity: 0.5, glow: "none" },
      { depth: 0.09, count: 20,  size: 3, opacity: 0.7, glow: "0 0 6px #a855f7" },
    ].map((layer) => ({
      ...layer,
      stars: Array.from({ length: layer.count }, () => ({
        left: Math.random() * 100,
        top: Math.random() * 100,
        color: Math.random() > 0.5 ? "#a855f7" : "#06b6d4",
      })),
    }))
  )[0];
}

// Hero letter scatter — also seeded once so they don't re-shuffle on every render.
function useLetterScatter() {
  return useState(() =>
    "MOCROVERSE".split("").map(() => ({
      x: (Math.random() - 0.5) * 1200,
      y: (Math.random() - 0.5) * 800,
      rotate: Math.random() * 360 - 180,
    }))
  )[0];
}

export default function DiscoverScene() {
  const [booted, setBooted] = useState(false);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const navigate = useNavigate();
  const parallaxLayers = useParallaxLayers();
  const scatter = useLetterScatter();
  const letters = "MOCROVERSE".split("");

  useEffect(() => {
    const move = (e) =>
      setCursor({
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      });
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#02020e] text-white">
      <HexGrid />
      <FloatingParticles />
      <CursorGlow />

      <AnimatePresence>
        {!booted && (
          <BootScreen key="boot" onComplete={() => setBooted(true)} />
        )}
      </AnimatePresence>

      {booted && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
        >
          {/* ── SECTION 1 : HERO ─────────────────────────────── */}
          <section className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 text-center">
            {/* Parallax layers (stars seeded once via lazy state) */}
            {parallaxLayers.map((layer, li) => (
              <div
                key={li}
                className="pointer-events-none absolute inset-0"
                style={{
                  transform: `translate(${cursor.x * layer.depth * -80}px, ${
                    cursor.y * layer.depth * -60
                  }px)`,
                  transition: "transform 0.08s ease-out",
                }}
              >
                {layer.stars.map((s, i) => (
                  <div
                    key={i}
                    className="absolute rounded-full"
                    style={{
                      left: `${s.left}%`,
                      top: `${s.top}%`,
                      width: layer.size,
                      height: layer.size,
                      background: s.color,
                      opacity: layer.opacity,
                      boxShadow: layer.glow,
                    }}
                  />
                ))}
              </div>
            ))}

            {/* Central pulsing orb */}
            <motion.div
              className="pointer-events-none absolute rounded-full"
              style={{
                width: 600,
                height: 600,
                top: "50%",
                left: "50%",
                background:
                  "radial-gradient(circle, rgba(124,58,237,0.12) 0%, transparent 70%)",
                transform: "translate(-50%,-50%)",
              }}
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            />

            {/* Letter assembly */}
            <div className="relative z-10 flex flex-wrap justify-center gap-0 md:gap-1">
              {letters.map((letter, i) => (
                <motion.span
                  key={i}
                  initial={{
                    x: scatter[i].x,
                    y: scatter[i].y,
                    opacity: 0,
                    scale: 0,
                    rotate: scatter[i].rotate,
                  }}
                  animate={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 0 }}
                  transition={{
                    type: "spring",
                    stiffness: 70,
                    damping: 12,
                    delay: i * 0.07 + 0.2,
                  }}
                  className="text-[12vw] font-black leading-none md:text-[9vw]"
                  style={{
                    background:
                      "linear-gradient(135deg, #e879f9 0%, #a855f7 40%, #06b6d4 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                    filter: "drop-shadow(0 0 25px rgba(168,85,247,0.7))",
                  }}
                >
                  {letter}
                </motion.span>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.1, duration: 0.8 }}
              className="relative z-10 mt-4"
            >
              <p className="text-lg font-light uppercase tracking-[0.4em] text-gray-400 md:text-2xl">
                Moroccan Gaming Universe
              </p>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: "100%" }}
                transition={{ delay: 1.5, duration: 1.2 }}
                className="mt-4 h-px bg-gradient-to-r from-transparent via-purple-500 to-transparent"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.8, duration: 0.6 }}
              className="relative z-10 mt-8 flex flex-wrap justify-center gap-4"
            >
              {["SYSTEM ONLINE", "AI ACTIVE", "10K+ PLAYERS"].map((badge, i) => (
                <motion.span
                  key={badge}
                  className="rounded-full border border-green-500/40 px-4 py-1.5 font-mono text-xs font-bold text-green-400"
                  style={{ background: "rgba(0,255,0,0.05)" }}
                  animate={{ opacity: [0.7, 1, 0.7] }}
                  transition={{ duration: 2, repeat: Infinity, delay: i * 0.4 }}
                >
                  ● {badge}
                </motion.span>
              ))}
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2.2 }}
              className="absolute bottom-10 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2"
            >
              <span className="font-mono text-xs uppercase tracking-widest text-gray-600">
                Scroll to explore
              </span>
              <motion.div
                className="flex h-10 w-6 items-start justify-center rounded-full border-2 border-purple-500/50 pt-2"
                animate={{
                  borderColor: [
                    "rgba(168,85,247,0.3)",
                    "rgba(168,85,247,0.8)",
                    "rgba(168,85,247,0.3)",
                  ],
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <motion.div
                  className="h-1.5 w-1.5 rounded-full bg-purple-400"
                  animate={{ y: [0, 16, 0], opacity: [1, 0, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
              </motion.div>
            </motion.div>
          </section>

          {/* ── SECTION 2 : MOROCCO MAP ──────────────────────── */}
          <section className="relative flex min-h-screen flex-col items-center justify-center px-6 py-20">
            <motion.div
              whileInView={{ opacity: 1, y: 0 }}
              initial={{ opacity: 0, y: 50 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="mb-16 text-center"
            >
              <span className="mb-4 block font-mono text-xs uppercase tracking-widest text-purple-400">
                ● NETWORK STATUS : LIVE
              </span>
              <GlitchText
                text="🇲🇦 The Moroccan Gaming Grid"
                className="text-4xl font-black text-white md:text-6xl"
              />
              <p className="mt-4 text-lg text-gray-500">
                Real-time player distribution across Morocco
              </p>
            </motion.div>

            <MoroccoMap />

            <motion.div
              whileInView={{ opacity: 1, scale: 1 }}
              initial={{ opacity: 0, scale: 0.8 }}
              viewport={{ once: true }}
              transition={{ delay: 0.5, type: "spring" }}
              className="mt-12 text-center"
            >
              <div
                className="text-6xl font-black"
                style={{
                  background: "linear-gradient(135deg, #a855f7, #06b6d4)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                <CountUp target={10247} suffix="+" />
              </div>
              <p className="mt-2 text-sm uppercase tracking-widest text-gray-400">
                Active Players Online
              </p>
            </motion.div>
          </section>

          {/* ── SECTION 3 : OS WINDOWS (FEATURES) ───────────── */}
          <section className="mx-auto min-h-screen max-w-6xl px-6 py-20">
            <motion.div
              whileInView={{ opacity: 1, y: 0 }}
              initial={{ opacity: 0, y: 40 }}
              viewport={{ once: true }}
              className="mb-16 text-center"
            >
              <span className="mb-4 block font-mono text-xs uppercase tracking-widest text-cyan-400">
                ● APPLICATIONS LOADED
              </span>
              <h2 className="text-4xl font-black text-white md:text-6xl">
                The Complete OS
              </h2>
              <p className="mt-4 text-lg text-gray-500">
                Everything a Moroccan gamer needs
              </p>
            </motion.div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {FEATURES.map((f, i) => (
                <OSWindow
                  key={f.title}
                  title={`mocroverse://${f.title.toLowerCase().replace(/ /g, "_")}`}
                  delay={i * 0.08}
                  color={f.color}
                >
                  <div className="flex items-start gap-4">
                    <motion.div
                      className="text-5xl"
                      animate={{ rotate: [0, 8, -8, 0] }}
                      transition={{ duration: 4, repeat: Infinity, delay: i * 0.6 }}
                    >
                      {f.icon}
                    </motion.div>
                    <div className="flex-1">
                      <h3 className="mb-1 text-lg font-bold text-white">
                        {f.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-gray-400">
                        {f.desc}
                      </p>
                      <motion.div
                        whileInView={{ width: "100%" }}
                        initial={{ width: "0%" }}
                        viewport={{ once: true }}
                        transition={{ duration: 1.2, delay: 0.3 + i * 0.05 }}
                        className="mt-3 h-0.5 rounded"
                        style={{
                          background: `linear-gradient(90deg, ${f.color}, transparent)`,
                        }}
                      />
                      <span
                        className="mt-2 block font-mono text-xs"
                        style={{ color: f.color }}
                      >
                        {f.stat}
                      </span>
                    </div>
                  </div>
                </OSWindow>
              ))}
            </div>
          </section>

          {/* ── SECTION 4 : LIVE STATS ───────────────────────── */}
          <section className="flex min-h-screen flex-col items-center justify-center px-6 py-20">
            <motion.div
              whileInView={{ opacity: 1, y: 0 }}
              initial={{ opacity: 0, y: 40 }}
              viewport={{ once: true }}
              className="mb-16 text-center"
            >
              <span className="mb-4 block font-mono text-xs uppercase tracking-widest text-purple-400">
                ● LIVE DATABASE METRICS
              </span>
              <h2 className="text-4xl font-black text-white md:text-6xl">
                By The Numbers
              </h2>
            </motion.div>

            <div className="grid w-full max-w-5xl grid-cols-2 gap-6 md:grid-cols-4">
              {STATS.map((s, i) => (
                <motion.div
                  key={s.label}
                  whileInView={{ opacity: 1, y: 0 }}
                  initial={{ opacity: 0, y: 60 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.12, type: "spring", stiffness: 80 }}
                  whileHover={{ scale: 1.06, y: -4 }}
                  className="relative cursor-default overflow-hidden rounded-3xl border border-purple-500/20 bg-purple-500/5 p-8 text-center"
                >
                  <div
                    className="absolute inset-0 opacity-0 transition-opacity duration-500 hover:opacity-100"
                    style={{
                      background:
                        "radial-gradient(circle at 50% 50%, rgba(168,85,247,0.1), transparent 70%)",
                    }}
                  />
                  <div className="mb-3 text-3xl">{s.icon}</div>
                  <div
                    className="mb-2 text-4xl font-black md:text-5xl"
                    style={{
                      background: "linear-gradient(135deg, #a855f7, #06b6d4)",
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      backgroundClip: "text",
                    }}
                  >
                    <CountUp target={s.value} suffix={s.suffix} />
                  </div>
                  <p className="text-sm uppercase tracking-widest text-gray-500">
                    {s.label}
                  </p>
                </motion.div>
              ))}
            </div>
          </section>

          {/* ── SECTION 5 : MOCROBOT ─────────────────────────── */}
          <section className="mx-auto flex min-h-screen max-w-6xl items-center px-6 py-20">
            <div className="grid w-full grid-cols-1 items-center gap-12 md:grid-cols-2">
              <motion.div
                whileInView={{ opacity: 1, x: 0 }}
                initial={{ opacity: 0, x: -60 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8 }}
              >
                <span className="mb-4 block font-mono text-xs uppercase tracking-widest text-purple-400">
                  ● AI CORE : ONLINE
                </span>
                <GlitchText
                  text="Meet MocroBot"
                  className="mb-4 block text-5xl font-black text-white"
                />
                <p className="mb-6 text-lg leading-relaxed text-gray-400">
                  Your personal AI gaming assistant powered by Google Gemini.
                  Ask anything — strategies, tips, team comp, game analysis.
                </p>
                <div className="flex flex-wrap gap-3">
                  {["Gemini AI", "Real-time", "Gaming Expert"].map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-purple-500/40 px-3 py-1 font-mono text-xs text-purple-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </motion.div>

              <motion.div
                whileInView={{ opacity: 1, x: 0 }}
                initial={{ opacity: 0, x: 60 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8 }}
              >
                <OSWindow title="mocrobot://ai_assistant" color="#06b6d4">
                  <MocroBotChat />
                </OSWindow>
              </motion.div>
            </div>
          </section>

          {/* ── SECTION 6 : FINAL CTA ────────────────────────── */}
          <section className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-20 text-center">
            <motion.div
              className="pointer-events-none absolute inset-0"
              animate={{
                background: [
                  "radial-gradient(circle at 30% 50%, rgba(124,58,237,0.2) 0%, transparent 60%)",
                  "radial-gradient(circle at 70% 50%, rgba(6,182,212,0.2) 0%, transparent 60%)",
                  "radial-gradient(circle at 50% 30%, rgba(168,85,247,0.2) 0%, transparent 60%)",
                  "radial-gradient(circle at 30% 50%, rgba(124,58,237,0.2) 0%, transparent 60%)",
                ],
              }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            />

            <div className="relative z-10">
              <motion.div
                whileInView={{ opacity: 1, y: 0 }}
                initial={{ opacity: 0, y: 60 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8 }}
              >
                <span className="mb-6 block font-mono text-xs uppercase tracking-widest text-green-400">
                  ● READY TO DEPLOY
                </span>
                <GlitchText
                  text="Join the Universe"
                  className="mb-6 block text-6xl font-black text-white md:text-8xl"
                />
                <p className="mx-auto mb-12 max-w-lg text-xl text-gray-400">
                  10,000+ Moroccan gamers are already inside. Your squad is waiting.
                </p>
              </motion.div>

              <motion.button
                type="button"
                whileInView={{ opacity: 1, scale: 1 }}
                initial={{ opacity: 0, scale: 0.8 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3, type: "spring", stiffness: 150 }}
                whileHover={{
                  scale: 1.08,
                  boxShadow:
                    "0 0 80px rgba(168,85,247,0.9), 0 0 160px rgba(168,85,247,0.4)",
                }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate("/")}
                className="relative overflow-hidden rounded-2xl px-16 py-6 text-xl font-black text-white"
                style={{
                  background:
                    "linear-gradient(135deg, #7c3aed 0%, #a855f7 50%, #06b6d4 100%)",
                  boxShadow: "0 0 50px rgba(168,85,247,0.6)",
                }}
              >
                <motion.div
                  className="pointer-events-none absolute inset-0 bg-white"
                  animate={{ x: ["-100%", "200%"] }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut",
                    repeatDelay: 1,
                  }}
                  style={{ opacity: 0.08, skewX: -15 }}
                />
                🚀 Enter MocroVerse
              </motion.button>

              <motion.div
                whileInView={{ opacity: 1 }}
                initial={{ opacity: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.6 }}
                className="mt-8 flex items-center justify-center gap-2 text-sm text-gray-600"
              >
                <div className="flex -space-x-2">
                  {["BG", "YM", "AB", "KZ"].map((initials) => (
                    <div
                      key={initials}
                      className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-gray-900 bg-gradient-to-br from-purple-600 to-cyan-600 text-[10px] font-bold text-white"
                    >
                      {initials}
                    </div>
                  ))}
                </div>
                <span>+10,000 players already inside</span>
              </motion.div>
            </div>
          </section>
        </motion.div>
      )}
    </div>
  );
}
