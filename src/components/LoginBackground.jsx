import { Component, lazy, Suspense, useEffect, useState } from "react";
import { useTheme } from "../hooks/useTheme";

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
  const { theme } = useTheme();
  const isLight = theme === "light";

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const t = setTimeout(() => setEnabled(true), 60);
    return () => clearTimeout(t);
  }, []);

  return (
    // Wrapper bg flips per theme. In dark: hardcoded `bg-black` so the
    // 3D Canvas (also black) blends seamlessly. In light: transparent so
    // the page's `bg-app` (the warm watercolor wash) shows through and
    // the LoginScene3D Canvas renders with alpha:true on top.
    <div
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${
        isLight ? "bg-transparent" : "bg-black"
      }`}
    >
      {/* 3D galaxy */}
      {enabled && (
        <WebGLBoundary>
          <Suspense fallback={null}>
            <LoginScene3D />
          </Suspense>
        </WebGLBoundary>
      )}

      {/* Ambient brand glow over the galaxy. In dark: bright purple at 16%
          with `screen` blend so it lights the dark canvas. In light: same
          purple at 10% with `multiply` blend so it tints the white page
          without going neon. */}
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? "radial-gradient(ellipse at center, rgba(124,58,237,0.10), transparent 65%)"
            : "radial-gradient(ellipse at center, rgba(124,58,237,0.16), transparent 65%)",
          mixBlendMode: isLight ? "multiply" : "screen",
        }}
      />
    </div>
  );
}
