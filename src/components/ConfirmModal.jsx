import { useEffect, useState } from "react";
import { IconClose, IconWarning } from "./Icon";

/**
 * ConfirmModal — neon dark confirm dialog.
 *
 * Props:
 *  - isOpen           boolean
 *  - onClose          () => void
 *  - onConfirm        () => void | Promise<void>
 *  - title            string
 *  - message          string | ReactNode
 *  - confirmLabel     string (default "Confirm Delete")
 *  - cancelLabel      string (default "Cancel")
 *  - danger           boolean (default true) — switches confirm to red, otherwise brand gradient
 *  - busy             boolean — disables actions while a parent op runs
 */
export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirm Delete",
  message = "Are you sure you want to delete this? This action cannot be undone.",
  confirmLabel = "Confirm Delete",
  cancelLabel = "Cancel",
  danger = true,
  busy = false,
}) {
  // phase: "closed" | "opening" | "open" | "closing"
  const [phase, setPhase] = useState(isOpen ? "open" : "closed");

  // Drive the phase via timers so all setState calls live in callbacks.
  useEffect(() => {
    if (isOpen) {
      const tMount = setTimeout(() => setPhase("opening"), 0);
      const tShow = setTimeout(() => setPhase("open"), 20);
      return () => {
        clearTimeout(tMount);
        clearTimeout(tShow);
      };
    }
    const tHide = setTimeout(() => setPhase("closing"), 0);
    const tUnmount = setTimeout(() => setPhase("closed"), 220);
    return () => {
      clearTimeout(tHide);
      clearTimeout(tUnmount);
    };
  }, [isOpen]);

  // Esc to close
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (phase === "closed") return null;

  const visible = phase === "open";

  const confirmClass = danger
    ? "border-rose-500/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 hover:border-rose-400/60 shadow-[0_0_25px_rgba(244,63,94,0.35)]"
    : "text-white shadow-[0_0_25px_rgba(124,58,237,0.35)]";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={onClose}
      className={`fixed inset-0 z-[60] flex items-center justify-center p-4 transition-all duration-200 ${
        visible
          ? "bg-black/80 backdrop-blur-md opacity-100"
          : "bg-black/0 opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-md transform overflow-hidden rounded-3xl border border-white/10 bg-ink-900 shadow-[0_30px_120px_rgba(0,0,0,0.6)] transition-all duration-200 ease-out ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-2 scale-95 opacity-0"
        }`}
      >
        {/* Decorative banner */}
        <div className="relative h-20 overflow-hidden">
          <div
            className={`absolute inset-0 bg-gradient-to-br ${
              danger
                ? "from-rose-600 via-fuchsia-600 to-violet-700"
                : "from-violet-700 via-fuchsia-500 to-cyan-500"
            }`}
          />
          <div className="absolute inset-0 bg-grid opacity-30" />
          <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-black/30 blur-3xl" />
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-lg border border-white/30 bg-black/30 text-white backdrop-blur transition hover:bg-black/50 disabled:opacity-50"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>

        <div className="relative -mt-8 px-6 pb-6">
          {/* Floating warning badge */}
          <div className="mb-4 flex justify-center">
            <div className="relative">
              <span
                className={`absolute inset-0 animate-ping rounded-2xl ${
                  danger ? "bg-rose-500/40" : "bg-cyan-500/40"
                }`}
              />
              <span
                className={`relative grid h-14 w-14 place-items-center rounded-2xl border ${
                  danger
                    ? "border-rose-400/40 bg-rose-500/20 text-rose-200"
                    : "border-cyan-400/40 bg-cyan-500/15 text-cyan-200"
                } shadow-lg shadow-black/40 backdrop-blur`}
              >
                <IconWarning className="h-7 w-7" />
              </span>
            </div>
          </div>

          <h2
            id="confirm-modal-title"
            className="display-font text-center text-xl font-extrabold tracking-[0.08em] text-white"
          >
            {title}
          </h2>

          <p className="mt-2 text-center text-sm leading-relaxed text-zinc-300">
            {message}
          </p>

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.08] disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={busy}
              className={`group relative inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] transition active:translate-y-px disabled:opacity-60 ${
                danger
                  ? `border ${confirmClass}`
                  : "text-white"
              }`}
            >
              {!danger && (
                <>
                  <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500" />
                  <span className="absolute -inset-px rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400 opacity-50 blur-md transition group-hover:opacity-80" />
                </>
              )}
              {danger && (
                <IconWarning className="relative h-3.5 w-3.5" />
              )}
              <span className="relative">
                {busy ? "Please wait…" : confirmLabel}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
