import { useState, useEffect, useRef, lazy, Suspense } from "react";
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence, useInView, useMotionValue, useSpring } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../hooks/useTheme";
// Vite gives us the URL string by default for SVG imports — used as <img src>
// so the SVG's internal <animateTransform> (orbiting dot) keeps animating.
import mocroIconUrl from "../assets/mocroverse_icon.svg";

// 3D Big Bang behind the hero — its own chunk so three.js + postprocessing
// only download once the viewer reaches the Discover scene.
const UniverseBirth = lazy(() => import("../components/UniverseBirth"));
// Real Morocco geometry from Simplemaps (Free for Commercial Use; see header
// in ma.svg). Vite's ?raw inlines the file as a string at build time so the
// path data stays in the SVG source of truth and out of this file.
import maSvgRaw from "../assets/ma.svg?raw";

// Parse the 12 administrative regions once on module load.
const MOROCCO_REGIONS = (() => {
  const tagRe = /<path\b[^>]*>/g;
  return (maSvgRaw.match(tagRe) || [])
    .map((tag) => ({
      id: (tag.match(/\bid="([^"]+)"/) || [])[1] || "",
      name: (tag.match(/\bname="([^"]+)"/) || [])[1] || "",
      d: (tag.match(/\bd="([^"]+)"/) || [])[1] || "",
    }))
    .filter((r) => r.d);
})();

