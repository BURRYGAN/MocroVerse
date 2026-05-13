import { useEffect, useState } from "react";
import { TOAST_EVENT } from "../utils/toast";
import { IconCheck, IconClose, IconWarning } from "./Icon";

const TONE = {
  success: {
    border: "border-emerald-500/40",
    bg: "bg-emerald-500/10",
    text: "text-emerald-100",
    icon: <IconCheck className="h-4 w-4" />,
    glow: "shadow-[0_0_25px_rgba(16,185,129,0.25)]",
  },
  error: {
    border: "border-rose-500/40",
    bg: "bg-rose-500/10",
    text: "text-rose-100",
    icon: <IconWarning className="h-4 w-4" />,
    glow: "shadow-[0_0_25px_rgba(244,63,94,0.30)]",
  },
  info: {
    border: "border-cyan-500/40",
    bg: "bg-cyan-500/10",
    text: "text-cyan-100",
    icon: <IconCheck className="h-4 w-4" />,
    glow: "shadow-[0_0_25px_rgba(34,211,238,0.25)]",
  },
};

export default function Toaster() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const onToast = (e) => {
      const item = e.detail;
      setItems((prev) => [...prev, item]);
      if (item.duration > 0) {
        setTimeout(() => {
          setItems((prev) => prev.filter((t) => t.id !== item.id));
        }, item.duration);
      }
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  const dismiss = (id) =>
    setItems((prev) => prev.filter((t) => t.id !== id));

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex flex-col items-center gap-2 px-4">
      {items.map((t) => {
        const tone = TONE[t.tone] || TONE.info;
        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border ${tone.border} ${tone.bg} ${tone.glow} px-3 py-2.5 backdrop-blur-md`}
          >
            <span
              className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] ${tone.text}`}
            >
              {tone.icon}
            </span>
            <p className={`flex-1 text-sm ${tone.text}`}>{t.message}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:border-white/20 hover:text-white"
              aria-label="Dismiss"
            >
              <IconClose className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
