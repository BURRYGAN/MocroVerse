/* eslint-disable react-hooks/set-state-in-effect --
 * This file is intentionally state-heavy: mousemove handlers for the
 * cursor glow and parallax, setInterval ticks for CountUp + chat reveal,
 * and the "show next bubble" pacing all setState inside effects on
 * purpose. Refactoring them to refs+rAF would obscure the intent and
 * roughly double the file's size. */
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion, useInView } from "framer-motion";

/* -------------------------------------------------------------------------- */
/*  Data                                                                       */
/* -------------------------------------------------------------------------- */

const LETTERS = "MOCROVERSE".split("");

const FEATURES = [
  { icon: "📰", title: "Social Feed",       desc: "Share clips and posts with the squad.",          stat: "50K+ posts" },
  { icon: "🎬", title: "Clip Sharing",      desc: "Drop your highlight reel — go viral.",           stat: "Trending now" },
  { icon: "💬", title: "Real-Time Chat",    desc: "WebSocket DMs with under 50 ms latency.",        stat: "<50 ms" },
  { icon: "🎯", title: "Looking For Group", desc: "Find ranked teammates by game and rank.",        stat: "1K+ active squads" },
  { icon: "🏆", title: "Tournaments",       desc: "Compete and climb the brackets.",                stat: "500+ events" },
  { icon: "👥", title: "Friend System",     desc: "Build your gaming inner circle.",                stat: "25K+ links" },
  { icon: "🤖", title: "MocroBot AI",       desc: "Gemini-powered gaming sidekick.",                stat: "Powered by Gemini" },
  { icon: "🎮", title: "Community",         desc: "North Africa's biggest gaming community.",       stat: "10K+ players" },
];

const STATS = [
  { value: 10000, suffix: "+", label: "Players" },
  { value: 50000, suffix: "+", label: "Clips" },
  { value: 500,   suffix: "+", label: "Tournaments" },
  { value: 25000, suffix: "+", label: "Friendships" },
];

const CHAT_MESSAGES = [
  { role: "user", text: "What's the best Valorant agent for ranked?" },
  { role: "bot",  text: "Jett and Reyna are top picks 🎯 — high carry potential at any rank." },
  { role: "user", text: "How do I improve my aim?" },
  { role: "bot",  text: "Range daily + Aim Lab 💪 Focus on flick consistency, not raw speed." },
];

/* -------------------------------------------------------------------------- */
/*  Persistent overlays                                                        */
/* -------------------------------------------------------------------------- */

