import { useEffect, useRef } from "react";

/**
 * Tracks page scroll as a 0..1 progress value.
 *
 * Returns a ref (not state) on purpose: the 3D render loop reads it every
 * frame, and driving that through React state would re-render the whole
 * scene tree on every scroll event. The scroll listener is rAF-throttled.
 */
export function useScrollProgress() {
  const progress = useRef(0);

  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const max =
        document.documentElement.scrollHeight - window.innerHeight;
      progress.current =
        max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return progress;
}
