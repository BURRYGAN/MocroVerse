import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Reveal-on-scroll: returns [ref, inView]. Fires once. */
function useInView() {
  const reduced = prefersReducedMotion();
  const ref = useRef(null);
  const [inView, setInView] = useState(reduced);

  useEffect(() => {
    if (reduced) return undefined;
    const el = ref.current;
    if (!el) return undefined;

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.18, rootMargin: "0px 0px -8% 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduced]);

  return [ref, inView];
}

/** Types `text` out one character at a time once `start` is true. */
function useTypewriter(text, speed = 60, start = true) {
  const reduced = prefersReducedMotion();
  const [out, setOut] = useState(reduced ? text : "");

  useEffect(() => {
    if (reduced || !start) return undefined;
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setOut(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed, start, reduced]);

  return out;
}

/** Counts from 0 to `target` once `inView` flips true. */
function useCountUp(target, inView, duration = 1500) {
  const reduced = prefersReducedMotion();
  const [n, setN] = useState(reduced ? target : 0);

  useEffect(() => {
    if (reduced || !inView) return undefined;
    let raf = 0;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, inView, duration, reduced]);

  return n;
}

/* -------------------------------------------------------------------------- */
/*  Data                                                                       */
/* -------------------------------------------------------------------------- */

const STATS = [
  { icon: "🎮", target: 10000, suffix: "+", label: "Players" },
  { icon: "📹", target: 50000, suffix: "+", label: "Clips Shared" },
  { icon: "🏆", target: 500, suffix: "+", label: "Tournaments" },
  { icon: "👥", target: 25000, suffix: "+", label: "Friendships" },
];

const FEATURES = [
  {
    icon: "📰",
    title: "Live Gaming Feed",
    from: "left",
    desc: "Share your best moments, clips and achievements with the entire MocroVerse community.",
  },
  {
    icon: "🎬",
    title: "Clips & Highlights",
    from: "right",
    desc: "Upload and showcase your most insane gaming moments. Go viral in the community.",
  },
  {
    icon: "🎯",
    title: "Looking For Group",
    from: "bottom",
    desc: "Find the perfect teammates for ranked matches. Filter by game, rank and availability.",
  },
  {
    icon: "💬",
    title: "Real-Time Chat",
    from: "top",
    desc: "Instant messaging with WebSocket technology. Talk to your squad with zero delay.",
  },
  {
    icon: "🏆",
    title: "Tournaments",
    from: "left",
    desc: "Create or join competitive tournaments. Prove you are the best in Morocco.",
  },
  {
    icon: "🤖",
    title: "MocroBot AI",
    from: "right",
    desc: "Your personal AI gaming assistant powered by Google Gemini. Get tips and strategies instantly.",
  },
];

const STEPS = [
  {
    n: 1,
    title: "Create Your Profile 👤",
    desc: "Set up your gaming identity, add your favorite games and rank.",
  },
  {
    n: 2,
    title: "Find Your Squad 🎯",
    desc: "Use LFG to find teammates or browse the community feed.",
  },
  {
    n: 3,
    title: "Play & Share 🎮",
    desc: "Upload clips, post highlights and chat with your friends.",
  },
  {
    n: 4,
    title: "Compete & Win 🏆",
    desc: "Join tournaments, climb the ranks and become a legend.",
  },
];

const BOT_REPLY =
  "For ranked, I recommend Jett or Reyna 🎯 They have high carry " +
  "potential and create space for the team. Practice your aim daily and " +
  "you will climb fast! 🚀";

const HIDDEN_TRANSFORM = {
  left: "translateX(-220px)",
  right: "translateX(220px)",
  top: "translateY(-180px)",
  bottom: "translateY(180px)",
};

const STYLES = `
@keyframes dv-blink { 0%,49% { opacity: 1 } 50%,100% { opacity: 0 } }
@keyframes dv-float {
  0%,100% { transform: translateY(0) translateX(0); opacity: .25 }
  50% { transform: translateY(-26px) translateX(12px); opacity: .9 }
}
@keyframes dv-spin3d {
  from { transform: rotateX(0deg) rotateY(0deg) }
  to { transform: rotateX(360deg) rotateY(360deg) }
}
@keyframes dv-fade-up {
  from { opacity: 0; transform: translateY(24px) }
  to { opacity: 1; transform: translateY(0) }
}
@keyframes dv-pulse-glow {
  0%,100% { box-shadow: 0 0 40px rgba(124,58,237,.5), 0 0 90px rgba(124,58,237,.25) }
  50% { box-shadow: 0 0 75px rgba(168,85,247,.85), 0 0 140px rgba(6,182,212,.4) }
}
@media (prefers-reduced-motion: reduce) {
  .discover-root *, .discover-root *::before, .discover-root *::after {
    animation: none !important;
    transition: none !important;
  }
}
`;

/* -------------------------------------------------------------------------- */
/*  Sub-components                                                              */
/* -------------------------------------------------------------------------- */

// Generated once at module load — keeps Math.random() out of render
// (React's purity rule forbids impure calls during render).
const PARTICLE_POOL = Array.from({ length: 40 }, (_, i) => ({
  id: i,
  left: Math.random() * 100,
  top: Math.random() * 100,
  size: 1 + Math.random() * 3,
  delay: Math.random() * 9,
  duration: 7 + Math.random() * 11,
  cyan: Math.random() > 0.5,
}));

function ParticleField({ count = 26 }) {
  const dots = PARTICLE_POOL.slice(0, count);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {dots.map((d) => (
        <span
          key={d.id}
          className="absolute rounded-full"
          style={{
            left: `${d.left}%`,
            top: `${d.top}%`,
            width: `${d.size}px`,
            height: `${d.size}px`,
            background: d.cyan ? "#06b6d4" : "#a855f7",
            boxShadow: `0 0 ${d.size * 4}px ${d.cyan ? "#06b6d4" : "#a855f7"}`,
            animation: `dv-float ${d.duration}s ease-in-out ${d.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

function RotatingCube() {
  const size = 168;
  const half = size / 2;
  const faces = [
    `rotateY(0deg) translateZ(${half}px)`,
    `rotateY(90deg) translateZ(${half}px)`,
    `rotateY(180deg) translateZ(${half}px)`,
    `rotateY(-90deg) translateZ(${half}px)`,
    `rotateX(90deg) translateZ(${half}px)`,
    `rotateX(-90deg) translateZ(${half}px)`,
  ];

  return (
    <div className="grid place-items-center" style={{ perspective: "1000px" }}>
      <div
        className="relative"
        style={{
          width: size,
          height: size,
          transformStyle: "preserve-3d",
          animation: "dv-spin3d 16s linear infinite",
        }}
      >
        {faces.map((t, i) => (
          <div
            key={i}
            className="absolute inset-0 border-2 border-cyan-400/50 bg-purple-600/10"
            style={{
              transform: t,
              boxShadow:
                "inset 0 0 36px rgba(124,58,237,.45), 0 0 20px rgba(6,182,212,.25)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

function StatItem({ icon, target, suffix, label, inView }) {
  const n = useCountUp(target, inView);
  return (
    <div className="flex flex-col items-center gap-1 px-4 py-2 text-center">
      <span className="text-3xl">{icon}</span>
      <span className="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-3xl font-black text-transparent md:text-4xl">
        {n.toLocaleString()}
        {suffix}
      </span>
      <span className="text-xs font-medium uppercase tracking-[0.18em] text-gray-400">
        {label}
      </span>
    </div>
  );
}

function FeatureCard({ feature, inView, index }) {
  return (
    <div
      className="transition-all duration-700 ease-out"
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? "translate(0,0)" : HIDDEN_TRANSFORM[feature.from],
        transitionDelay: `${index * 110}ms`,
      }}
    >
      <div className="group h-full rounded-2xl border border-purple-500/30 bg-white/5 p-6 backdrop-blur-md transition-all duration-300 hover:scale-[1.04] hover:border-purple-500/60 hover:shadow-[0_0_45px_rgba(124,58,237,0.45)]">
        <div
          className="mb-4 grid h-14 w-14 place-items-center rounded-xl bg-gradient-to-br from-purple-600 to-cyan-500 text-2xl transition-transform duration-300 group-hover:scale-110"
          style={{ boxShadow: "0 0 24px rgba(124,58,237,0.45)" }}
        >
          {feature.icon}
        </div>
        <h3 className="text-xl font-semibold text-white">{feature.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-gray-300">
          {feature.desc}
        </p>
      </div>
    </div>
  );
}

function TimelineStep({ step, side }) {
  const [ref, inView] = useInView();
  const fromX = side === "left" ? "-70px" : "70px";

  return (
    <div
      ref={ref}
      className="relative pl-14 md:grid md:grid-cols-2 md:gap-12 md:pl-0"
    >
      <div
        className="absolute left-1 top-1 grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-purple-600 to-cyan-500 text-sm font-black text-white md:left-1/2 md:-translate-x-1/2"
        style={{ boxShadow: "0 0 22px rgba(124,58,237,0.8)" }}
      >
        {step.n}
      </div>

      <div
        className={
          side === "left"
            ? "md:col-start-1 md:pr-12 md:text-right"
            : "md:col-start-2 md:pl-12"
        }
        style={{
          opacity: inView ? 1 : 0,
          transform: inView ? "translateX(0)" : `translateX(${fromX})`,
          transition: "opacity .7s ease-out, transform .7s ease-out",
        }}
      >
        <div className="rounded-2xl border border-purple-500/25 bg-white/5 p-5 backdrop-blur-md">
          <h3 className="text-xl font-semibold text-white">{step.title}</h3>
          <p className="mt-1 text-sm text-gray-300">{step.desc}</p>
        </div>
      </div>
    </div>
  );
}

function BotSpotlight() {
  const [ref, inView] = useInView();
  const typed = useTypewriter(BOT_REPLY, 22, inView);

  return (
    <section
      ref={ref}
      className="relative overflow-hidden bg-gradient-to-br from-[#1a0b2e] via-[#0a0a0f] to-[#0b1e2e] px-6 py-24"
    >
      <div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-2">
        <div>
          <h2 className="text-4xl font-bold text-white">
            Meet{" "}
            <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
              MocroBot
            </span>{" "}
            🤖
          </h2>
          <p className="mt-3 text-gray-300">
            Your personal AI gaming assistant, powered by Google Gemini. Ask
            for strategies, agent picks, team comps or pro tips — and get a
            sharp answer in seconds.
          </p>

          <div className="mt-6 space-y-3 rounded-2xl border border-purple-500/20 bg-black/40 p-4">
            <div className="flex justify-end">
              <p className="max-w-[82%] rounded-2xl rounded-br-md bg-purple-600 px-4 py-2 text-sm text-white">
                What&apos;s the best agent for ranked in Valorant?
              </p>
            </div>
            <div className="flex items-end gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-purple-600 to-cyan-500 text-sm">
                🤖
              </span>
              <p className="max-w-[82%] rounded-2xl rounded-bl-md border border-cyan-400/30 bg-white/5 px-4 py-2 text-sm text-gray-200">
                {typed}
                {typed.length < BOT_REPLY.length && (
                  <span
                    className="ml-0.5 inline-block"
                    style={{ animation: "dv-blink 1s step-end infinite" }}
                  >
                    ▋
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="relative grid place-items-center py-8">
          <ParticleField count={14} />
          <div
            className="relative grid h-48 w-48 place-items-center rounded-full bg-gradient-to-br from-purple-600/40 to-cyan-500/30 text-8xl"
            style={{ animation: "dv-pulse-glow 3.4s ease-in-out infinite" }}
          >
            🤖
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                        */
/* -------------------------------------------------------------------------- */

export default function Discover() {
  const typedTitle = useTypewriter("Welcome to MocroVerse", 72);
  const [statsRef, statsInView] = useInView();
  const [featRef, featInView] = useInView();

  const scrollToFeatures = () => {
    document
      .getElementById("discover-features")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="discover-root relative -mx-4 -my-6 overflow-hidden bg-[#0a0a0f] text-white md:mx-0">
      <style>{STYLES}</style>

      {/* ===================== SECTION 1 — HERO ===================== */}
      <section className="relative flex min-h-[90vh] items-center overflow-hidden px-6 py-20">
        <ParticleField count={32} />
        <div
          className="pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-purple-600/20 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl"
          aria-hidden
        />

        <div className="relative mx-auto grid w-full max-w-5xl items-center gap-10 md:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-500/40 bg-purple-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-purple-200">
              ✨ The Gaming Universe
            </span>

            <h1 className="mt-4 text-6xl font-black leading-[1.05] md:text-8xl">
              <span className="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
                {typedTitle}
              </span>
              <span
                className="ml-1 inline-block text-purple-400"
                style={{ animation: "dv-blink 1s step-end infinite" }}
              >
                ▋
              </span>
            </h1>

            <p
              className="mt-5 max-w-md text-lg text-gray-300"
              style={{ animation: "dv-fade-up .6s ease-out 1.7s both" }}
            >
              The Ultimate Gaming Universe for Moroccan Players 🇲🇦🎮
            </p>

            <div
              className="mt-8 flex flex-wrap gap-4"
              style={{ animation: "dv-fade-up .6s ease-out 2s both" }}
            >
              <Link
                to="/"
                className="rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-6 py-3 font-semibold text-white transition hover:scale-105"
                style={{ boxShadow: "0 0 30px rgba(124,58,237,0.5)" }}
              >
                Join Now →
              </Link>
              <button
                type="button"
                onClick={scrollToFeatures}
                className="rounded-xl border border-purple-400/50 px-6 py-3 font-semibold text-purple-100 transition hover:border-purple-400 hover:bg-purple-500/10"
              >
                Explore Features ↓
              </button>
            </div>
          </div>

          <div className="hidden justify-center md:flex">
            <RotatingCube />
          </div>
        </div>

        <button
          type="button"
          onClick={scrollToFeatures}
          aria-label="Scroll to features"
          className="absolute bottom-6 left-1/2 -translate-x-1/2 text-2xl text-purple-300"
        >
          <span className="inline-block animate-bounce">↓</span>
        </button>
      </section>

      {/* ===================== SECTION 2 — STATS ===================== */}
      <section
        ref={statsRef}
        className="border-y border-purple-500/15 bg-white/[0.02] px-6 py-10"
      >
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-6 md:grid-cols-4">
          {STATS.map((s) => (
            <StatItem key={s.label} {...s} inView={statsInView} />
          ))}
        </div>
      </section>

      {/* ================= SECTION 3 — FEATURES ===================== */}
      <section
        id="discover-features"
        ref={featRef}
        className="relative px-6 py-24"
      >
        <div className="mx-auto max-w-5xl">
          <div className="mb-14 text-center">
            <h2 className="text-4xl font-bold">
              Everything You Need to{" "}
              <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                Dominate
              </span>
            </h2>
            <p className="mt-3 text-gray-400">
              Six powerful features. One Moroccan gaming verse.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {FEATURES.map((f, i) => (
              <FeatureCard
                key={f.title}
                feature={f}
                inView={featInView}
                index={i}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ================= SECTION 4 — HOW IT WORKS ================= */}
      <section className="relative bg-white/[0.02] px-6 py-24">
        <div className="mb-14 text-center">
          <h2 className="text-4xl font-bold">
            How It{" "}
            <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
              Works
            </span>
          </h2>
          <p className="mt-3 text-gray-400">
            From sign-up to legend in four steps.
          </p>
        </div>

        <div className="relative mx-auto max-w-3xl">
          <div
            className="absolute left-[1.4rem] top-2 h-[calc(100%-1rem)] w-0.5 bg-gradient-to-b from-purple-500 to-cyan-500 md:left-1/2 md:-translate-x-1/2"
            aria-hidden
          />
          <div className="space-y-10">
            {STEPS.map((s, i) => (
              <TimelineStep
                key={s.n}
                step={s}
                side={i % 2 === 0 ? "left" : "right"}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ============ SECTION 5 — MOCROBOT SPOTLIGHT =============== */}
      <BotSpotlight />

      {/* ================= SECTION 6 — CTA FOOTER =================== */}
      <section className="relative overflow-hidden px-6 py-28 text-center">
        <ParticleField count={18} />
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-600/20 blur-3xl"
          aria-hidden
        />
        <div className="relative mx-auto max-w-2xl">
          <h2 className="text-4xl font-bold md:text-5xl">
            Ready to Join the{" "}
            <span className="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
              Verse
            </span>
            ? 🚀
          </h2>
          <p className="mt-4 text-gray-300">
            10,000+ players are already gaming together.
          </p>

          <Link
            to="/"
            className="mt-8 inline-block rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-8 py-4 text-lg font-bold text-white transition hover:scale-105"
            style={{ boxShadow: "0 0 40px rgba(124,58,237,0.6)" }}
          >
            Create Your Account
          </Link>

          <p className="mt-4 text-sm text-gray-400">
            Already have an account?{" "}
            <Link to="/auth" className="text-purple-300 hover:text-purple-200">
              Login
            </Link>
          </p>

          <p className="mt-10 text-sm text-gray-400">
            🇲🇦 Made for Moroccan Gamers
          </p>
          <div className="mt-4 flex justify-center gap-4 text-xl">
            {["🎮", "📹", "💬", "🏆", "👾"].map((s, i) => (
              <span
                key={i}
                className="grid h-10 w-10 place-items-center rounded-full border border-purple-500/30 bg-white/5 transition hover:scale-110 hover:border-purple-500/60"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
