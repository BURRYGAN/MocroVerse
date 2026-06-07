import { Component, lazy, Suspense, useEffect, useState } from "react";

// The 3D galaxy scene is heavy (R3F + three) — split it out so the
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
 * Fixed full-viewport backdrop for /auth — deep-black canvas hosting a
 * 3D spiral-galaxy particle field, with a subtle purple radial-gradient
 * overlay painted on top via CSS. The scene mounts 60 ms after first
 * paint so the form lands first, and is skipped entirely for users with
 * prefers-reduced-motion.
 */
export default function LoginBackground() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const t = setTimeout(() => setEnabled(true), 60);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-black">
      {/* 3D galaxy */}
      {enabled && (
        <WebGLBoundary>
          <Suspense fallback={null}>
            <LoginScene3D />
          </Suspense>
        </WebGLBoundary>
      )}

      {/* Subtle purple ambient glow — screen-blended on top of the canvas */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(124,58,237,0.16), transparent 65%)",
          mixBlendMode: "screen",
        }}
      />
    </div>
  );
}
