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

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(p) {
  return 1 - Math.pow(1 - p, 3);
}

function easeOutBack(p) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
}

/** Reveal-on-scroll. Returns [ref, inView]; fires once. */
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
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduced]);

  return [ref, inView];
}

/** Types `text` out one character at a time. */
function useTypewriter(text, speed = 110) {
  const reduced = prefersReducedMotion();
  const [out, setOut] = useState(reduced ? text : "");

  useEffect(() => {
    if (reduced) return undefined;
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setOut(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed, reduced]);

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
      setN(Math.round(target * easeOutCubic(p)));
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

// Off-screen entry offsets, in pixels, keyed by direction.
const FROM = {
  left: [-820, 0],
  right: [820, 0],
  top: [0, -620],
  bottom: [0, 620],
  "top-left": [-620, -420],
  "top-right": [620, -420],
  "bottom-left": [-620, 420],
  "bottom-right": [620, 420],
};

// The ten controller pieces, in assembly order. `box` is the resting
// placement inside the 360x232 controller coordinate space.
const PIECES = [
  {
    id: 1,
    from: "left",
    start: 0.0,
    end: 0.15,
    card: "left",
    box: { left: 12, top: 64, w: 132, h: 152, z: 2 },
    title: "🎮 Gaming Community",
    text: "10,000+ players from Morocco and beyond.",
    stat: "10K+ players",
  },
  {
    id: 2,
    from: "right",
    start: 0.15,
    end: 0.3,
    card: "right",
    box: { left: 216, top: 64, w: 132, h: 152, z: 2 },
    title: "📹 Clip Sharing",
    text: "Upload and share your best gaming moments.",
    stat: "50K+ clips",
  },
  {
    id: 3,
    from: "top",
    start: 0.3,
    end: 0.4,
    card: "left",
    box: { left: 70, top: 10, w: 220, h: 124, z: 3 },
    title: "💬 Real-Time Chat",
    text: "WebSocket powered instant messaging.",
    stat: "0ms delay",
  },
  {
    id: 4,
    from: "bottom-left",
    start: 0.4,
    end: 0.5,
    card: "right",
    spin: true,
    bounce: true,
    box: { left: 118, top: 102, w: 44, h: 44, z: 7 },
    title: "🎯 Looking For Group",
    text: "Find your perfect teammates instantly.",
    stat: "Smart matching",
  },
  {
    id: 5,
    from: "bottom-right",
    start: 0.5,
    end: 0.6,
    card: "left",
    spin: true,
    bounce: true,
    box: { left: 198, top: 102, w: 44, h: 44, z: 7 },
    title: "🏆 Tournaments",
    text: "Compete and win in community tournaments.",
    stat: "500+ events",
  },
  {
    id: 6,
    from: "left",
    start: 0.6,
    end: 0.68,
    card: "right",
    box: { left: 80, top: 44, w: 48, h: 48, z: 6 },
    title: "👥 Friend System",
    text: "Build your squad and manage your network.",
    stat: "25K+ friendships",
  },
  {
    id: 7,
    from: "right",
    start: 0.68,
    end: 0.76,
    card: "left",
    box: { left: 232, top: 38, w: 60, h: 60, z: 6 },
    title: "🤖 MocroBot AI",
    text: "Your personal Gemini-powered gaming assistant.",
    stat: "AI powered",
  },
  {
    id: 8,
    from: "top",
    start: 0.76,
    end: 0.84,
    card: "right",
    box: { left: 132, top: 28, w: 96, h: 56, z: 5 },
    title: "📰 Social Feed",
    text: "Stay updated with your gaming community.",
    stat: "Live updates",
  },
  {
    id: 9,
    from: "top-left",
    start: 0.84,
    end: 0.92,
    card: "left",
    box: { left: 76, top: 0, w: 208, h: 30, z: 1 },
    title: "🔔 Notifications",
    text: "Never miss a moment with real-time alerts.",
    stat: "Instant alerts",
  },
  {
    id: 10,
    scaleIn: true,
    glow: true,
    start: 0.92,
    end: 1.0,
    card: "right",
    box: { left: 164, top: 150, w: 32, h: 32, z: 8 },
    title: "🚀 MocroVerse",
    text: "The complete gaming universe. All in one place.",
    stat: "All in one",
  },
];

const STATS = [
  { icon: "🎮", target: 10000, suffix: "+", label: "Players" },
  { icon: "📹", target: 50000, suffix: "+", label: "Clips Shared" },
  { icon: "🏆", target: 500, suffix: "+", label: "Tournaments" },
  { icon: "👥", target: 25000, suffix: "+", label: "Friendships" },
];

const BODY_GRADIENT = "linear-gradient(135deg, #23234d, #16213e, #0f3460)";
const BODY_SHADOW =
  "inset 0 3px 7px rgba(255,255,255,0.09), inset 0 -10px 22px rgba(0,0,0,0.55)";
const CROSS_CLIP =
  "polygon(36% 0,64% 0,64% 36%,100% 36%,100% 64%,64% 64%,64% 100%,36% 100%,36% 64%,0 64%,0 36%,36% 36%)";

// Particle + confetti pools — generated once so Math.random() never runs
// during render (React's purity rule forbids that).
const PARTICLES = Array.from({ length: 40 }, (_, i) => ({
  id: i,
  left: Math.random() * 100,
  top: Math.random() * 100,
  size: 1 + Math.random() * 3,
  delay: Math.random() * 9,
  duration: 7 + Math.random() * 11,
  cyan: Math.random() > 0.5,
}));

const CONFETTI_COLORS = ["#a855f7", "#06b6d4", "#ec4899", "#22c55e", "#f59e0b"];
const CONFETTI = Array.from({ length: 38 }, (_, i) => ({
  id: i,
  left: Math.random() * 100,
  delay: Math.random() * 3.5,
  duration: 3 + Math.random() * 3.5,
  size: 5 + Math.random() * 8,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
}));

const STYLES = `
@keyframes dv-blink { 0%,49% { opacity: 1 } 50%,100% { opacity: 0 } }
@keyframes dv-float {
  0%,100% { transform: translate(0,0); opacity: .2 }
  50% { transform: translate(11px,-26px); opacity: .9 }
}
@keyframes dv-fade-up {
  from { opacity: 0; transform: translateY(26px) }
  to { opacity: 1; transform: translateY(0) }
}
@keyframes dv-pulse-filter {
  0%,100% { filter: drop-shadow(0 0 12px rgba(124,58,237,.55)) }
  50% { filter: drop-shadow(0 0 36px rgba(168,85,247,.95)) }
}
@keyframes dv-confetti {
  0% { transform: translateY(-30px) rotate(0deg); opacity: 1 }
  100% { transform: translateY(88vh) rotate(560deg); opacity: .12 }
}
.dv-piece { will-change: transform, opacity }
.dv-card { transition: opacity .45s ease, transform .45s ease }
.dv-dot { transition: transform .3s ease, background .3s ease, box-shadow .3s ease }
.dv-dot-on { background: #a855f7 !important; box-shadow: 0 0 12px rgba(168,85,247,.95); transform: scale(1.55) }
.dv-assembled, .dv-glow { animation: dv-pulse-filter 2.6s ease-in-out infinite }
@media (prefers-reduced-motion: reduce) {
  .discover-root *, .discover-root *::before, .discover-root *::after {
    animation: none !important;
    transition: none !important;
  }
}
`;

/* -------------------------------------------------------------------------- */
/*  Scroll math                                                                 */
/* -------------------------------------------------------------------------- */

function applyPiece(el, piece, progress) {
  let e;
  if (progress <= piece.start) e = 0;
  else if (progress >= piece.end) e = 1;
  else {
    const p = (progress - piece.start) / (piece.end - piece.start);
    e = piece.bounce ? easeOutBack(p) : easeOutCubic(p);
  }

  el.style.opacity = String(clamp01(e));

  if (piece.scaleIn) {
    el.style.transform = `scale(${Math.max(0, e)})`;
    return;
  }

  const [fx, fy] = FROM[piece.from];
  const ox = fx * (1 - e);
  const oy = fy * (1 - e);
  const spin = piece.spin ? (1 - e) * 320 : 0;
  el.style.transform = `translate(${ox}px, ${oy}px) rotate(${spin}deg)`;
}

/* -------------------------------------------------------------------------- */
/*  Visual primitives                                                           */
/* -------------------------------------------------------------------------- */

function ParticleField({ count = 26 }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {PARTICLES.slice(0, count).map((d) => (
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

function HeroTitle() {
  const typed = useTypewriter("MocroVerse", 115);
  return (
    <h1 className="text-7xl font-black leading-none md:text-8xl">
      <span className="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
        {typed}
      </span>
      <span
        className="ml-1 inline-block text-purple-400"
        style={{ animation: "dv-blink 1s step-end infinite" }}
      >
        ▋
      </span>
    </h1>
  );
}

/** Inner artwork for one controller piece. */
function PieceVisual({ id }) {
  if (id === 1 || id === 2) {
    const grip = id === 1;
    return (
      <div
        className="h-full w-full"
        style={{
          background: BODY_GRADIENT,
          boxShadow: BODY_SHADOW,
          borderRadius: grip
            ? "54% 46% 56% 44% / 60% 58% 42% 40%"
            : "46% 54% 44% 56% / 58% 60% 40% 42%",
          transform: `rotate(${grip ? -22 : 22}deg)`,
        }}
      />
    );
  }
  if (id === 3) {
    return (
      <div
        className="h-full w-full"
        style={{
          background: BODY_GRADIENT,
          boxShadow: BODY_SHADOW,
          borderRadius: "66px 66px 48px 48px",
        }}
      />
    );
  }
  if (id === 8) {
    return (
      <div
        className="h-full w-full"
        style={{
          background: "linear-gradient(160deg, #2a2a58, #14142d)",
          border: "1px solid rgba(255,255,255,0.13)",
          borderRadius: 14,
          boxShadow: "inset 0 0 14px rgba(0,0,0,0.5)",
        }}
      />
    );
  }
  if (id === 6) {
    return (
      <div
        className="h-full w-full"
        style={{
          background: "linear-gradient(150deg, #1c1c3a, #101023)",
          clipPath: CROSS_CLIP,
          boxShadow: "0 2px 8px rgba(0,0,0,0.6)",
        }}
      />
    );
  }
  if (id === 7) {
    const btns = [
      { c: "#22c55e", s: "△", left: 20, top: 0 },
      { c: "#ec4899", s: "○", left: 40, top: 20 },
      { c: "#06b6d4", s: "✕", left: 20, top: 40 },
      { c: "#a855f7", s: "□", left: 0, top: 20 },
    ];
    return (
      <div className="relative h-full w-full">
        {btns.map((b) => (
          <span
            key={b.s}
            className="absolute grid place-items-center rounded-full text-[9px] font-bold text-white/90"
            style={{
              left: b.left,
              top: b.top,
              width: 20,
              height: 20,
              background: b.c,
              boxShadow: `0 0 10px ${b.c}`,
            }}
          >
            {b.s}
          </span>
        ))}
      </div>
    );
  }
  if (id === 4 || id === 5) {
    return (
      <div
        className="h-full w-full rounded-full"
        style={{
          background: "radial-gradient(circle at 38% 32%, #34345f, #0a0a18)",
          border: "2px solid rgba(124,58,237,0.45)",
          boxShadow:
            "inset 0 3px 6px rgba(255,255,255,0.12), 0 3px 8px rgba(0,0,0,0.6)",
        }}
      />
    );
  }
  if (id === 9) {
    const pills = [
      { left: 8, top: 0 },
      { left: 16, top: 15 },
      { left: 154, top: 0 },
      { left: 146, top: 15 },
    ];
    return (
      <div className="relative h-full w-full">
        {pills.map((p, i) => (
          <span
            key={i}
            className="absolute rounded-full"
            style={{
              left: p.left,
              top: p.top,
              width: 48,
              height: 13,
              background: "linear-gradient(180deg, #26264c, #14142b)",
              boxShadow: "inset 0 1px 2px rgba(255,255,255,0.1)",
            }}
          />
        ))}
      </div>
    );
  }
  // id 10 — MocroVerse logo
  return (
    <div
      className="grid h-full w-full place-items-center rounded-full text-base font-black text-white"
      style={{
        background: "linear-gradient(135deg, #7c3aed, #06b6d4)",
        boxShadow: "0 0 22px rgba(124,58,237,0.85)",
      }}
    >
      M
    </div>
  );
}

/** The full controller. In `assembled` mode pieces render at rest; otherwise
 *  they start hidden and are driven imperatively via `pieceRefs`. */
function Controller({ pieceRefs, controllerRef, assembled }) {
  return (
    <div
      ref={controllerRef}
      className="relative"
      style={{ width: 360, height: 232 }}
    >
      {PIECES.map((p, i) => (
        <div
          key={p.id}
          ref={
            pieceRefs
              ? (el) => {
                  pieceRefs.current[i] = el;
                }
              : undefined
          }
          className={`dv-piece absolute ${assembled ? "" : "opacity-0"}`}
          style={{
            left: p.box.left,
            top: p.box.top,
            width: p.box.w,
            height: p.box.h,
            zIndex: p.box.z,
          }}
        >
          <PieceVisual id={p.id} />
        </div>
      ))}
    </div>
  );
}

function InfoCard({ piece }) {
  return (
    <div className="w-[280px] max-w-[82vw] rounded-2xl border border-purple-500/30 bg-white/5 p-6 backdrop-blur-lg shadow-[0_0_30px_rgba(124,58,237,0.25)]">
      <h3 className="text-xl font-bold text-white">{piece.title}</h3>
      <p className="mt-2 text-sm text-gray-300">{piece.text}</p>
      <span className="mt-4 inline-block rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
        {piece.stat}
      </span>
    </div>
  );
}

function StatItem({ icon, target, suffix, label, inView }) {
  const n = useCountUp(target, inView);
  return (
    <div className="flex flex-col items-center gap-1 text-center">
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

function StatsBar() {
  const [ref, inView] = useInView();
  return (
    <section
      id="dv-stats"
      ref={ref}
      className="border-y border-purple-500/15 bg-white/[0.02] px-6 py-12"
    >
      <div className="mx-auto grid max-w-4xl grid-cols-2 gap-8 md:grid-cols-4">
        {STATS.map((s) => (
          <StatItem key={s.label} {...s} inView={inView} />
        ))}
      </div>
    </section>
  );
}

function Confetti() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {CONFETTI.map((c) => (
        <span
          key={c.id}
          className="absolute top-0 rounded-sm"
          style={{
            left: `${c.left}%`,
            width: `${c.size}px`,
            height: `${c.size}px`,
            background: c.color,
            animation: `dv-confetti ${c.duration}s linear ${c.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                        */
/* -------------------------------------------------------------------------- */

export default function Discover() {
  const reduced = prefersReducedMotion();

  const sectionRef = useRef(null);
  const controllerRef = useRef(null);
  const pieceRefs = useRef([]);
  const cardRefs = useRef([]);
  const dotRefs = useRef([]);
  const fillRef = useRef(null);
  const hintRef = useRef(null);

  useEffect(() => {
    if (reduced) return undefined;
    let raf = 0;

    const update = () => {
      raf = 0;
      const section = sectionRef.current;
      if (!section) return;

      const total = section.offsetHeight - window.innerHeight;
      const top = section.getBoundingClientRect().top;
      const progress = total > 0 ? clamp01(-top / total) : 0;

      for (let i = 0; i < PIECES.length; i += 1) {
        const el = pieceRefs.current[i];
        if (el) applyPiece(el, PIECES[i], progress);

        const card = cardRefs.current[i];
        if (card) {
          const nextStart =
            i < PIECES.length - 1 ? PIECES[i + 1].start : 1.01;
          const active =
            progress >= PIECES[i].start && progress < nextStart;
          card.style.opacity = active ? "1" : "0";
          card.style.transform = active
            ? "translateX(0)"
            : `translateX(${PIECES[i].card === "left" ? -28 : 28}px)`;
        }

        const dot = dotRefs.current[i];
        if (dot) dot.classList.toggle("dv-dot-on", progress >= PIECES[i].start);
      }

      if (fillRef.current) {
        fillRef.current.style.transform = `scaleY(${progress})`;
      }
      if (hintRef.current) {
        hintRef.current.style.opacity = String(clamp01(1 - progress * 5));
      }
      if (controllerRef.current) {
        controllerRef.current.classList.toggle("dv-assembled", progress > 0.9);
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduced]);

  const scrollTo = (id) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="discover-root relative -mx-4 -my-6 bg-[#0a0a0f] text-white md:mx-0">
      <style>{STYLES}</style>

      {/* ===================== SECTION 1 — HERO ===================== */}
      <section className="relative flex min-h-[90vh] flex-col items-center justify-center overflow-hidden px-6 text-center">
        <ParticleField count={30} />
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-600/20 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.06] blur-[2px]"
          style={{ transform: "translate(-50%,-50%) scale(1.7)" }}
          aria-hidden
        >
          <Controller assembled />
        </div>

        <div className="relative">
          <HeroTitle />
          <p
            className="mt-6 text-lg text-gray-300"
            style={{ animation: "dv-fade-up .6s ease-out 1.4s both" }}
          >
            Scroll to discover the universe 🎮
          </p>
          <button
            type="button"
            onClick={() => scrollTo("dv-assembly")}
            aria-label="Scroll to controller assembly"
            className="mt-8 text-3xl text-purple-300"
            style={{ animation: "dv-fade-up .6s ease-out 1.7s both" }}
          >
            <span className="inline-block animate-bounce">↓</span>
          </button>
        </div>
      </section>

      {/* ============== SECTION 2 — CONTROLLER ASSEMBLY ============== */}
      {reduced ? (
        <section className="px-6 py-20">
          <div className="mb-12 grid place-items-center">
            <Controller assembled />
          </div>
          <div className="mx-auto grid max-w-4xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PIECES.map((p) => (
              <InfoCard key={p.id} piece={p} />
            ))}
          </div>
        </section>
      ) : (
        <section
          id="dv-assembly"
          ref={sectionRef}
          className="relative"
          style={{ height: "500vh" }}
        >
          <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden">
            <div
              className="pointer-events-none absolute h-[420px] w-[420px] rounded-full bg-purple-600/15 blur-3xl"
              aria-hidden
            />

            {/* The controller */}
            <div className="origin-center scale-[0.62] sm:scale-75 md:scale-100">
              <Controller
                pieceRefs={pieceRefs}
                controllerRef={controllerRef}
              />
            </div>

            {/* Info cards — one shows at a time */}
            {PIECES.map((p, i) => (
              <div
                key={p.id}
                className={
                  p.card === "left"
                    ? "absolute bottom-6 left-1/2 -translate-x-1/2 md:bottom-auto md:left-6 md:top-1/2 md:translate-x-0 lg:left-12"
                    : "absolute bottom-6 left-1/2 -translate-x-1/2 md:bottom-auto md:left-auto md:right-6 md:top-1/2 md:translate-x-0 lg:right-12"
                }
              >
                <div
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  className="dv-card opacity-0"
                >
                  <InfoCard piece={p} />
                </div>
              </div>
            ))}

            {/* Progress indicator */}
            <div className="absolute right-3 top-1/2 hidden h-[260px] w-6 -translate-y-1/2 md:block">
              <div className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-white/10" />
              <div
                ref={fillRef}
                className="absolute left-1/2 top-0 h-full w-0.5 origin-top -translate-x-1/2 bg-gradient-to-b from-purple-500 to-cyan-400"
                style={{ transform: "translateX(-50%) scaleY(0)" }}
              />
              {PIECES.map((p, i) => (
                <span
                  key={p.id}
                  ref={(el) => {
                    dotRefs.current[i] = el;
                  }}
                  className="dv-dot absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-white/25"
                  style={{ top: `${(i / (PIECES.length - 1)) * 100}%` }}
                />
              ))}
            </div>

            {/* Scroll hint */}
            <p
              ref={hintRef}
              className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs uppercase tracking-[0.2em] text-purple-300/70"
            >
              keep scrolling ↓
            </p>
          </div>
        </section>
      )}

      {/* ================ SECTION 3 — COMPLETE REVEAL ================ */}
      <section className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-24 text-center">
        <Confetti />
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-600/20 blur-3xl"
          aria-hidden
        />
        <div className="dv-glow relative origin-center scale-90 md:scale-110">
          <Controller assembled />
        </div>
        <h2 className="relative mt-14 text-4xl font-bold md:text-5xl">
          Your Gaming Universe{" "}
          <span className="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
            Awaits
          </span>{" "}
          🚀
        </h2>
        <div className="relative mt-8 flex flex-wrap justify-center gap-4">
          <Link
            to="/"
            className="rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-7 py-3 font-bold text-white transition hover:scale-105"
            style={{ boxShadow: "0 0 35px rgba(124,58,237,0.6)" }}
          >
            Join MocroVerse
          </Link>
          <button
            type="button"
            onClick={() => scrollTo("dv-stats")}
            className="rounded-xl border border-purple-400/50 px-7 py-3 font-semibold text-purple-100 transition hover:border-purple-400 hover:bg-purple-500/10"
          >
            Learn More
          </button>
        </div>
      </section>

      {/* ===================== SECTION 4 — STATS ===================== */}
      <StatsBar />

      {/* =================== SECTION 5 — FINAL CTA =================== */}
      <section className="relative overflow-hidden px-6 py-28 text-center">
        <ParticleField count={16} />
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
        </div>
      </section>
    </div>
  );
}