function CursorGlow() {
  // Park it off-screen until the first mousemove so it doesn't flash at 0,0.
  const [pos, setPos] = useState({ x: -400, y: -400 });
  useEffect(() => {
    const move = (e) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);
  return (
    <motion.div
      className="pointer-events-none fixed left-0 top-0 z-50 rounded-full"
      animate={{ x: pos.x - 150, y: pos.y - 150 }}
      transition={{ type: "spring", stiffness: 150, damping: 15 }}
      style={{
        width: 300,
        height: 300,
        background:
          "radial-gradient(circle, rgba(168,85,247,0.12) 0%, transparent 70%)",
      }}
    />
  );
}

function FloatingParticles() {
  // Lazy useState: seeded once on mount, treated as pure by react-hooks/purity.
  const [particles] = useState(() =>
    Array.from({ length: 30 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      size: Math.random() * 4 + 1,
      duration: Math.random() * 15 + 10,
      delay: Math.random() * 10,
      opacity: Math.random() * 0.5 + 0.1,
    }))
  );
  const innerHeight =
    typeof window !== "undefined" ? window.innerHeight : 800;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-purple-400"
          style={{
            left: `${p.x}%`,
            width: p.size,
            height: p.size,
            opacity: p.opacity,
          }}
          animate={{
            y: [innerHeight + 20, -20],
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

/* -------------------------------------------------------------------------- */
/*  CountUp                                                                    */
/* -------------------------------------------------------------------------- */

function CountUp({ target, suffix = "" }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return undefined;
    let start = 0;
    const step = target / 60;
    const timer = setInterval(() => {
      start += step;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 1000 / 30);
    return () => clearInterval(timer);
  }, [inView, target]);

  return (
    <span ref={ref}>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section 1 — Cinematic intro                                                */
/* -------------------------------------------------------------------------- */

function Section1Intro() {
  // Seeded once on mount so re-renders don't re-shuffle the letters.
  const [scatter] = useState(() =>
    LETTERS.map(() => {
      const W = typeof window !== "undefined" ? window.innerWidth : 1200;
      const H = typeof window !== "undefined" ? window.innerHeight : 800;
      return {
        x: (Math.random() - 0.5) * W,
        y: (Math.random() - 0.5) * H,
        rotate: Math.random() * 360,
      };
    })
  );

  return (
    <section className="relative z-10 flex min-h-screen items-center justify-center overflow-hidden px-6">
      <div className="flex flex-col items-center">
        <div className="flex">
          {LETTERS.map((letter, i) => (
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
                stiffness: 80,
                damping: 12,
                delay: i * 0.08 + 0.3,
              }}
              className="text-[10vw] font-black leading-none"
              style={{
                background:
                  "linear-gradient(135deg, #e879f9, #a855f7, #06b6d4)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter: "drop-shadow(0 0 20px rgba(168,85,247,0.8))",
              }}
            >
              {letter}
            </motion.span>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.8 }}
          className="mt-8 text-base tracking-[0.5em] text-gray-400 md:text-xl"
        >
          MOROCCAN&nbsp;GAMING&nbsp;UNIVERSE
        </motion.p>
      </div>

      {/* Scroll indicator */}
      <motion.div
        animate={{ y: [0, 12, 0] }}
        transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
        className="absolute bottom-12 left-1/2 -translate-x-1/2"
      >
        <div className="flex h-10 w-6 items-start justify-center rounded-full border-2 border-purple-500 pt-2">
          <motion.div
            animate={{ y: [0, 14, 0], opacity: [1, 0, 1] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="h-1.5 w-1.5 rounded-full bg-purple-400"
          />
        </div>
      </motion.div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section 2 — Cursor parallax universe                                       */
/* -------------------------------------------------------------------------- */

function Section2Parallax() {
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const move = (e) =>
      setCursor({
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      });
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  // Per-layer star seeds — frozen on mount via lazy useState (pure to the
  // hooks linter).
  const [far] = useState(() =>
    Array.from({ length: 200 }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 1.5 + 0.5,
    }))
  );
  const [medium] = useState(() =>
    Array.from({ length: 80 }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2.5 + 1,
    }))
  );
  const [foreground] = useState(() =>
    Array.from({ length: 20 }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 4 + 2,
    }))
  );

  const layer = (depth) => ({
    transform: `translate(${cursor.x * depth * -100}px, ${
      cursor.y * depth * -60
    }px)`,
    transition: "transform 0.1s ease-out",
  });

  return (
    <section className="relative z-10 flex min-h-screen items-center justify-center overflow-hidden px-6">
      {/* Layer 1 — far stars */}
      <div className="pointer-events-none absolute inset-0" style={layer(0.02)}>
        {far.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.size,
              height: s.size,
              opacity: 0.6,
            }}
          />
        ))}
      </div>

      {/* Layer 2 — medium stars */}
      <div className="pointer-events-none absolute inset-0" style={layer(0.05)}>
        {medium.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-purple-200"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.size,
              height: s.size,
              boxShadow: "0 0 6px rgba(216,180,254,0.65)",
            }}
          />
        ))}
      </div>

      {/* Layer 3 — nebula clouds */}
      <div className="pointer-events-none absolute inset-0" style={layer(0.08)}>
        <div
          className="absolute h-[420px] w-[420px] rounded-full blur-3xl"
          style={{
            left: "8%",
            top: "20%",
            background:
              "radial-gradient(circle, rgba(168,85,247,0.35), transparent 70%)",
          }}
        />
        <div
          className="absolute h-[320px] w-[320px] rounded-full blur-3xl"
          style={{
            right: "12%",
            top: "30%",
            background:
              "radial-gradient(circle, rgba(6,182,212,0.32), transparent 70%)",
          }}
        />
        <div
          className="absolute h-[360px] w-[360px] rounded-full blur-3xl"
          style={{
            left: "32%",
            bottom: "8%",
            background:
              "radial-gradient(circle, rgba(232,121,249,0.26), transparent 70%)",
          }}
        />
      </div>

      {/* Layer 4 — planets */}
      <div className="pointer-events-none absolute inset-0" style={layer(0.12)}>
        <div
          className="absolute h-32 w-32 rounded-full"
          style={{
            left: "14%",
            top: "32%",
            background:
              "radial-gradient(circle at 30% 30%, #c084fc, #6d28d9 70%, #1e1b4b)",
            boxShadow:
              "0 0 40px rgba(168,85,247,0.6), inset -15px -15px 30px rgba(0,0,0,0.4)",
          }}
        />
        <div
          className="absolute h-20 w-20 rounded-full"
          style={{
            right: "18%",
            bottom: "28%",
            background:
              "radial-gradient(circle at 30% 30%, #67e8f9, #0891b2 70%, #164e63)",
            boxShadow:
              "0 0 30px rgba(34,211,238,0.65), inset -10px -10px 20px rgba(0,0,0,0.4)",
          }}
        />
      </div>

      {/* Layer 5 — bright foreground particles */}
      <div className="pointer-events-none absolute inset-0" style={layer(0.18)}>
        {foreground.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-cyan-300"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.size,
              height: s.size,
              boxShadow: "0 0 10px rgba(103,232,249,0.9)",
            }}
          />
        ))}
      </div>

      {/* Centered copy */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="relative z-10 text-center"
      >
        <h2 className="text-4xl font-black md:text-5xl">Your Universe Awaits</h2>
        <p className="mt-4 text-base text-gray-400 md:text-xl">
          Move your cursor to explore the depth
        </p>
      </motion.div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section 3 — Holographic feature cards                                      */
/* -------------------------------------------------------------------------- */

function HolographicCard({ feature, index }) {
  const left = index % 2 === 0;
  return (
    <motion.div
      initial={{ opacity: 0, x: left ? -150 : 150, rotateY: left ? -25 : 25 }}
      whileInView={{ opacity: 1, x: 0, rotateY: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ type: "spring", stiffness: 60, damping: 15, delay: 0.1 }}
      whileHover={{ scale: 1.05, rotateY: left ? 5 : -5 }}
      style={{ perspective: 1000, transformStyle: "preserve-3d" }}
      className={`relative w-full max-w-lg cursor-pointer rounded-3xl p-[1px] ${
        left ? "mr-auto" : "ml-auto"
      }`}
    >
      {/* Holographic border */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-3xl"
        style={{
          background:
            "linear-gradient(135deg, rgba(168,85,247,0.55), rgba(6,182,212,0.55), rgba(232,121,249,0.35))",
          backgroundSize: "200% 200%",
          animation: "holographic 3s ease infinite",
        }}
      />
      <div className="relative rounded-3xl bg-black/85 p-8 backdrop-blur-xl">
        <motion.div
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ repeat: Infinity, duration: 4, delay: index * 0.5 }}
          className="mb-4 text-6xl"
        >
          {feature.icon}
        </motion.div>
        <h3 className="mb-3 text-2xl font-black text-white md:text-3xl">
          {feature.title}
        </h3>
        <p className="text-base leading-relaxed text-gray-300 md:text-lg">
          {feature.desc}
        </p>
        <motion.div
          initial={{ width: "0%" }}
          whileInView={{ width: "100%" }}
          viewport={{ once: true }}
          transition={{ duration: 1, delay: 0.5 }}
          className="mt-6 h-0.5 bg-gradient-to-r from-purple-500 to-cyan-500"
        />
        <p className="mt-3 text-sm font-bold uppercase tracking-[0.18em] text-cyan-300">
          {feature.stat}
        </p>
      </div>
    </motion.div>
  );
}