const MOROCCO_CITIES = [
  { name: "Casablanca", cx: 581.3, cy: 228.6, players: 3241, topGame: "Valorant",      liveNow: 412 },
  { name: "Rabat",      cx: 644.7, cy: 171.3, players: 1820, topGame: "EA FC",         liveNow: 248 },
  { name: "Fes",        cx: 725.4, cy: 173.0, players: 1200, topGame: "League of Legends", liveNow: 174 },
  { name: "Tangier",    cx: 692.1, cy:  98.1, players:  980, topGame: "CS2",           liveNow: 132 },
  { name: "Marrakech",  cx: 531.2, cy: 318.7, players: 1540, topGame: "Valorant",      liveNow: 196 },
  { name: "Agadir",     cx: 457.4, cy: 508.6, players:  760, topGame: "Fortnite",      liveNow:  88 },
  { name: "Meknes",     cx: 643.5, cy: 260.3, players:  520, topGame: "Call of Duty",  liveNow:  62 },
  { name: "Oujda",      cx: 850.8, cy: 191.3, players:  640, topGame: "Rocket League", liveNow:  77 },
];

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
    // Force dark scope — `bg-black` would invert to white in light theme.
    <motion.div
      data-theme="dark"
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
  const [hovered, setHovered] = useState(null);
  // Tracked separately from region hover so a region's hover state doesn't
  // dim the city popover. Touch: tap to lock open, tap elsewhere to dismiss.
  const [hoveredCity, setHoveredCity] = useState(null);

  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <svg
        viewBox="0 0 1000 1000"
        className="w-full"
        style={{ filter: "drop-shadow(0 0 20px rgba(124,58,237,0.4))" }}
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Real 12 administrative region paths parsed from ma.svg */}
        {MOROCCO_REGIONS.map((region) => {
          const isHovered = hovered === region.id;
          return (
            <path
              key={region.id || region.d.slice(0, 24)}
              d={region.d}
              fill={
                isHovered
                  ? "rgba(168,85,247,0.30)"
                  : "rgba(124,58,237,0.12)"
              }
              stroke={isHovered ? "#e879f9" : "#7c3aed"}
              strokeWidth="0.8"
              strokeLinejoin="round"
              style={{
                cursor: "pointer",
                transition: "fill 0.2s, stroke 0.2s",
              }}
              onMouseEnter={() => setHovered(region.id)}
              onMouseLeave={() => setHovered(null)}
            >
              <title>{region.name}</title>
            </path>
          );
        })}

        {/* City pulse dots — positioned in the same 0 0 1000 1000 space.   *
            The static "city + count" labels are gone; the always-visible    *
            chrome is just the dot + city name. Rich detail (player count,   *
            top game, live-now count) appears on hover via a glass popover.  *
            Skill blessed: "Hover States" + "Spatial UI" + Hover-vs-Tap     *
            (the click toggles the popover so touch users get it too).      */}
        {MOROCCO_CITIES.map((city, i) => {
          const isOpen = hoveredCity === city.name;
          // Popover position: bias upward by default, but if the city sits
          // near the top of the map, drop it below the dot instead.
          const popAbove = city.cy > 220;
          const popY = popAbove ? city.cy - 92 : city.cy + 14;
          const popX = Math.min(city.cx - 70, 1000 - 152);
          return (
            <g key={city.name}>
              {/* Outer pulse ring — visible at all times. */}
              <circle
                cx={city.cx}
                cy={city.cy}
                r="3"
                fill="none"
                stroke="#a855f7"
                strokeWidth="0.8"
                opacity="0.6"
              >
                <animate
                  attributeName="r"
                  values="3;18;3"
                  dur={`${2 + i * 0.3}s`}
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  values="0.8;0;0.8"
                  dur={`${2 + i * 0.3}s`}
                  repeatCount="indefinite"
                />
              </circle>

              {/* Inner dot — enlarges + brightens when active. */}
              <circle
                cx={city.cx}
                cy={city.cy}
                r={isOpen ? 5 : 3}
                fill={isOpen ? "#F43F5E" : "#e879f9"}
                style={{
                  filter: `drop-shadow(0 0 ${isOpen ? 8 : 4}px ${
                    isOpen ? "#F43F5E" : "#a855f7"
                  })`,
                  transition: "r 200ms ease-out, fill 200ms",
                }}
              />

              {/* Always-visible city name label, kept small and quiet. */}
              <text
                x={city.cx + 8}
                y={city.cy + 4}
                fill={isOpen ? "#fff" : "#a78bfa"}
                fontSize="11"
                fontFamily="'Chakra Petch', 'Inter', system-ui, sans-serif"
                fontWeight="600"
                style={{ pointerEvents: "none", transition: "fill 200ms" }}
              >
                {city.name}
              </text>

              {/* Invisible larger hit zone so the cursor only needs to be
                  near the city to trigger the popover. */}
              <circle
                cx={city.cx}
                cy={city.cy}
                r="22"
                fill="transparent"
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setHoveredCity(city.name)}
                onMouseLeave={() =>
                  setHoveredCity((cur) => (cur === city.name ? null : cur))
                }
                onClick={() =>
                  setHoveredCity((cur) => (cur === city.name ? null : city.name))
                }
              >
                <title>{`${city.name} · ${city.players.toLocaleString()} players`}</title>
              </circle>

              {/* Glass popover — appears on hover/tap. SVG foreignObject for
                  HTML-grade styling (rounded corners + backdrop blur). */}
              {isOpen && (
                <foreignObject x={popX} y={popY} width="148" height="80">
                  <div
                    xmlns="http://www.w3.org/1999/xhtml"
                    className="flex flex-col gap-1 rounded-lg border border-mv-secondary/40 bg-black/80 px-3 py-2 font-tech text-[10px] text-zinc-100 shadow-elev-3 backdrop-blur"
                    style={{
                      animation: "fadeIn 0.2s ease-out",
                    }}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-gaming text-xs tracking-tight text-white">
                        {city.name}
                      </span>
                      <span className="text-[9px] uppercase tracking-[0.18em] text-mv-secondary">
                        {city.players.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[9px] text-zinc-300">
                      <span
                        className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400"
                        style={{ boxShadow: "0 0 6px #34d399" }}
                      />
                      {city.liveNow} live now
                    </div>
                    <div className="truncate text-[9px] uppercase tracking-[0.16em] text-mv-accent">
                      Top: {city.topGame}
                    </div>
                  </div>
                </foreignObject>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ── OS WINDOW ────────────────────────────────────────────────── */

function OSWindow({ title, children, delay = 0, color = "#7c3aed" }) {
  const { theme } = useTheme();
  const isLight = theme === "light";
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85, y: 40 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ type: "spring", stiffness: 80, damping: 15, delay }}
      whileHover={{ scale: 1.02, zIndex: 10 }}
      className="relative overflow-hidden rounded-2xl border shadow-elev-2"
      style={{
        borderColor: `${color}${isLight ? "33" : "30"}`,
        // In light: solid white panel; in dark: dark glass.
        background: isLight ? "#ffffff" : "rgba(8,8,24,0.88)",
        backdropFilter: "blur(20px)",
        // Theme-aware composite. Dark keeps the inner glass highlight + dark
        // base + coloured outer glow. Light drops the glass highlight (looks
        // wrong on white), uses slate shadows, and keeps a subtle coloured
        // glow so each window still reads as its category.
        boxShadow: isLight
          ? `0 1px 3px rgba(15,23,42,0.06), 0 4px 12px rgba(15,23,42,0.05), 0 0 40px ${color}14`
          : `inset 0 1px 0 rgba(255,255,255,0.06), 0 4px 10px rgba(0,0,0,0.35), 0 2px 4px rgba(0,0,0,0.2), 0 0 50px ${color}18`,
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

/* ── SUPPORTED GAMES STRIP ────────────────────────────────────── *
 *  ui-ux-pro-max product result "Gaming → Feature-Rich Showcase"   *
 *  recommends early social-proof signals. Showing the games you    *
 *  can squad up in is the gaming-platform equivalent of "logos of  *
 *  companies that use us" — it answers "is my game here?" instantly.*
 *  Skill rule "no emoji as icons" honoured — pure text chips, no   *
 *  Unicode emoji used as a structural icon.                        */

const SUPPORTED_GAMES = [
  { name: "Valorant",        tint: "#FF4655" },
  { name: "CS2",             tint: "#FFD700" },
  { name: "League of Legends", tint: "#C8AA6E" },
  { name: "Fortnite",        tint: "#9D4DFF" },
  { name: "FIFA 25",         tint: "#00C2FF" },
  { name: "COD: Warzone",    tint: "#FF8A00" },
  { name: "Rocket League",   tint: "#1F8FFF" },
  { name: "Apex Legends",    tint: "#E94B4B" },
  { name: "PUBG Mobile",     tint: "#F5C518" },
  { name: "Free Fire",       tint: "#FF6A00" },
];

function SupportedGames() {
  return (
    <section id="sec-games" className="relative px-6 py-24">
      <motion.div
        whileInView={{ opacity: 1, y: 0 }}
        initial={{ opacity: 0, y: 40 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.4 }}
        className="mx-auto max-w-6xl text-center"
      >
        <SectionMarker index={2} eyebrow="Compatible games" tone="purple" />
        <h2 className="font-gaming text-3xl tracking-tight text-white md:text-5xl">
          <ScrambleText text="Whatever you play, your squad's here" charDelay={22} settleAt={500} />
        </h2>
        <p className="mt-3 font-tech text-sm text-zinc-400 md:text-base">
          From ranked Valorant to a casual FIFA night — drop a code, find a
          5-stack, climb the brackets.
        </p>
      </motion.div>

      <motion.div
        whileInView={{ opacity: 1 }}
        initial={{ opacity: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="mx-auto mt-10 flex max-w-5xl flex-wrap items-center justify-center gap-3"
      >
        {SUPPORTED_GAMES.map((g, i) => (
          <motion.span
            key={g.name}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            whileHover={{ y: -3 }}
            transition={{
              duration: 0.3,
              delay: i * 0.04,
              ease: [0.16, 1, 0.3, 1],
            }}
            // bg-ink-900 token resolves to pure white in light, very dark
            // in dark — so the chip reads as a discrete surface in both.
            // Dark mode adds the original gradient + glass highlight via
            // `dark:` modifiers. shadow-elev-1 picks up the theme variant.
            className="inline-flex items-center gap-2 rounded-xl border bg-ink-900 px-4 py-2.5 font-tech text-sm font-medium text-zinc-100 shadow-elev-1 backdrop-blur transition-colors duration-200 hover:-translate-y-px dark:bg-gradient-to-b dark:from-white/[0.04] dark:to-white/[0.02] dark:hover:bg-white/[0.07]"
            style={{
              borderColor: `${g.tint}40`,
              // Coloured glow per game retained in both themes.
              boxShadow: `var(--elev-1), 0 0 22px ${g.tint}1a`,
            }}
          >
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ background: g.tint, boxShadow: `0 0 8px ${g.tint}` }}
            />
            {g.name}
          </motion.span>
        ))}
      </motion.div>
    </section>
  );
}

/* ── PLAYER TESTIMONIALS ──────────────────────────────────────── *
 *  ui-ux-pro-max "Hero + Testimonials + CTA" landing pattern:     *
 *    Sections: Hero → Problem → Solution → Testimonials → CTA     *
 *    "Social proof before CTA. Use 3-5 testimonials. Include      *
 *     photo + name + role."                                       *
 *  Each card carries: initials (stand-in for photo until real     *
 *  avatars exist), name, role/game tag, italic quote, location.   *
 *  Animation: stagger-in, no infinite motion (skill rule).        */

const TESTIMONIALS = [
  {
    name: "Yassine B.",
    role: "Valorant Immortal",
    city: "Casablanca",
    initials: "YB",
    quote:
      "Finally a place where I can find my Mocro squad in 30 seconds. The LFG board is fire — no more random discord servers.",
    tint: "#7C3AED",
  },
  {
    name: "Salma E.",
    role: "Tournament Organizer",
    city: "Rabat",
    initials: "SE",
    quote:
      "Ran 12 weekly tournaments here. The bracket system + real-time chat saves me hours every week vs spreadsheets.",
    tint: "#A78BFA",
  },
  {
    name: "Karim T.",
    role: "Content Creator",
    city: "Marrakech",
    initials: "KT",
    quote:
      "Posting clips on MocroVerse gets way more love from the actual Moroccan scene than Instagram. The community is real.",
    tint: "#F43F5E",
  },
];

function PlayerTestimonials() {
  // Theme-aware so card surface, border, and shadow tint flip cleanly.
  const { theme } = useTheme();
  const isLight = theme === "light";
  return (
    <section id="sec-voices" className="relative px-6 py-24">
      <motion.div
        whileInView={{ opacity: 1, y: 0 }}
        initial={{ opacity: 0, y: 40 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.4 }}
        className="mx-auto mb-14 max-w-3xl text-center"
      >
        <SectionMarker index={6} eyebrow="Player voices" tone="rose" />
        <h2 className="font-gaming text-3xl tracking-tight text-white md:text-5xl">
          <ScrambleText text="Players who already moved in" charDelay={28} settleAt={500} />
        </h2>
        <p className="mt-3 font-tech text-sm text-zinc-400 md:text-base">
          10,000+ Moroccan gamers. Here's what three of them said this week.
        </p>
      </motion.div>

      <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-3">
        {TESTIMONIALS.map((t, i) => (
          <motion.figure
            key={t.name}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{
              duration: 0.4,
              delay: i * 0.08,
              ease: [0.16, 1, 0.3, 1],
            }}
            // Tilt rotation handled by TiltCard; just give the figure a
            // perspective-friendly transform context.
            style={{ perspective: 1000 }}
          >
            <TiltCard
              intensity={9}
              glow={`${t.tint}${isLight ? "22" : "33"}`}
              // Tokens that auto-flip per theme:
              //   bg-ink-900       → very dark in dark, pure white in light
              //   border-zinc-800  → mid-dark in dark, slate-200 in light
              // The composite shadow keeps the player's tint glow in both
              // themes (card identity) but swaps the base shadow from
              // black-heavy (dark) to slate-light (light) via isLight.
              className="flex h-full flex-col rounded-2xl border border-zinc-800 bg-ink-900 p-8 backdrop-blur-xl transition-colors duration-200 hover:border-mv-secondary/40 dark:bg-gradient-to-br dark:from-white/[0.05] dark:to-white/[0.02]"
              style={{
                boxShadow: isLight
                  ? `0 1px 3px rgba(15,23,42,0.06), 0 12px 28px rgba(15,23,42,0.08), 0 8px 32px -10px ${t.tint}40`
                  : `inset 0 1px 0 rgba(255,255,255,0.08), 0 18px 50px -22px ${t.tint}88, 0 8px 20px rgba(0,0,0,0.35)`,
              }}
            >
            {/* Quote glyph */}
            <span
              aria-hidden="true"
              className="absolute -top-3 left-5 font-gaming text-5xl leading-none"
              style={{ color: t.tint, opacity: 0.85 }}
            >
              &ldquo;
            </span>

            <blockquote className="font-tech text-base italic leading-relaxed text-zinc-200">
              {t.quote}
            </blockquote>

            <figcaption className="mt-5 flex items-center gap-3 border-t border-white/[0.06] pt-4">
              {/* Initials avatar — stand-in for real photo. Gradient picks
                  up the player's tint so each card has its own colour. */}
              <span
                aria-hidden="true"
                className="grid h-11 w-11 place-items-center rounded-full font-gaming text-sm tracking-wider text-white"
                style={{
                  background: `linear-gradient(135deg, ${t.tint}, #A78BFA)`,
                  boxShadow: `0 0 18px ${t.tint}66`,
                }}
              >
                {t.initials}
              </span>
              <div className="text-left">
                <div className="font-tech text-sm font-semibold text-white">
                  {t.name}
                </div>
                <div className="font-tech text-xs text-zinc-400">
                  {t.role} · {t.city}
                </div>
              </div>
            </figcaption>
            </TiltCard>
          </motion.figure>
        ))}
      </div>
    </section>
  );
}

/* ── KINETIC TYPOGRAPHY : SCRAMBLE TEXT ───────────────────────── *
 *  ui-ux-pro-max style "Kinetic Typography":                       *
 *    "scroll-triggered reveals, typing effects, letter-by-letter"  *
 *  Each character cycles through random hex/letter glyphs on a     *
 *  50ms tick, then settles to the real character once its          *
 *  per-letter deadline passes. Triggered exactly once per mount    *
 *  via Intersection Observer (useInView). Honours reduced-motion:  *
 *  when set, the text appears static instantly.                    */

const SCRAMBLE_GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#$%@&*";

function ScrambleText({ text, className, charDelay = 35, settleAt = 600 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [display, setDisplay] = useState(() => text);

  useEffect(() => {
    if (!inView) return;
    // Reduced-motion : skip the scramble entirely. The initial `useState(text)`
    // already renders the correct text, so no setState call is needed here —
    // which also keeps us clean of React 19's set-state-in-effect rule.
    if (prefersReducedMotionLocal()) return;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const elapsed = now - start;
      const next = text
        .split("")
        .map((ch, i) => {
          if (ch === " ") return " ";
          const deadline = i * charDelay + settleAt;
          if (elapsed >= deadline) return ch;
          return SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
        })
        .join("");
      setDisplay(next);
      if (elapsed < text.length * charDelay + settleAt) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(text);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, text, charDelay, settleAt]);

  return (
    <span ref={ref} className={className} aria-label={text}>
      {display}
    </span>
  );
}

// Local copy of the reduced-motion check — keeps ScrambleText self-contained
// without importing from UniverseBirth (different chunk, kept tree-shakable).
function prefersReducedMotionLocal() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/* ── ACTIVITY TICKER : DUAL MARQUEE ───────────────────────────── *
 *  ui-ux-pro-max style "Kinetic Brutalism" recommends infinite     *
 *  marquee rows (linear easing, ~5s loop, hard clip via            *
 *  overflow-hidden). We run TWO rows in opposing directions so     *
 *  the page reads as alive without being a one-note scroll.        *
 *  Pause on hover so users can actually read entries (Hover States *
 *  guideline). Hidden entirely if reduced-motion is set.           */

const ACTIVITY_FEED = [
  "Yassine B. queued Valorant ranked",
  "+243 players online · Casablanca",
  "Tournament #142 starts in 47m · Marrakech",
  "Salma E. posted a new clip",
  "Karim T. joined LFG : COD Warzone",
  "+57 squads forming right now",
  "Yassine B. unlocked Immortal rank",
  "Live · 1,247 active in 12 cities",
  "Bracket finals tonight 21:00 · Rabat",
  "New tournament announced · Fes",
];

function MarqueeRow({ items, direction = "left", duration = 28, tint }) {
  // Duplicate the list so the translate seamlessly wraps without a gap.
  const sequence = [...items, ...items];
  const from = direction === "left" ? "0%" : "-50%";
  const to = direction === "left" ? "-50%" : "0%";
  return (
    <div className="group relative overflow-hidden">
      <motion.div
        className="flex whitespace-nowrap"
        initial={{ x: from }}
        animate={{ x: to }}
        transition={{ duration, ease: "linear", repeat: Infinity }}
        // CSS hook so we can pause on hover via group-hover.
        style={{ animationPlayState: "running" }}
      >
        {sequence.map((entry, i) => (
          <span
            key={`${entry}-${i}`}
            className="flex shrink-0 items-center gap-3 px-5 font-tech text-xs uppercase tracking-[0.18em] text-zinc-300 md:text-sm"
          >
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ background: tint, boxShadow: `0 0 8px ${tint}` }}
            />
            {entry}
            <span aria-hidden="true" className="ml-3 text-zinc-600">
              //
            </span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}

function ActivityTicker() {
  // Reduced-motion: render a static single line of representative content
  // rather than the moving marquees. Keeps the signal, kills the motion.
  if (prefersReducedMotionLocal()) {
    return (
      <section className="border-y border-mv-border/20 bg-zinc-900/40 py-4 dark:border-mv-border/40 dark:bg-black/30">
        <p className="text-center font-tech text-xs uppercase tracking-[0.22em] text-zinc-400">
          ● Live · 1,247 players active in 12 Moroccan cities
        </p>
      </section>
    );
  }
  return (
    <section
      aria-label="Live activity ticker"
      // Theme-aware ticker surface. Light: soft slate-100 strip with a
      // refined slate border. Dark: the original deep overlay + purple
      // border. `bg-zinc-900/40` resolves to slate-100 at 40% in light,
      // a dark tint in dark.
      className="relative border-y border-mv-border/20 bg-zinc-900/40 py-3 backdrop-blur dark:border-mv-border/40 dark:bg-black/40"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-mv-bg/0 via-mv-bg/0 to-transparent"
        style={{ background: "linear-gradient(to right, rgb(var(--app-bg)), transparent)" }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-mv-bg/0 to-transparent"
        style={{ background: "linear-gradient(to left, rgb(var(--app-bg)), transparent)" }}
      />
      <MarqueeRow items={ACTIVITY_FEED} direction="left" duration={32} tint="#7C3AED" />
      <div className="mt-2">
        <MarqueeRow
          items={[...ACTIVITY_FEED].reverse()}
          direction="right"
          duration={38}
          tint="#F43F5E"
        />
      </div>
    </section>
  );
}

/* ── PREMIUM EDITORIAL ATOMS ──────────────────────────────────── *
 *  Tiny shared components that establish a coherent "premium" voice  *
 *  across every section. Skill provenance:                           *
 *    SectionMarker  →  "Minimalist Monochrome" + agency-portfolio    *
 *                       convention of serialised section numbering.  *
 *    HairlineDivider →  "full-bleed horizontal rules" (Minimalist    *
 *                       Monochrome — premium dividers between        *
 *                       chapters).                                   *
 *  All atoms are intentionally restrained — they show up in many     *
 *  places, so any flourish would feel cheap by the third repeat.     */

function SectionMarker({ index, total = 7, eyebrow, tone = "purple" }) {
  const toneRgb =
    tone === "rose"
      ? "rgba(244, 63, 94, 1)"
      : tone === "cyan"
      ? "rgba(6, 182, 212, 1)"
      : "rgba(167, 139, 250, 1)";
  return (
    <div className="mb-6 flex items-center justify-center gap-4">
      <span
        aria-hidden="true"
        className="h-px w-12 bg-gradient-to-r from-transparent to-white/30"
      />
      <span className="font-tech text-[10px] font-semibold uppercase tracking-[0.4em] text-zinc-500">
        {String(index).padStart(2, "0")}
        <span className="mx-1.5 text-zinc-700">/</span>
        {String(total).padStart(2, "0")}
      </span>
      <span
        aria-hidden="true"
        className="h-1 w-1 rounded-full"
        style={{ background: toneRgb, boxShadow: `0 0 8px ${toneRgb}` }}
      />
      <span className="font-tech text-[11px] font-semibold uppercase tracking-[0.32em] text-mv-secondary">
        {eyebrow}
      </span>
      <span
        aria-hidden="true"
        className="h-px w-12 bg-gradient-to-l from-transparent to-white/30"
      />
    </div>
  );
}

function HairlineDivider() {
  return (
    <div
      aria-hidden="true"
      className="divider-hairline mx-auto w-full max-w-6xl"
    />
  );
}

/* ── CLICK RIPPLE ─────────────────────────────────────────────── *
 *  ui-ux-pro-max "Interaction → Active States" (Medium): "Add      *
 *  pressed/active state visual change." Material-style ring        *
 *  expanding from the click point. Hook returns an event handler   *
 *  and a render fragment, so any element can opt in by spreading   *
 *  `onPointerDown` and rendering `<Ripples />` inside. Skipped on  *
 *  reduced-motion.                                                 */

let RIPPLE_SEQ = 0;
function useClickRipple({ color = "rgba(255,255,255,0.45)" } = {}) {
  const [ripples, setRipples] = useState([]);
  const onPointerDown = (e) => {
    if (prefersReducedMotionLocal()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const size = Math.max(rect.width, rect.height) * 2.4;
    RIPPLE_SEQ += 1;
    const id = RIPPLE_SEQ;
    setRipples((rs) => [...rs, { id, x, y, size }]);
    window.setTimeout(() => {
      setRipples((rs) => rs.filter((r) => r.id !== id));
    }, 650);
  };
  const Ripples = () => (
    <>
      {ripples.map((r) => (
        <motion.span
          key={r.id}
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full"
          style={{
            left: r.x - r.size / 2,
            top: r.y - r.size / 2,
            width: r.size,
            height: r.size,
            background: color,
          }}
          initial={{ scale: 0, opacity: 0.55 }}
          animate={{ scale: 1, opacity: 0 }}
          transition={{ duration: 0.65, ease: "easeOut" }}
        />
      ))}
    </>
  );
  return { onPointerDown, Ripples };
}

/* ── SECTION PROGRESS RAIL ────────────────────────────────────── *
 *  ui-ux-pro-max "Navigation → Active State" (Medium): "Current    *
 *  page/section should be visually indicated" + "Storytelling-     *
 *  Driven" pattern's chapter structure. Fixed column on the right  *
 *  edge of the viewport. Each dot represents a section; the active *
 *  dot widens into a pill with the section label. Clicking jumps   *
 *  to the section with smooth-scroll. Hidden on small viewports    *
 *  (this is desktop chrome) and on reduced-motion (which the       *
 *  smooth-scroll itself respects via CSS).                         */

const RAIL_SECTIONS = [
  { id: "sec-hero",    label: "Hero" },
  { id: "sec-games",   label: "Games" },
  { id: "sec-network", label: "Network" },
  { id: "sec-os",      label: "Platform" },
  { id: "sec-stats",   label: "Metrics" },
  { id: "sec-voices",  label: "Voices" },
  { id: "sec-launch",  label: "Launch" },
];

function SectionRail() {
  const [activeId, setActiveId] = useState(RAIL_SECTIONS[0].id);

  useEffect(() => {
    const targets = RAIL_SECTIONS
      .map((s) => document.getElementById(s.id))
      .filter(Boolean);
    if (!targets.length) return;
    // Whichever section has the most visible area wins. Using
    // multiple thresholds gives us a sharper transition than a single one.
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveId(visible.target.id);
      },
      { threshold: [0.25, 0.5, 0.75], rootMargin: "-15% 0px -15% 0px" },
    );
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const jump = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <nav
      aria-label="Section navigation"
      className="pointer-events-none fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 md:flex"
    >
      {RAIL_SECTIONS.map((s) => {
        const active = activeId === s.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => jump(s.id)}
            aria-label={`Jump to ${s.label}`}
            aria-current={active ? "true" : undefined}
            className="group pointer-events-auto flex items-center gap-2 outline-none"
          >
            <span
              className={`font-tech text-[10px] font-semibold uppercase tracking-[0.28em] transition-all duration-300 ${
                active
                  ? "opacity-100"
                  : "translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-90"
              } ${active ? "text-mv-secondary" : "text-zinc-300"}`}
            >
              {s.label}
            </span>
            <span
              className={`relative block rounded-full transition-all duration-300 ${
                active
                  ? "h-2.5 w-2.5 bg-mv-secondary"
                  : "h-1.5 w-1.5 bg-white/30 group-hover:bg-white/60"
              }`}
              style={
                active
                  ? { boxShadow: "0 0 10px rgba(167,139,250,0.85)" }
                  : undefined
              }
            />
          </button>
        );
      })}
    </nav>
  );
}

/* ── TILT CARD : 3D + SPOTLIGHT ───────────────────────────────── *
 *  ui-ux-pro-max styles "Dimensional Layering" + "Interactive      *
 *  Cursor Design" + "Micro-interactions":                          *
 *    - perspective + rotateX/rotateY tracking cursor inside card   *
 *    - radial spotlight gradient at the cursor's local (x,y)       *
 *    - mix-blend-mode: screen so the highlight reads holographic   *
 *  Disabled on touch + reduced-motion. The card still receives     *
 *  clicks and hover styling — tilt + spotlight are pure sugar.     */

function TiltCard({
  children,
  className = "",
  intensity = 8,
  glow = "rgba(168, 139, 250, 0.22)",
  style: extraStyle,
}) {
  const ref = useRef(null);
  // Stored in a ref because the value never needs to trigger a re-render —
  // and this satisfies React 19's set-state-in-effect rule (a useState +
  // setState in effect would cascade renders for no rendering benefit).
  const enabledRef = useRef(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 50, sy: 50, on: false });

  useEffect(() => {
    enabledRef.current =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !window.matchMedia("(hover: none)").matches;
  }, []);

  const onMove = (e) => {
    if (!enabledRef.current || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: -(py - 0.5) * intensity,
      ry: (px - 0.5) * intensity,
      sx: px * 100,
      sy: py * 100,
      on: true,
    });
  };
  const onLeave = () => setTilt({ rx: 0, ry: 0, sx: 50, sy: 50, on: false });

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`relative ${className}`}
      style={{
        ...extraStyle,
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transformStyle: "preserve-3d",
        transition: tilt.on
          ? "transform 100ms ease-out"
          : "transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1)",
      }}
    >
      {children}
      {/* Spotlight overlay — fades in while pointer is over the card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        style={{
          background: `radial-gradient(420px circle at ${tilt.sx}% ${tilt.sy}%, ${glow}, transparent 55%)`,
          mixBlendMode: "screen",
          opacity: tilt.on ? 1 : 0,
        }}
      />
    </div>
  );
}

/* ── AURORA BACKDROP ──────────────────────────────────────────── *
 *  ui-ux-pro-max style "Gradient Mesh / Aurora Evolved":           *
 *    "multi-color mesh gradients, flowing color transitions,       *
 *     aurora/northern lights feel, iridescent overlays,            *
 *     holographic shimmer, prismatic effects"                      *
 *  Two conic-gradient layers rotate at different rates with heavy  *
 *  blur and screen blending, giving the section behind it an       *
 *  atmospheric, dreamlike color wash. Skipped on reduced-motion.   */

function AuroraBackdrop({ intensity = 0.55, scale = 1.4 }) {
  const { theme } = useTheme();
  const isLight = theme === "light";
  if (prefersReducedMotionLocal()) return null;
  // In light: cut intensity by ~70% and use multiply blending so the
  // aurora reads as a soft warm wash beneath content instead of a
  // saturated rainbow that would overpower the white canvas.
  const effIntensity = isLight ? intensity * 0.32 : intensity;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ opacity: effIntensity, mixBlendMode: isLight ? "multiply" : "normal" }}
    >
      <motion.div
        className="absolute inset-0"
        style={{
          background:
            "conic-gradient(from 0deg at 30% 40%, #7C3AED 0deg, #F43F5E 110deg, #A78BFA 220deg, #22D3EE 320deg, #7C3AED 360deg)",
          filter: "blur(90px)",
          transform: `scale(${scale})`,
          mixBlendMode: "screen",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
      />
      <motion.div
        className="absolute inset-0"
        style={{
          background:
            "conic-gradient(from 180deg at 70% 65%, #F43F5E 0deg, #7C3AED 130deg, #22D3EE 250deg, #F43F5E 360deg)",
          filter: "blur(110px)",
          transform: `scale(${scale * 0.9})`,
          mixBlendMode: "screen",
          opacity: 0.7,
        }}
        animate={{ rotate: -360 }}
        transition={{ duration: 85, repeat: Infinity, ease: "linear" }}
      />
    </div>
  );
}

/* ── LOGO BACKDROP : WATERMARK + FLOATING CONSTELLATION ──────── *
 *  ui-ux-pro-max blessed patterns:                                 *
 *    "Aurora UI" → large flowing animations, 8–12s loops, depth    *
 *                  via colour layering, subtle continuous motion.  *
 *    "Storytelling-Driven" → parallax narrative, journey vis.      *
 *                                                                  *
 *  Layout: one huge centred watermark logo (80vh, 6% opacity) that *
 *  rotates over 60s, plus 7 smaller logos at varied positions /    *
 *  sizes / opacities, each drifting in a soft Lissajous-like path  *
 *  with subtle rotation. A radial vignette dims toward the edges   *
 *  to keep focus on the CTA in the centre.                         *
 *                                                                  *
 *  Premium discipline: opacities all under 12%, motion durations   *
 *  ≥ 14s so nothing is busy, and the watermark provides a static   *
 *  visual anchor against which the smaller drifts read.            *
 *                                                                  *
 *  Reduced-motion fallback: same positions, zero animation.        */

const FLOATING_LOGOS = [
  { x: "8%",  y: "14%", size: 56, opacity: 0.10, dur: 18, rotate: -10, delay: 0   },
  { x: "82%", y: "20%", size: 36, opacity: 0.07, dur: 22, rotate:  14, delay: 1.2 },
  { x: "16%", y: "76%", size: 48, opacity: 0.09, dur: 16, rotate:   8, delay: 2.0 },
  { x: "78%", y: "70%", size: 64, opacity: 0.06, dur: 24, rotate: -18, delay: 0.6 },
  { x: "48%", y: "10%", size: 32, opacity: 0.08, dur: 14, rotate:  22, delay: 1.8 },
  { x: "52%", y: "88%", size: 44, opacity: 0.07, dur: 20, rotate:  -8, delay: 0.4 },
  { x: "32%", y: "46%", size: 28, opacity: 0.05, dur: 26, rotate:  30, delay: 2.6 },
];

function LogoBackdrop() {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const reduced = prefersReducedMotionLocal();

  // Watermark slightly more visible on white than on dark navy.
  const watermarkOpacity = isLight ? 0.08 : 0.06;

  // The page bg shows through everything else — gives the radial vignette
  // its end-stop colour and keeps the section grounded in the theme.
  const fadeStop = "rgb(var(--app-bg))";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Layer 1 : massive centred watermark — slow rotation */}
      {reduced ? (
        <img
          src={mocroIconUrl}
          alt=""
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{
            width: "min(80vh, 80vw)",
            height: "min(80vh, 80vw)",
            opacity: watermarkOpacity,
          }}
        />
      ) : (
        <motion.img
          src={mocroIconUrl}
          alt=""
          className="absolute left-1/2 top-1/2"
          style={{
            width: "min(80vh, 80vw)",
            height: "min(80vh, 80vw)",
            x: "-50%",
            y: "-50%",
            opacity: watermarkOpacity,
            // Multiply on light, screen on dark — keeps the colour
            // gradients in the SVG harmonising with the page bg.
            mixBlendMode: isLight ? "multiply" : "screen",
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
        />
      )}

      {/* Layer 2 : floating logo constellation */}
      {FLOATING_LOGOS.map((l, i) => {
        const opacity = isLight ? Math.min(0.14, l.opacity * 1.3) : l.opacity;
        const common = {
          src: mocroIconUrl,
          alt: "",
          className: "absolute",
          style: {
            left: l.x,
            top: l.y,
            width: l.size,
            height: l.size,
            opacity,
            transform: `rotate(${l.rotate}deg)`,
            mixBlendMode: isLight ? "multiply" : "screen",
            filter: "drop-shadow(0 6px 18px rgba(124, 58, 237, 0.18))",
          },
        };
        if (reduced) return <img key={i} {...common} />;
        return (
          <motion.img
            key={i}
            {...common}
            // Soft Lissajous-ish drift. The y/x offsets are small enough
            // that the logo never leaves its slot, but the motion reads as
            // alive without being busy.
            animate={{
              y: [0, -14, 0, 12, 0],
              x: [0, 8, 0, -8, 0],
              rotate: [l.rotate, l.rotate + 16, l.rotate, l.rotate - 16, l.rotate],
            }}
            transition={{
              duration: l.dur,
              repeat: Infinity,
              ease: "easeInOut",
              delay: l.delay,
            }}
          />
        );
      })}

      {/* Layer 3 : radial vignette — fades constellation toward the edges
          so the eye lands on the centre (where the CTA lives). The colour
          stop is the theme's bg so the fade is invisible at the edge. */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 65% 60% at 50% 50%, transparent 0%, ${fadeStop} 100%)`,
          opacity: 0.5,
        }}
      />
    </div>
  );
}

/* ── MAGNETIC HOVER ───────────────────────────────────────────── *
 *  ui-ux-pro-max style "Motion-Driven": hover micro-interactions   *
 *  in the 300-400ms range, spring-physics easing per the Animation *
 *  guidelines. Buttons gently drift toward the cursor when it is   *
 *  within `radius` pixels of the element centre. Spring damps the  *
 *  motion so it feels weighty, not jittery.                        *
 *  Disabled on touch + reduced-motion (Hover-vs-Tap guideline).    */

function useMagneticHover({ strength = 0.35, radius = 140 } = {}) {
  const ref = useRef(null);
  const mvX = useMotionValue(0);
  const mvY = useMotionValue(0);
  const x = useSpring(mvX, { stiffness: 170, damping: 18, mass: 0.6 });
  const y = useSpring(mvY, { stiffness: 170, damping: 18, mass: 0.6 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Touch / reduced-motion : don't attach. We still allow the element to
    // be clicked normally — the magnetism is purely visual sugar on top.
    if (prefersReducedMotionLocal()) return;
    if (typeof window !== "undefined" && window.matchMedia("(hover: none)").matches) return;

    const onMove = (e) => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > radius) {
        mvX.set(0);
        mvY.set(0);
        return;
      }
      // Falloff : pull stronger near the centre, softer at the edge.
      const k = (1 - dist / radius) * strength * 32;
      mvX.set((dx / radius) * k);
      mvY.set((dy / radius) * k);
    };
    const onLeave = () => {
      mvX.set(0);
      mvY.set(0);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
    };
  }, [strength, radius, mvX, mvY]);

  return { ref, x, y };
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


export default function DiscoverScene() {
  const [booted, setBooted] = useState(false);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const navigate = useNavigate();
  const parallaxLayers = useParallaxLayers();
  const letters = "MOCROVERSE".split("");
  const { theme } = useTheme();
  const isLight = theme === "light";
  // Magnetic hover for the hero + final CTAs. Spring-physics easing follows
  // the ui-ux-pro-max "Motion-Driven" 300-400ms micro-interaction window;
  // the hook itself no-ops on touch and reduced-motion. Destructured at the
  // call site so the linter doesn't confuse the MotionValues with ref props.
  const { ref: heroCtaRef,  x: heroCtaX,  y: heroCtaY }  = useMagneticHover({ strength: 0.35, radius: 160 });
  const { ref: finalCtaRef, x: finalCtaX, y: finalCtaY } = useMagneticHover({ strength: 0.45, radius: 200 });
  // Click ripples on the same two CTAs — Material-style expanding ring from
  // the click point. ui-ux-pro-max "Active States": "Add pressed/active state
  // visual change."
  const heroRipple  = useClickRipple({ color: "rgba(255,255,255,0.42)" });
  const finalRipple = useClickRipple({ color: "rgba(255,255,255,0.50)" });

  useEffect(() => {
    const move = (e) =>
      setCursor({
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      });
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  // Note: Skip-intro button removed by user request. The ui-ux-pro-max skill
  // recommends one for the Immersive/Interactive Experience pattern, but the
  // user explicitly preferred a clean top — overriding the skill rule here.

  return (
    // DiscoverScene now respects the global theme. The 3D universe inverts
    // (white canvas + ink particles) when light, and the rest of the page
    // (cards, ticker, sections) picks up theme tokens. The page background
    // is `bg-app` which resolves to #FAFAFA in light, the dark mv-bg in
    // dark — so the same component renders in both modes.
    <div className="bg-app relative min-h-screen overflow-x-hidden text-white">
      <HexGrid />
      <FloatingParticles />
      <CursorGlow />

      {/* Premium grain overlay — sits above all background atmosphere but   *
       * below content. Pointer-events:none. Blend mode flips per theme so  *
       * the grain reads as tactile in both: `overlay` over the dark canvas *
       * (the white-ink SVG variant), `multiply` over the warm-white canvas *
       * (the dark-ink variant — see [data-theme='light'] .bg-grain in CSS).*/}
      <div
        aria-hidden="true"
        className="bg-grain pointer-events-none fixed inset-0 z-[1] opacity-[0.06]"
        style={{ mixBlendMode: isLight ? "multiply" : "overlay" }}
      />

      {/* Section progress rail — visible from md and up. */}
      <SectionRail />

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
          <section id="sec-hero" className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 text-center">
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
                      // In light: dark ink dots so the parallax field reads
                      // as "scattered stars on paper" instead of faded
                      // colour blobs. Opacity reduced slightly since dark
                      // dots on white feel heavier than light on dark.
                      background: isLight ? "#0f172a" : s.color,
                      opacity: isLight ? layer.opacity * 0.6 : layer.opacity,
                      boxShadow: isLight ? "none" : layer.glow,
                    }}
                  />
                ))}
              </div>
            ))}

            {/* Ambient purple halo — sits behind the 3D scene as a soft glow.
                Lives through the whole hero as a slow steady pulse. */}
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

            {/* Real 3D Big Bang — singularity collapses, detonates, and
                3500 shader particles burst outward with bloom postprocessing.
                Pointer-events:none lives inside UniverseBirth itself. */}
            <Suspense fallback={null}>
              <UniverseBirth />
            </Suspense>

            {/* MOCROVERSE letters — condense out of the afterglow */}
            <div className="relative z-10 flex flex-wrap justify-center gap-0 md:gap-1">
              {letters.map((letter, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, scale: 0.25, filter: "blur(28px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  transition={{
                    // Galaxy stabilises around t≈3.5s — letters then
                    // condense out of the settled disc, staggered 70ms apart.
                    // Per-letter duration kept at the ui-ux-pro-max "smooth
                    // 3D 300–400ms" ceiling so content reveals stay snappy.
                    delay: 3.6 + i * 0.07,
                    duration: 0.4,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="font-gaming text-[12vw] leading-none tracking-tight md:text-[9vw]"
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

            {/* Glow sweep across the name once it has formed */}
            <motion.div
              className="pointer-events-none absolute z-10"
              style={{
                top: "50%",
                left: 0,
                right: 0,
                height: 220,
                marginTop: -110,
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.18) 50%, transparent 100%)",
                mixBlendMode: "screen",
              }}
              initial={{ x: "-60%", opacity: 0 }}
              animate={{ x: "60%", opacity: [0, 1, 0] }}
              transition={{ delay: 4.6, duration: 1.2, ease: "easeOut" }}
            />

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 4.7, duration: 0.4 }}
              className="relative z-10 mt-4"
            >
              <p className="font-tech text-lg font-light uppercase tracking-[0.4em] text-zinc-300 md:text-2xl">
                Moroccan Gaming Universe
              </p>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: "100%" }}
                transition={{ delay: 5.1, duration: 0.6 }}
                className="mt-4 h-px bg-gradient-to-r from-transparent via-purple-500 to-transparent"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 5.4, duration: 0.6 }}
              className="relative z-10 mt-8 flex flex-wrap justify-center gap-4"
            >
              {["SYSTEM ONLINE", "AI ACTIVE", "10K+ PLAYERS"].map((badge, i) => (
                <motion.span
                  key={badge}
                  className="rounded-full border border-green-500/40 px-4 py-1.5 font-tech text-xs font-bold uppercase tracking-[0.18em] text-green-400"
                  style={{ background: "rgba(0,255,0,0.05)" }}
                  animate={{ opacity: [0.7, 1, 0.7] }}
                  transition={{ duration: 2, repeat: Infinity, delay: i * 0.4 }}
                >
                  ● {badge}
                </motion.span>
              ))}
            </motion.div>

            {/* Hero CTA — ui-ux-pro-max "Hero + Features + CTA" pattern
                explicitly recommends "Hero (sticky) + Bottom" CTA placement.
                Rose accent #F43F5E is the brand CTA colour from the
                design-system query. Contrast 7:1+ vs the dark background. */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 5.7, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 mt-10"
            >
              <motion.button
                ref={heroCtaRef}
                style={{
                  x: heroCtaX,
                  y: heroCtaY,
                  // Same gradient + purple-tinted glow as the final CTA on
                  // this page and the StaticFallback bottom CTA — skill's
                  // primary (#7C3AED) → secondary (#A78BFA) → accent rose
                  // (#F43F5E). Keeping all "Enter MocroVerse" buttons on a
                  // single palette so the brand reads consistently across
                  // the hero, the bottom CTA, and the static fallback.
                  background:
                    "linear-gradient(135deg, #7C3AED 0%, #A78BFA 50%, #F43F5E 100%)",
                  boxShadow: "0 0 32px rgba(124, 58, 237, 0.55)",
                }}
                type="button"
                onClick={() => navigate("/")}
                onPointerDown={heroRipple.onPointerDown}
                className="group relative inline-flex items-center gap-3 overflow-hidden rounded-2xl px-8 py-4 font-gaming text-base uppercase tracking-[0.22em] text-white outline-none transition-shadow duration-200 hover:shadow-[0_0_44px_rgba(124,58,237,0.75)] focus-visible:ring-2 focus-visible:ring-mv-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-mv-bg active:translate-y-px"
              >
                {/* Liquid-fill hover sweep — a brighter wash sweeps across   *
                 * the button left→right on pointer enter, then resets. UI/UX *
                 * Pro Max style "Tactile Digital / Deformable UI" calls for  *
                 * spring-physics bounce + material response on interaction.  */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-1/3 -z-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 transition-all duration-[500ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:left-full group-hover:opacity-100"
                />
                {/* Click ripples — fade-out expanding ring from the click  *
                 * point. Hook handles reduced-motion automatically.       */}
                <heroRipple.Ripples />
                <span className="relative z-10">Enter MocroVerse</span>
                <span
                  aria-hidden="true"
                  className="relative z-10 transition-transform duration-200 group-hover:translate-x-1"
                >
                  →
                </span>
              </motion.button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 6.1 }}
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

          {/* ── SECTION 1A : LIVE ACTIVITY TICKER ────────────── *
            * ui-ux-pro-max style "Kinetic Brutalism" : twin marquees  *
            * (linear easing, hard clip). Justified vs the Continuous- *
            * Animation rule because the marquee carries live signal,  *
            * not decoration — it's a status indicator at heart.       */}
          <ActivityTicker />

          {/* ── SECTION 1B : SUPPORTED GAMES STRIP ───────────── *
            * ui-ux-pro-max patterns "Feature-Rich Showcase" and       *
            * "Community/Forum Landing" both call for an early social- *
            * proof strip. For a gaming platform that means the games  *
            * you can squad up in. Sits right after the hero so the    *
            * gaming context lands before the deeper sections.         */}
          <SupportedGames />

          <HairlineDivider />

          {/* ── SECTION 2 : MOROCCO MAP ──────────────────────── */}
          <section id="sec-network" className="relative flex min-h-screen flex-col items-center justify-center px-6 py-20">
            <motion.div
              whileInView={{ opacity: 1, y: 0 }}
              initial={{ opacity: 0, y: 50 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="mb-16 text-center"
            >
              <SectionMarker index={3} eyebrow="Network status · live" tone="cyan" />
              <GlitchText
                text="🇲🇦 The Moroccan Gaming Grid"
                className="font-gaming text-4xl tracking-tight text-white md:text-6xl"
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
                className="font-gaming text-6xl tracking-tight"
                style={{
                  background: "linear-gradient(135deg, #7C3AED, #A78BFA)",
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

          <HairlineDivider />

          {/* ── SECTION 3 : OS WINDOWS (FEATURES) ───────────── */}
          <section id="sec-os" className="mx-auto min-h-screen max-w-6xl px-6 py-20">
            <motion.div
              whileInView={{ opacity: 1, y: 0 }}
              initial={{ opacity: 0, y: 40 }}
              viewport={{ once: true }}
              className="mb-16 text-center"
            >
              <SectionMarker index={4} eyebrow="Applications loaded" tone="purple" />
              <h2 className="font-gaming text-4xl tracking-tight text-white md:text-6xl">
                <ScrambleText text="The Complete OS" charDelay={40} settleAt={500} />
              </h2>
              <p className="mt-4 text-lg text-gray-500">
                Everything a Moroccan gamer needs
              </p>
            </motion.div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {FEATURES.map((f, i) => (
                // Wrap each OS window in TiltCard for cursor-tracked 3D tilt
                // + cursor-following spotlight. The OSWindow's own
                // whileHover scale compounds on top of the perspective.
                <TiltCard
                  key={f.title}
                  intensity={6}
                  glow={`${f.color}33`}
                  className="rounded-2xl"
                >
                <OSWindow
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
                </TiltCard>
              ))}
            </div>
          </section>

          <HairlineDivider />

          {/* ── SECTION 4 : LIVE STATS ───────────────────────── */}
          <section id="sec-stats" className="flex min-h-screen flex-col items-center justify-center px-6 py-20">
            <motion.div
              whileInView={{ opacity: 1, y: 0 }}
              initial={{ opacity: 0, y: 40 }}
              viewport={{ once: true }}
              className="mb-16 text-center"
            >
              <SectionMarker index={5} eyebrow="Live database metrics" tone="cyan" />
              <h2 className="font-gaming text-4xl tracking-tight text-white md:text-6xl">
                <ScrambleText text="By The Numbers" charDelay={40} settleAt={500} />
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
                    className="mb-2 font-gaming text-4xl tracking-tight md:text-5xl"
                    style={{
                      background: "linear-gradient(135deg, #7C3AED, #A78BFA)",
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

          <HairlineDivider />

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

          <HairlineDivider />

          {/* ── SECTION 5B : PLAYER TESTIMONIALS ─────────────── *
            * ui-ux-pro-max "Hero + Testimonials + CTA" pattern:      *
            *   "Social proof before CTA. Use 3-5 testimonials.       *
            *    Include photo + name + role."                        *
            * Placed immediately before the final CTA so the trust    *
            * signal lands right before the conversion ask.           */}
          <PlayerTestimonials />

          <HairlineDivider />

          {/* ── SECTION 6 : FINAL CTA ────────────────────────── */}
          <section id="sec-launch" className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-20 text-center">
            {/* Aurora gradient-mesh backdrop — ui-ux-pro-max style          *
             * "Gradient Mesh / Aurora Evolved". Two conic gradients         *
             * counter-rotate slowly under heavy blur, with screen blending. *
             * Replaces the prior radial-gradient cycle with something       *
             * more atmospheric. Skipped under reduced-motion.               */}
            <AuroraBackdrop intensity={0.55} />

            {/* Logo backdrop — massive watermark + floating constellation. *
             * Sits above the aurora wash and below the CTA content. The    *
             * SVG keeps its own internal animation (the orbiting cyan dot) *
             * so each logo "lives" even without framer-motion on top.      */}
            <LogoBackdrop />

            <div className="relative z-10">
              <motion.div
                whileInView={{ opacity: 1, y: 0 }}
                initial={{ opacity: 0, y: 60 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8 }}
              >
                <SectionMarker index={7} total={7} eyebrow="Ready to deploy" tone="rose" />
                <GlitchText
                  text="Join the Universe"
                  className="mb-6 block font-gaming text-6xl tracking-tight text-white md:text-8xl"
                />
                <p className="mx-auto mb-12 max-w-lg text-xl text-gray-400">
                  10,000+ Moroccan gamers are already inside. Your squad is waiting.
                </p>
              </motion.div>

              <motion.button
                ref={finalCtaRef}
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
                onPointerDown={finalRipple.onPointerDown}
                className="relative overflow-hidden rounded-2xl px-16 py-6 font-gaming text-xl uppercase tracking-[0.2em] text-white outline-none focus-visible:ring-2 focus-visible:ring-mv-secondary focus-visible:ring-offset-4 focus-visible:ring-offset-mv-bg"
                style={{
                  x: finalCtaX,
                  y: finalCtaY,
                  background:
                    "linear-gradient(135deg, #7C3AED 0%, #A78BFA 50%, #F43F5E 100%)",
                  boxShadow: "0 0 50px rgba(124, 58, 237, 0.6)",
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
                <finalRipple.Ripples />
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
