import { Component, lazy, Suspense } from "react";
import { Link } from "react-router-dom";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";

// The 3D scene (three.js, R3F, drei, postprocessing) is a heavy bundle —
// split it out so it only downloads when the immersive page actually runs.
const DiscoverScene = lazy(() => import("./DiscoverScene"));

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

const FEATURES = [
  { icon: "📰", title: "Social Feed",        text: "Share clips and posts with your squad.",   stat: "50K+ posts" },
  { icon: "🎬", title: "Clip Sharing",       text: "Drop your highlight reel, go viral.",      stat: "Trending" },
  { icon: "💬", title: "Real-Time Chat",     text: "WebSocket DMs with your team.",            stat: "<50ms" },
  { icon: "🎯", title: "Looking For Group",  text: "Find ranked teammates instantly.",         stat: "1K+ active" },
  { icon: "🏆", title: "Tournaments",        text: "Compete and climb the brackets.",          stat: "500+ events" },
  { icon: "👥", title: "Friend System",      text: "Build your gaming inner circle.",          stat: "25K+ links" },
  { icon: "🤖", title: "MocroBot AI",        text: "Gemini-powered gaming sidekick.",          stat: "AI" },
  { icon: "🔔", title: "Notifications",      text: "Realtime alerts, never miss out.",         stat: "Live" },
];

const STATS = [
  { label: "Players",       value: "10K+" },
  { label: "Tournaments",   value: "500+" },
  { label: "Posts shared",  value: "50K+" },
  { label: "Avg. ping",     value: "<50ms" },
];

/* -------------------------------------------------------------------------- */
/*  Loader                                                                     */
/* -------------------------------------------------------------------------- */

