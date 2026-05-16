import { useEffect, useState } from "react";
import api from "../services/api";
import { REPORT_EVENT } from "../utils/report";
import { toast } from "../utils/toast";
import { IconClose, IconFlag } from "./Icon";

const REASONS = [
  "Harassment or bullying",
  "Hate speech",
  "Inappropriate content",
  "Spam",
  "Cheating / exploiting",
  "Impersonation",
  "Scam or fraud",
  "Other",
];

/**
 * Global report host — mount once (in MainLayout). Any component can open it
 * by calling report({ userId, label, context }) from utils/report.js.
 */
export default function Reporter() {
  const [target, setTarget] = useState(null); // { userId, label, context }
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onReport = (e) => {
      setTarget(e.detail || null);
      setReason(REASONS[0]);
      setDetails("");
      setBusy(false);
    };
    window.addEventListener(REPORT_EVENT, onReport);
    return () => window.removeEventListener(REPORT_EVENT, onReport);
  }, []);

  useEffect(() => {
    if (!target) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) setTarget(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [target, busy]);

  if (!target) return null;

  const close = () => {
    if (!busy) setTarget(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const parts = [];
      if (target.context) parts.push(`[${target.context}]`);
      parts.push(reason);
      if (details.trim()) parts.push(`— ${details.trim()}`);
      await api.post("/api/reports", {
        reported_user_id: target.userId,
        reason: parts.join(" ").slice(0, 500),
      });
      toast.success("Report submitted. Thanks for keeping MocroVerse safe.");
      setTarget(null);
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.response?.data?.errors?.reported_user_id?.[0] ||
          "Could not submit the report."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={close}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-ink-900 shadow-[0_30px_120px_rgba(0,0,0,0.6)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-20 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-rose-600 via-fuchsia-600 to-violet-700" />
          <div className="absolute inset-0 bg-grid opacity-30" />
          <div className="relative flex h-full items-center justify-between px-5">
            <div>
              <span className="chip border-white/30 text-white">
                <IconFlag className="h-3 w-3" />
                Report
              </span>
              <h2 className="display-font mt-1 truncate text-base font-extrabold tracking-[0.14em] text-white">
                {target.label ? `REPORT ${target.label.toUpperCase()}` : "REPORT USER"}
              </h2>
            </div>
            <button
              type="button"
              onClick={close}
              disabled={busy}
              aria-label="Close"
              className="grid h-9 w-9 place-items-center rounded-xl border border-white/30 bg-black/30 text-white backdrop-blur transition hover:bg-black/50 disabled:opacity-50"
            >
              <IconClose className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4 p-5">
          <div>
            <p className="section-heading mb-2">Reason</p>
            <div className="grid grid-cols-2 gap-2">
              {REASONS.map((r) => {
                const active = reason === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReason(r)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                      active
                        ? "border-rose-400/50 bg-rose-500/15 text-rose-100"
                        : "border-white/10 bg-white/[0.04] text-zinc-200 hover:border-white/20"
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="section-heading mb-2 block">
              Additional details (optional)
            </span>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value.slice(0, 400))}
              rows={3}
              placeholder="Add any context that helps the moderators…"
              className="w-full resize-none rounded-xl border border-white/10 bg-ink-950/60 px-3 py-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-rose-400/40 focus:ring-2 focus:ring-rose-400/10"
            />
            <p className="mt-1 text-right text-[11px] text-zinc-500">
              {details.length}/400
            </p>
          </label>

          <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-zinc-500">
            Reports are private and reviewed by the MocroVerse staff. False
            reports may affect your account.
          </p>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={close}
              disabled={busy}
              className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-200 transition hover:border-white/25 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-rose-100 transition hover:bg-rose-500/25 disabled:opacity-60"
            >
              <IconFlag className="h-3.5 w-3.5" />
              {busy ? "Submitting…" : "Submit report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
