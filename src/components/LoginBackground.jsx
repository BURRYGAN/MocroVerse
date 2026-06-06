import { Component, lazy, Suspense, useEffect, useState } from "react";

// R3F + drei + postprocessing is a heavy bundle — split it out so the
// auth form's first paint isn't blocked by Three.js boot.
const LoginScene3D = lazy(() => import("./LoginScene3D"));

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Swallows R3F / WebGL errors so a missing context never blocks login. */
class WebGLBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Fixed full-viewport backdrop for /auth:
 *   - dark base
 *   - 3 large blurred radial-gradient glow orbs (screen-blended so they
 *     add color to the 3D scene above)
 *   - the 3D arena Canvas (transparent so the orbs show through)
 *   - a subtle cyan scan-line sweeping top → bottom
 *   - radial vignette + bottom fade so the centred form reads cleanly
 *
 * The scene mounts after a short tick so the form paints first, and is
 * skipped entirely for users with prefers-reduced-motion.
 */
export default function LoginBackground() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const t = setTimeout(() => setEnabled(true), 60);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Pitch-black base */}
      <div className="absolute inset-0 bg-[#02020e]" />

      {/* Large blurred glow orbs — they live BEHIND the canvas in DOM
       *  order; the canvas is rendered with alpha so the orbs show
       *  through wherever the scene is transparent. The 3rd orb sits on
       *  top with mix-blend-screen for a soft atmospheric haze. */}
      <div
        className="absolute"
        style={{
          left: "-12%",
          top: "-18%",
          width: "55vw",
          height: "55vw",
          background:
            "radial-gradient(circle, rgba(124,58,237,0.45), transparent 65%)",
          filter: "blur(70px)",
        }}
      />
      <div
        className="absolute"
        style={{
          right: "-10%",
          bottom: "-5%",
          width: "60vw",
          height: "60vw",
          background:
            "radial-gradient(circle, rgba(6,182,212,0.35), transparent 65%)",
          filter: "blur(90px)",
        }}
      />

      {/* 3D arena scene (transparent canvas) */}
      {enabled && (
        <WebGLBoundary>
          <Suspense fallback={null}>
            <LoginScene3D />
          </Suspense>
        </WebGLBoundary>
      )}

      {/* Third orb — sits OVER the canvas with screen blend for haze */}
      <div
        className="absolute"
        style={{
          left: "40%",
          top: "55%",
          width: "45vw",
          height: "45vw",
          transform: "translate(-50%, -50%)",
          background:
            "radial-gradient(circle, rgba(168,85,247,0.28), transparent 70%)",
          filter: "blur(80px)",
          mixBlendMode: "screen",
        }}
      />

      {/* Scan line — subtle cyan bar sweeping top → bottom */}
      <div
        className="login-scan-sweep absolute inset-x-0 h-[2px]"
        style={{
          background:
            "linear-gradient(to right, transparent, rgba(6,182,212,0.55), transparent)",
          boxShadow: "0 0 18px rgba(6,182,212,0.35)",
          mixBlendMode: "screen",
        }}
      />

      {/* Radial vignette — pulls focus toward the form */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 30%, rgba(2,2,14,0.75) 100%)",
        }}
      />

      {/* Bottom fade so the scene settles into the page edge */}
      <div
        className="absolute inset-x-0 bottom-0 h-40"
        style={{
          background: "linear-gradient(to top, #02020e, transparent)",
        }}
      />

      {/* Local keyframes for the scan-line sweep */}
      <style>{`
        @keyframes login-scan-sweep-kf {
          0%   { transform: translateY(-4px); opacity: 0; }
          8%   { opacity: 1; }
          92%  { opacity: 1; }
          100% { transform: translateY(100vh); opacity: 0; }
        }
        .login-scan-sweep {
          top: 0;
          animation: login-scan-sweep-kf 7s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .login-scan-sweep { animation: none; opacity: 0; }
        }
      `}</style>
    </div>
  );
}
