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
 * Fixed full-viewport backdrop for /auth — neon arena scene + radial
 * vignette + bottom fade so the form panel reads cleanly over it.
 * Scene mounts after a short tick so the form paints first.
 */
export default function LoginBackground() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const t = setTimeout(() => setEnabled(true), 60);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0">
      {enabled && (
        <WebGLBoundary>
          <Suspense fallback={null}>
            <LoginScene3D />
          </Suspense>
        </WebGLBoundary>
      )}

      {/* Radial vignette — pulls focus toward the centred form */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 30%, rgba(2,2,14,0.75) 100%)",
        }}
      />

      {/* Bottom fade so the scene settles into the page edge */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40"
        style={{
          background: "linear-gradient(to top, #02020e, transparent)",
        }}
      />
    </div>
  );
}
