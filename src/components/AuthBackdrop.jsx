import { Component, lazy, Suspense, useEffect, useState } from "react";

// The R3F bundle is heavy — split it out so the Auth form paints first.
const AuthScene3D = lazy(() => import("./AuthScene3D"));

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Swallows R3F / WebGL errors so a missing context never breaks login. */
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
 * Floating geometric backdrop for /auth. Sits behind the form
 * (z-0, pointer-events-none) and only mounts after a short tick so
 * the form's first paint isn't blocked by Three.js boot.
 */
export default function AuthBackdrop() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const t = setTimeout(() => setEnabled(true), 60);
    return () => clearTimeout(t);
  }, []);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-0">
      <WebGLBoundary>
        <Suspense fallback={null}>
          <AuthScene3D />
        </Suspense>
      </WebGLBoundary>
    </div>
  );
}
