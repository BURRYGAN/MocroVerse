import { Component, lazy, Suspense } from "react";
import { Link } from "react-router-dom";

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
  { icon: "📰", title: "Social Feed", text: "Share your gaming moments." },
  { icon: "🎬", title: "Clip Sharing", text: "Go viral with your highlights." },
  { icon: "💬", title: "Real-Time Chat", text: "Instant WebSocket messaging." },
  { icon: "🎯", title: "Looking For Group", text: "Find your perfect squad." },
  { icon: "🏆", title: "Tournaments", text: "Compete and become a legend." },
  { icon: "👥", title: "Friend System", text: "Build and manage your squad." },
  { icon: "🤖", title: "MocroBot AI", text: "Your Gemini-powered assistant." },
  { icon: "🔔", title: "Notifications", text: "Never miss a moment." },
];

/** Shown while the 3D bundle + rocket model download. */
function RocketLoader() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-[#03030a]">
      <div className="relative flex h-24 w-24 items-center justify-center">
        <div className="absolute inset-0 animate-ping rounded-full border-2 border-purple-500/30" />
        <div className="absolute inset-2 animate-spin rounded-full border-2 border-cyan-500/50" />
        <div className="text-4xl">🚀</div>
      </div>
      <div className="text-lg font-black uppercase tracking-[0.4em] text-purple-300">
        Loading Universe
      </div>
      <div className="h-px w-40 overflow-hidden rounded bg-gray-800">
        <div className="h-full w-1/2 animate-pulse bg-gradient-to-r from-purple-500 to-cyan-400" />
      </div>
    </div>
  );
}

/** Accessible / no-WebGL fallback — a plain feature page, no 3D. */
function StaticFallback() {
  return (
    <div className="relative -mx-4 -my-6 min-h-screen bg-[#05050f] px-6 py-20 text-white md:mx-0">
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-5xl font-black text-transparent md:text-7xl">
          MOCROVERSE
        </h1>
        <p className="mt-4 text-gray-300">
          The complete gaming universe for Moroccan players 🚀
        </p>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-purple-500/30 bg-white/5 p-5 text-left backdrop-blur-md"
            >
              <div className="text-3xl">{f.icon}</div>
              <h3 className="mt-2 font-bold text-white">{f.title}</h3>
              <p className="mt-1 text-sm text-gray-400">{f.text}</p>
            </div>
          ))}
        </div>
        <Link
          to="/"
          className="mt-12 inline-block rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-8 py-4 text-lg font-bold text-white transition hover:scale-105"
          style={{ boxShadow: "0 0 35px rgba(124,58,237,0.6)" }}
        >
          Enter MocroVerse
        </Link>
      </div>
    </div>
  );
}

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