function Section3Features() {
  return (
    <section className="relative z-10 mx-auto max-w-5xl px-6 py-32">
      <div className="space-y-24 md:space-y-32">
        {FEATURES.map((f, i) => (
          <HolographicCard key={f.title} feature={f} index={i} />
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section 4 — Live stats counter                                             */
/* -------------------------------------------------------------------------- */

function Section4Stats() {
  return (
    <section className="relative z-10 mx-auto max-w-6xl px-6 py-32">
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5 }}
        className="mb-12 text-center text-3xl font-black md:text-4xl"
      >
        A universe that's already alive
      </motion.h2>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {STATS.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.15, duration: 0.7 }}
            className="rounded-3xl border border-purple-500/20 bg-purple-500/5 p-8 text-center backdrop-blur"
          >
            <div className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-5xl font-black text-transparent md:text-6xl">
              <CountUp target={s.value} suffix={s.suffix} />
            </div>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.22em] text-gray-400">
              {s.label}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section 5 — MocroBot spotlight                                             */
/* -------------------------------------------------------------------------- */

function Section5MocroBot() {
  const containerRef = useRef(null);
  const inView = useInView(containerRef, { once: true, margin: "-100px" });
  const [visible, setVisible] = useState(0);

  useEffect(() => {
    if (!inView) return undefined;
    // Reveal the first bubble immediately, then one every 2.5 s.
    setVisible(1);
    const timer = setInterval(() => {
      setVisible((v) => {
        if (v >= CHAT_MESSAGES.length) {
          clearInterval(timer);
          return v;
        }
        return v + 1;
      });
    }, 2500);
    return () => clearInterval(timer);
  }, [inView]);

  return (
    <section
      ref={containerRef}
      className="relative z-10 mx-auto max-w-6xl px-6 py-32"
    >
      <div className="grid items-center gap-12 lg:grid-cols-2">
        {/* Left — chat demo */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.4em] text-cyan-300">
            MocroBot AI
          </p>
          <h2 className="mt-3 text-3xl font-black md:text-5xl">
            Your Gemini-powered gaming sidekick
          </h2>
          <p className="mt-3 max-w-md text-sm text-gray-400">
            Ask for builds, ranked tips, agent picks, or aim drills. MocroBot
            keeps the conversation flowing while you queue.
          </p>

          <div className="mt-6 rounded-3xl border border-purple-500/30 bg-black/60 p-6 backdrop-blur-xl">
            <div className="flex flex-col gap-3">
              <AnimatePresence>
                {CHAT_MESSAGES.slice(0, visible).map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 20 }}
                    className={`flex ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-xs rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-purple-600 text-white"
                          : "border border-purple-500/20 bg-gray-800 text-gray-200"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Right — pulsing brain */}
        <div className="relative flex h-[420px] items-center justify-center">
          <motion.div
            animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0, 0.4] }}
            transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
            className="absolute h-80 w-80 rounded-full border-2 border-purple-500/40"
          />
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.6, 0.1, 0.6] }}
            transition={{
              repeat: Infinity,
              duration: 2.4,
              ease: "easeInOut",
              delay: 0.3,
            }}
            className="absolute h-64 w-64 rounded-full border-2 border-cyan-400/40"
          />
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 10, ease: "linear" }}
            className="absolute h-48 w-48 rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, transparent, rgba(168,85,247,0.55), transparent)",
            }}
          />
          <motion.div
            animate={{ scale: [0.95, 1.05, 0.95] }}
            transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut" }}
            className="relative grid h-32 w-32 place-items-center rounded-full text-5xl"
            style={{
              background:
                "radial-gradient(circle at 30% 30%, #d8b4fe, #7c3aed 60%, #1e1b4b)",
              boxShadow:
                "0 0 60px rgba(168,85,247,0.7), inset -10px -10px 25px rgba(0,0,0,0.4)",
            }}
          >
            🤖
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section 6 — Final CTA                                                      */
/* -------------------------------------------------------------------------- */

function Section6FinalCTA({ onEnter }) {
  return (
    <section className="relative z-10 flex min-h-screen items-center justify-center overflow-hidden px-6 text-center">
      {/* Animated shifting background */}
      <motion.div
        animate={{
          background: [
            "radial-gradient(circle at 30% 50%, rgba(168,85,247,0.3) 0%, transparent 60%)",
            "radial-gradient(circle at 70% 50%, rgba(6,182,212,0.3) 0%, transparent 60%)",
            "radial-gradient(circle at 30% 50%, rgba(168,85,247,0.3) 0%, transparent 60%)",
          ],
        }}
        transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
        className="absolute inset-0"
      />

      <div className="relative z-10">
        <motion.h2
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-6 text-5xl font-black md:text-7xl"
        >
          Ready to Join?
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="mb-12 text-base text-gray-400 md:text-xl"
        >
          10,000+ Moroccan gamers are already playing
        </motion.p>
        <motion.button
          type="button"
          whileHover={{
            scale: 1.08,
            boxShadow:
              "0 0 60px rgba(168,85,247,0.8), 0 0 120px rgba(168,85,247,0.4)",
          }}
          whileTap={{ scale: 0.95 }}
          onClick={onEnter}
          className="rounded-2xl px-12 py-5 text-base font-black uppercase tracking-[0.18em] text-white md:px-16 md:py-6 md:text-xl"
          style={{
            background: "linear-gradient(135deg, #7c3aed, #a855f7, #06b6d4)",
            boxShadow: "0 0 40px rgba(168,85,247,0.5)",
          }}
        >
          Enter MocroVerse 🚀
        </motion.button>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Holographic keyframes (scoped to this page via a <style>)                  */
/* -------------------------------------------------------------------------- */

const HOLOGRAPHIC_KEYFRAMES = `
@keyframes holographic {
  0%   { background-position: 0% 50%; }
  50%  { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}
`;

/* -------------------------------------------------------------------------- */
/*  Default export                                                             */
/* -------------------------------------------------------------------------- */

export default function DiscoverScene() {
  const navigate = useNavigate();

  return (
    <div className="relative overflow-x-hidden bg-[#03030a] text-white">
      <style>{HOLOGRAPHIC_KEYFRAMES}</style>
      <CursorGlow />
      <FloatingParticles />

      <Section1Intro />
      <Section2Parallax />
      <Section3Features />
      <Section4Stats />
      <Section5MocroBot />
      <Section6FinalCTA onEnter={() => navigate("/")} />
    </div>
  );
}