/** Shown while the 3D bundle + rocket model download. */
function RocketLoader() {
  return (
    // data-theme="dark" locks the loader to dark variables — without it,
    // `text-white` flips to dark navy in light mode and disappears against
    // the hardcoded `bg-[#03030a]`.
    <div data-theme="dark" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 overflow-hidden bg-[#03030a] text-white">
      {/* Ambient backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(168,85,247,0.18), transparent 60%)",
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.35]" />

      {/* Floating rocket with concentric rings */}
      <motion.div
        animate={{ y: [8, -8, 8], scale: [0.97, 1.03, 0.97] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        className="relative grid h-28 w-28 place-items-center"
      >
        <div className="absolute inset-0 animate-ping rounded-full border-2 border-purple-500/30" />
        <div
          className="absolute inset-3 animate-spin rounded-full border-2 border-cyan-500/50"
          style={{ animationDuration: "3.5s" }}
        />
        <div className="text-5xl drop-shadow-[0_0_25px_rgba(168,85,247,0.6)]">
          🚀
        </div>
      </motion.div>

      <div className="relative text-center">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-[11px] font-bold uppercase tracking-[0.5em] text-purple-300"
        >
          Preparing your universe
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="mt-3 text-3xl font-black tracking-tight md:text-4xl"
        >
          <span className="bg-gradient-to-r from-purple-300 via-fuchsia-300 to-cyan-300 bg-clip-text text-transparent">
            MOCROVERSE
          </span>
        </motion.div>
      </div>

      {/* Sweeping progress bar */}
      <div className="relative h-1 w-60 overflow-hidden rounded-full bg-white/[0.05] ring-1 ring-inset ring-white/10">
        <motion.div
          initial={{ x: "-100%" }}
          animate={{ x: "200%" }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-purple-500 via-fuchsia-500 to-cyan-400"
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Static / reduced-motion landing                                            */
/* -------------------------------------------------------------------------- */

const featureVariants = {
  hidden: { opacity: 0, y: 24 },
  show: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.04 * i, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

/** Accessible / no-WebGL fallback — full landing page, no 3D required. */
function StaticFallback() {
  return (
    // Static fallback (no-WebGL / reduced-motion) — also locked to dark.
    <div data-theme="dark" className="relative min-h-screen overflow-hidden bg-[#05050f] text-white">
      {/* Ambient backdrop (gradients first, grid on top so the grid stays crisp) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(168,85,247,0.22), transparent 60%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[70vh]"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 50% 100%, rgba(34,211,238,0.14), transparent 65%)",
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.22]" />

      {/* Hero */}
      <section className="relative mx-auto flex max-w-5xl flex-col items-center px-6 pb-12 pt-24 text-center md:pb-16 md:pt-32">
        <motion.span
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-purple-200 backdrop-blur"
        >
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400/70" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300" />
          </span>
          The Moroccan gaming universe
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="mt-5 font-gaming text-5xl leading-[1.05] tracking-tight md:text-7xl"
        >
          <span className="bg-gradient-to-r from-[#7C3AED] via-[#A78BFA] to-[#F43F5E] bg-clip-text text-transparent">
            MOCROVERSE
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="mt-4 max-w-2xl text-base text-gray-300 md:text-lg"
        >
          Squad up, chat in realtime, drop party codes on the LFG board, and climb the
          tournament brackets — all in one dark neon arena built for Moroccan gamers.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <Link
            to="/"
            className="group relative inline-flex items-center gap-2 rounded-2xl bg-[#F43F5E] px-7 py-3.5 font-gaming text-sm uppercase tracking-[0.18em] text-white outline-none transition duration-200 hover:bg-[#FB5471] focus-visible:ring-2 focus-visible:ring-[#A78BFA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05050f] active:translate-y-px"
            style={{ boxShadow: "0 0 35px rgba(244, 63, 94, 0.55)" }}
          >
            <span>Enter MocroVerse</span>
            <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
          </Link>
          <a
            href="#features"
            className="rounded-2xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-zinc-200 backdrop-blur transition hover:border-white/30 hover:bg-white/[0.08]"
          >
            See what&rsquo;s inside
          </a>
        </motion.div>

        {/* Stats strip */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-12 grid w-full grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur sm:grid-cols-4"
        >
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="text-2xl font-black md:text-3xl">
                <span className="bg-gradient-to-br from-white to-purple-200 bg-clip-text text-transparent">
                  {s.value}
                </span>
              </div>
              <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                {s.label}
              </div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Features grid */}
      <section id="features" className="relative mx-auto max-w-6xl px-6 pb-24">
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="text-center text-2xl font-black tracking-tight md:text-3xl"
        >
          Everything you need to play together
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="mx-auto mt-2 max-w-xl text-center text-sm text-gray-400"
        >
          Eight modules in one platform, designed around how Moroccan gamers actually queue up.
        </motion.p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              custom={i}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-60px" }}
              variants={featureVariants}
              whileHover={{ y: -4 }}
              transition={{ type: "spring", stiffness: 300, damping: 22 }}
              className="group relative overflow-hidden rounded-2xl border border-purple-500/20 bg-white/[0.03] p-5 backdrop-blur-md transition hover:border-purple-500/50"
              style={{ boxShadow: "0 10px 40px -20px rgba(124,58,237,0.35)" }}
            >
              {/* Glow on hover */}
              <div
                className="pointer-events-none absolute inset-0 opacity-0 transition group-hover:opacity-100"
                style={{
                  background:
                    "radial-gradient(ellipse at top left, rgba(168,85,247,0.18), transparent 60%)",
                }}
              />

              <div className="relative">
                <div className="text-3xl drop-shadow-[0_0_18px_rgba(168,85,247,0.4)]">
                  {f.icon}
                </div>
                <h3 className="mt-3 text-base font-bold text-white">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-400">{f.text}</p>
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
                  {f.stat}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.55 }}
          className="mt-16 flex flex-col items-center gap-4 rounded-3xl border border-white/10 bg-gradient-to-br from-purple-600/10 via-fuchsia-600/10 to-cyan-500/10 p-8 text-center backdrop-blur md:p-10"
        >
          <h3 className="font-gaming text-2xl tracking-tight md:text-3xl">Ready to queue up?</h3>
          <p className="max-w-md text-sm text-gray-300">
            Your squad is waiting. Jump in, claim a tag, and start climbing.
          </p>
          <Link
            to="/"
            className="group inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#A78BFA] to-[#F43F5E] px-8 py-4 font-gaming text-base uppercase tracking-[0.16em] text-white outline-none transition duration-200 hover:opacity-95 focus-visible:ring-2 focus-visible:ring-[#A78BFA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05050f]"
            style={{ boxShadow: "0 0 40px rgba(124, 58, 237, 0.6)" }}
          >
            Enter MocroVerse
            <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">→</span>
          </Link>
        </motion.div>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Boundary + entry                                                           */
/* -------------------------------------------------------------------------- */

/** If the WebGL scene fails to initialise, fall back to the static page. */
class SceneBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return <StaticFallback />;
    return this.props.children;
  }
}

export default function Discover() {
  if (prefersReducedMotion()) return <StaticFallback />;

  return (
    <SceneBoundary>
      <Suspense fallback={<RocketLoader />}>
        <DiscoverScene />
      </Suspense>
    </SceneBoundary>
  );
}
