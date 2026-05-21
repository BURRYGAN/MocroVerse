import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../services/api";
import { getUser } from "../utils/auth";
import { toast } from "../utils/toast";
import { report } from "../utils/report";
import ConfirmModal from "../components/ConfirmModal";
import {
  IconCheck,
  IconClose,
  IconCrosshair,
  IconFlag,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconShield,
  IconSparkle,
  IconTrash,
  IconTrophy,
  IconUsers,
} from "../components/Icon";

const GAMES = [
  { name: "Valorant", icon: "🎯" },
  { name: "League of Legends", icon: "⚔️" },
  { name: "EA FC", icon: "⚽" },
  { name: "Fortnite", icon: "🏗️" },
  { name: "Rocket League", icon: "🚀" },
  { name: "Call of Duty", icon: "🔫" },
  { name: "CS2", icon: "💣" },
  { name: "Apex Legends", icon: "🦾" },
  { name: "Other", icon: "🎮" },
];

// Derived list for the page's plain filter dropdown.
const GAME_OPTIONS = GAMES.map((g) => g.name);

const FORMAT_OPTIONS = [
  "Single Elimination",
  "Double Elimination",
  "Round Robin",
  "Battle Royale",
];

const PLAYER_PRESETS = [8, 16, 32, 64, 128, 256];

const STATUS_META = {
  open: {
    label: "Registration open",
    chip: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
    dot: "bg-emerald-400",
  },
  ongoing: {
    label: "Live",
    chip: "border-amber-400/30 bg-amber-400/10 text-amber-200",
    dot: "bg-amber-400",
  },
  completed: {
    label: "Completed",
    chip: "border-zinc-500/30 bg-white/[0.04] text-zinc-300",
    dot: "bg-zinc-500",
  },
  cancelled: {
    label: "Cancelled",
    chip: "border-rose-500/30 bg-rose-500/10 text-rose-300",
    dot: "bg-rose-500",
  },
};

function statusMeta(s) {
  return STATUS_META[s] || STATUS_META.open;
}

function initials(label) {
  const s = String(label || "?").trim();
  if (!s) return "?";
  const parts = s.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatRelative(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)}d ago`;
  return d.toLocaleDateString([], { day: "2-digit", month: "short" });
}

function formatSchedule(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString([], {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toLocalInputValue(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

/* -------------------------------------------------------------------------- */
/*  Create modal                                                               */
/* -------------------------------------------------------------------------- */

function PrimaryCTA({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn-neon group relative inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold uppercase tracking-[0.16em] text-white transition active:translate-y-px"
    >
      <span className="absolute inset-0 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 opacity-90 transition group-hover:opacity-100" />
      <span className="absolute -inset-px rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400 opacity-50 blur-md transition group-hover:opacity-80 group-hover:blur-lg" />
      <span className="absolute inset-0 overflow-hidden rounded-2xl">
        <span className="absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-white/20 opacity-0 transition-all duration-700 group-hover:left-full group-hover:opacity-100" />
      </span>
      <span className="relative inline-flex items-center gap-2">
        <IconSparkle className="h-4 w-4" />
        <span className="display-font">{children}</span>
      </span>
    </button>
  );
}

function FieldHeader({ icon, label, hint }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-300">
        <span className="grid h-5 w-5 place-items-center rounded-md border border-white/10 bg-white/[0.04] text-cyan-300">
          {icon}
        </span>
        {label}
      </span>
      {hint && <span className="text-[11px] text-zinc-500">{hint}</span>}
    </div>
  );
}

/** Toggle pill — used for format + max-player selectors. */
function Pill({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm font-medium transition active:translate-y-px ${
        active
          ? "border-violet-500 bg-violet-500 text-white shadow-[0_0_18px_rgba(124,58,237,0.5)]"
          : "border-white/15 bg-transparent text-zinc-400 hover:border-violet-400 hover:text-zinc-200"
      }`}
    >
      {children}
    </button>
  );
}

/** Visual game-card grid selector. */
function GameGrid({ value, onChange }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {GAMES.map((g) => {
        const active = value === g.name;
        return (
          <button
            key={g.name}
            type="button"
            onClick={() => onChange(g.name)}
            className={`group relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 p-3 transition duration-150 hover:scale-105 ${
              active
                ? "border-violet-500 bg-violet-500/20 shadow-[0_0_22px_rgba(124,58,237,0.4)]"
                : "border-transparent bg-white/[0.04] hover:border-violet-400"
            }`}
          >
            {active && (
              <span className="absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-violet-500 text-white shadow-[0_0_10px_rgba(124,58,237,0.7)]">
                <IconCheck className="h-2.5 w-2.5" />
              </span>
            )}
            <span className="text-2xl leading-none" aria-hidden>
              {g.icon}
            </span>
            <span
              className={`text-center text-[11px] font-semibold leading-tight ${
                active ? "text-white" : "text-zinc-300"
              }`}
            >
              {g.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function CreateModal({ open, onClose, onCreated }) {
  const initial = useRef({
    title: "",
    game: "Valorant",
    mode: "",
    format: "Single Elimination",
    prize: "",
    description: "",
    max_participants: 16,
    starts_at: "",
  });
  const [form, setForm] = useState(initial.current);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) {
      setForm(initial.current);
      setBusy(false);
      setError("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const change = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };
  const setField = (name, value) =>
    setForm((prev) => ({ ...prev, [name]: value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Give your tournament a title.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const payload = {
        title: form.title.trim(),
        game: form.game,
        mode: form.mode || null,
        format: form.format || null,
        prize: form.prize || null,
        description: form.description || null,
        max_participants: Number(form.max_participants) || 16,
      };
      if (form.starts_at) {
        payload.starts_at = new Date(form.starts_at).toISOString();
      }
      const res = await api.post("/api/tournaments", payload);
      onCreated?.(res.data?.tournament);
      toast.success("Tournament created.");
      onClose();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.errors?.title?.[0] ||
          "Could not create tournament."
      );
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  const presetDate = (mins) => {
    const d = new Date(Date.now() + mins * 60_000);
    setForm((prev) => ({ ...prev, starts_at: toLocalInputValue(d) }));
  };

  const playerCount = Number(form.max_participants);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/10 bg-ink-900 shadow-[0_30px_120px_rgba(0,0,0,0.6)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-24 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500 via-fuchsia-500 to-violet-700" />
          <div className="absolute inset-0 bg-grid opacity-30" />
          <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-white/20 blur-3xl" />
          <div className="relative flex h-full items-center justify-between px-6">
            <div>
              <span className="chip border-white/30 text-white">
                <IconTrophy className="h-3 w-3" />
                Organize
              </span>
              <h2 className="display-font mt-1 text-lg font-extrabold tracking-[0.12em] text-white">
                NEW TOURNAMENT
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid h-9 w-9 place-items-center rounded-xl border border-white/30 bg-black/30 text-white backdrop-blur transition hover:bg-black/50"
              aria-label="Close"
            >
              <IconClose className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-6 p-6">
          {/* Title */}
          <label className="block">
            <FieldHeader icon={<IconTrophy className="h-3 w-3" />} label="Title" />
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={change}
              maxLength={120}
              placeholder="e.g. MocroVerse Valorant Cup"
              className="w-full rounded-xl border border-white/10 bg-ink-950/60 px-3 py-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/10"
            />
          </label>

          {/* Game — visual card grid */}
          <div>
            <FieldHeader icon={<IconCrosshair className="h-3 w-3" />} label="Game" />
            <GameGrid
              value={form.game}
              onChange={(g) => setField("game", g)}
            />
          </div>

          {/* Format — pill buttons */}
          <div>
            <FieldHeader icon={<IconShield className="h-3 w-3" />} label="Format" />
            <div className="flex flex-wrap gap-2">
              {FORMAT_OPTIONS.map((f) => (
                <Pill
                  key={f}
                  active={form.format === f}
                  onClick={() => setField("format", f)}
                >
                  {f}
                </Pill>
              ))}
            </div>
          </div>

          {/* Mode + Prize */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <FieldHeader
                icon={<IconShield className="h-3 w-3" />}
                label="Mode"
                hint="Optional"
              />
              <input
                type="text"
                name="mode"
                value={form.mode}
                onChange={change}
                placeholder="Ranked 5v5, Duos…"
                className="w-full rounded-xl border border-white/10 bg-ink-950/60 px-3 py-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/10"
              />
            </label>
            <label className="block">
              <FieldHeader
                icon={<IconTrophy className="h-3 w-3" />}
                label="Prize"
                hint="Optional"
              />
              <input
                type="text"
                name="prize"
                value={form.prize}
                onChange={change}
                placeholder="5000 DH, in-game skins…"
                className="w-full rounded-xl border border-white/10 bg-ink-950/60 px-3 py-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/10"
              />
            </label>
          </div>

          {/* Max players — preset pills + custom input */}
          <div>
            <FieldHeader
              icon={<IconUsers className="h-3 w-3" />}
              label="Max players"
              hint="2 – 256"
            />
            <div className="flex flex-wrap gap-2">
              {PLAYER_PRESETS.map((n) => (
                <Pill
                  key={n}
                  active={playerCount === n}
                  onClick={() => setField("max_participants", n)}
                >
                  {n}
                </Pill>
              ))}
            </div>
            <input
              type="number"
              name="max_participants"
              value={form.max_participants}
              onChange={change}
              min={2}
              max={256}
              placeholder="Or enter a custom number"
              className="mt-2 w-full rounded-xl border border-white/10 bg-ink-950/60 px-3 py-3 text-sm font-semibold outline-none transition placeholder:font-normal placeholder:text-zinc-500 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/10"
            />
          </div>

          {/* Starts at */}
          <div>
            <FieldHeader
              icon={<IconSparkle className="h-3 w-3" />}
              label="Starts at"
              hint="Optional"
            />
            <input
              type="datetime-local"
              name="starts_at"
              value={form.starts_at}
              onChange={change}
              className="w-full rounded-xl border border-white/10 bg-ink-950/60 px-3 py-3 text-sm outline-none transition focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/15"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <Pill active={false} onClick={() => presetDate(60)}>
                In 1h
              </Pill>
              <Pill active={false} onClick={() => presetDate(60 * 24)}>
                Tomorrow
              </Pill>
              <Pill active={false} onClick={() => setField("starts_at", "")}>
                Clear
              </Pill>
            </div>
          </div>

          {/* Description */}
          <label className="block">
            <FieldHeader
              icon={<IconShield className="h-3 w-3" />}
              label="Description"
              hint={`${form.description.length}/1000`}
            />
            <textarea
              name="description"
              value={form.description}
              onChange={change}
              rows={3}
              maxLength={1000}
              placeholder="Rules, check-in time, Discord link…"
              className="w-full resize-none rounded-xl border border-white/10 bg-ink-950/60 px-3 py-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/10"
            />
          </label>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          {/* Actions — Create is full-width at the bottom */}
          <div className="space-y-2 border-t border-white/5 pt-4">
            <button
              type="submit"
              disabled={busy}
              className="btn-primary w-full justify-center py-3 text-sm"
            >
              <IconPlus className="h-4 w-4" />
              {busy ? "Creating…" : "Create tournament"}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="btn-ghost w-full justify-center text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Tournament card                                                            */
/* -------------------------------------------------------------------------- */

function Slots({ filled, total }) {
  const pct = total > 0 ? Math.min(100, Math.round((filled / total) * 100)) : 0;
  const full = filled >= total;
  return (
    <div className="min-w-[170px]">
      <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-400">
        <span>Bracket</span>
        <span className="font-mono text-zinc-100">
          {filled}/{total}
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${
            full
              ? "from-rose-500 to-amber-400"
              : "from-amber-400 via-fuchsia-500 to-cyan-400"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function TournamentCard({ tournament, onJoin, onLeave, onStatus, onDelete, busy }) {
  const t = tournament;
  const organizer = t.organizer || {};
  const organizerName = organizer.name || `User ${t.user_id}`;
  const sm = statusMeta(t.status);
  const isFull = (t.participants_count || 0) >= (t.max_participants || 0);
  const closed = t.status !== "open";

  return (
    <article
      className={`panel relative overflow-hidden p-5 transition ${
        t.status === "cancelled" ? "opacity-70" : "hover:border-white/15"
      }`}
    >
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-amber-500/15 blur-3xl" />

      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-500 via-fuchsia-500 to-violet-600 text-white shadow-inner shadow-black/30">
            <IconTrophy className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-white">
              {t.title}
            </h3>
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-500">
              by {organizerName} &middot; {formatRelative(t.created_at)}
              {t.starts_at && (
                <> &middot; STARTS {formatSchedule(t.starts_at)}</>
              )}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${sm.chip}`}
        >
          <span className="relative flex h-2 w-2">
            {t.status === "ongoing" && (
              <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-70 ${sm.dot}`} />
            )}
            <span className={`relative inline-flex h-2 w-2 rounded-full ${sm.dot}`} />
          </span>
          {sm.label}
        </span>
      </div>

      <div className="relative mt-3 flex flex-wrap items-center gap-2">
        <span className="chip border-cyan-500/30 text-cyan-200">
          <IconCrosshair className="h-3 w-3" />
          {t.game}
        </span>
        {t.format && (
          <span className="chip border-violet-400/30 text-violet-200">
            <IconShield className="h-3 w-3" />
            {t.format}
          </span>
        )}
        {t.mode && <span className="chip">{t.mode}</span>}
        {t.prize && (
          <span className="chip border-amber-400/30 text-amber-300">
            <IconTrophy className="h-3 w-3" />
            {t.prize}
          </span>
        )}
      </div>

      {t.description && (
        <p className="relative mt-3 max-w-prose text-sm leading-relaxed text-zinc-200">
          {t.description}
        </p>
      )}

      <div className="relative mt-4 flex flex-wrap items-end justify-between gap-3">
        <Slots filled={t.participants_count} total={t.max_participants} />

        <div className="flex flex-wrap items-center gap-2">
          {t.is_mine ? (
            <>
              {t.status === "open" && (
                <button
                  type="button"
                  onClick={() => onStatus(t, "ongoing")}
                  disabled={busy}
                  className="btn-primary text-xs disabled:opacity-50"
                >
                  Start
                </button>
              )}
              {t.status === "ongoing" && (
                <button
                  type="button"
                  onClick={() => onStatus(t, "completed")}
                  disabled={busy}
                  className="btn-primary text-xs disabled:opacity-50"
                >
                  Finish
                </button>
              )}
              {t.status !== "cancelled" && t.status !== "completed" && (
                <button
                  type="button"
                  onClick={() => onStatus(t, "cancelled")}
                  disabled={busy}
                  className="btn-ghost text-xs"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                onClick={() => onDelete(t)}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
              >
                <IconTrash className="h-3.5 w-3.5" />
                Delete
              </button>
            </>
          ) : t.joined_by_me ? (
            <button
              type="button"
              onClick={() => onLeave(t)}
              disabled={busy || closed}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
            >
              {closed ? "Registered" : "Leave"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onJoin(t)}
              disabled={busy || closed || isFull}
              className="btn-primary text-xs disabled:opacity-50"
            >
              <IconTrophy className="h-3.5 w-3.5" />
              {isFull ? "Full" : closed ? "Closed" : "Register"}
            </button>
          )}
          {!t.is_mine && (
            <button
              type="button"
              onClick={() =>
                report({
                  userId: t.user_id,
                  label: organizerName,
                  context: `Tournament: ${t.title}`,
                })
              }
              className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-300"
              title="Report organizer"
            >
              <IconFlag className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {t.participants?.length > 0 && (
        <div className="relative mt-4 flex flex-wrap items-center gap-2 border-t border-white/5 pt-3">
          <span className="section-heading">Roster</span>
          {t.participants.slice(0, 8).map((p) => (
            <span
              key={p.id}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] font-medium text-zinc-200"
            >
              <span className="grid h-5 w-5 place-items-center rounded-full bg-gradient-to-br from-amber-500 to-fuchsia-500 text-[9px] font-bold text-white">
                {initials(p.user?.name)}
              </span>
              {p.user?.name || `User ${p.user?.id || ""}`}
            </span>
          ))}
          {t.participants.length > 8 && (
            <span className="text-[11px] text-zinc-500">
              +{t.participants.length - 8} more
            </span>
          )}
        </div>
      )}
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                       */
/* -------------------------------------------------------------------------- */

const TABS = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "ongoing", label: "Live" },
  { id: "completed", label: "Done" },
  { id: "mine", label: "Mine" },
];

export default function Tournaments() {
  const me = getUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [tab, setTab] = useState("all");
  const [game, setGame] = useState("All");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (tab === "mine") params.mine = "1";
      else if (tab !== "all") params.status = tab;
      if (game !== "All") params.game = game;
      const res = await api.get("/api/tournaments", { params });
      setTournaments(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err?.response?.data?.message || "Could not load tournaments.");
    } finally {
      setLoading(false);
    }
  }, [tab, game]);

  useEffect(() => {
    load();
  }, [load]);

  // Quick-create deep link: /tournaments?create=true opens the create modal.
  useEffect(() => {
    if (searchParams.get("create") === "true") {
      setCreateOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const updateOne = (updated) => {
    if (!updated) return;
    setTournaments((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );
  };

  const callAction = async (t, path, body) => {
    setActionError("");
    setBusyId(t.id);
    try {
      const res = await api.post(`/api/tournaments/${t.id}/${path}`, body);
      updateOne(res.data?.tournament);
    } catch (err) {
      setActionError(err?.response?.data?.message || "Action failed.");
    } finally {
      setBusyId(null);
    }
  };

  const onJoin = (t) => callAction(t, "join");
  const onLeave = (t) => callAction(t, "leave");
  const onStatus = (t, status) => callAction(t, "status", { status });

  const onDelete = (t) => setConfirmTarget(t);

  const confirmDelete = async () => {
    const t = confirmTarget;
    if (!t) return;
    setDeleting(true);
    try {
      await api.delete(`/api/tournaments/${t.id}`);
      setTournaments((prev) => prev.filter((x) => x.id !== t.id));
      setConfirmTarget(null);
      toast.success("Tournament deleted.");
    } catch (err) {
      setActionError(err?.response?.data?.message || "Could not delete.");
    } finally {
      setDeleting(false);
    }
  };

  const onCreated = (t) => {
    if (!t) return;
    setTournaments((prev) => [t, ...prev]);
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return tournaments;
    const q = search.trim().toLowerCase();
    return tournaments.filter((t) =>
      [t.title, t.game, t.format, t.mode, t.prize, t.description, t.organizer?.name]
        .filter(Boolean)
        .some((s) => String(s).toLowerCase().includes(q))
    );
  }, [tournaments, search]);

  const stats = useMemo(() => {
    const total = tournaments.length;
    const open = tournaments.filter((t) => t.status === "open").length;
    const live = tournaments.filter((t) => t.status === "ongoing").length;
    return { total, open, live };
  }, [tournaments]);

  return (
    <div className="w-full space-y-5">
      {/* Hero */}
      <section className="panel-strong relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="chip border-amber-400/30 text-amber-200">
              <IconTrophy className="h-3 w-3" />
              Tournaments
            </span>
            <h1 className="display-font mt-3 text-3xl font-extrabold leading-tight tracking-wide md:text-4xl">
              Compete for <span className="text-gradient">glory</span>
            </h1>
            <p className="mt-1 max-w-md text-sm text-zinc-400">
              {stats.open} open for registration &middot; {stats.live} live right
              now.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <PrimaryCTA onClick={() => setCreateOpen(true)}>
                Create tournament
              </PrimaryCTA>
              <button type="button" onClick={load} className="btn-ghost text-xs">
                <IconRefresh
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Controls */}
      <section className="panel flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.03] p-1">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] transition ${
                  active ? "text-white" : "text-zinc-500 hover:text-zinc-200"
                }`}
              >
                {active && (
                  <span className="absolute inset-0 -z-0 rounded-xl bg-gradient-to-r from-amber-500/30 to-fuchsia-500/20 ring-1 ring-inset ring-amber-400/30" />
                )}
                <span className="relative">{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-1 flex-col gap-2 md:flex-row md:items-center md:justify-end">
          <div className="relative md:w-64">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, game, prize…"
              className="w-full rounded-xl border border-white/10 bg-ink-900/60 py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/10"
            />
          </div>
          <select
            value={game}
            onChange={(e) => setGame(e.target.value)}
            className="rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm outline-none transition focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/10"
          >
            <option value="All">All games</option>
            {GAME_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
      </section>

      {actionError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {actionError}
        </div>
      )}

      {/* List */}
      <section className="space-y-3">
        {loading && (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="panel flex items-center gap-3 p-5">
                <div className="h-12 w-12 animate-pulse rounded-xl bg-white/10" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-2/5 animate-pulse rounded bg-white/10" />
                  <div className="h-2 w-1/4 animate-pulse rounded bg-white/5" />
                  <div className="h-2 w-1/2 animate-pulse rounded bg-white/5" />
                </div>
              </div>
            ))}
          </div>
        )}

        {error && !loading && (
          <div className="panel p-5">
            <p className="text-sm text-red-300">{error}</p>
            <button type="button" onClick={load} className="btn-ghost mt-3 text-xs">
              Try again
            </button>
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="panel p-8 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.03]">
              <IconTrophy className="h-5 w-5 text-zinc-400" />
            </div>
            <p className="display-font text-base font-bold tracking-wide">
              No tournaments {tab === "mine" ? "by you" : "here"}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {tab === "mine"
                ? "Host your first bracket and rally the community."
                : "Be the first to organize one."}
            </p>
            <div className="mt-4 inline-block">
              <PrimaryCTA onClick={() => setCreateOpen(true)}>
                Create tournament
              </PrimaryCTA>
            </div>
          </div>
        )}

        {!loading &&
          !error &&
          filtered.map((t) => (
            <TournamentCard
              key={t.id}
              tournament={t}
              busy={busyId === t.id}
              onJoin={onJoin}
              onLeave={onLeave}
              onStatus={onStatus}
              onDelete={onDelete}
            />
          ))}
      </section>

      <CreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={onCreated}
      />

      <ConfirmModal
        isOpen={!!confirmTarget}
        onClose={() => !deleting && setConfirmTarget(null)}
        onConfirm={confirmDelete}
        busy={deleting}
        title="Delete tournament"
        message={
          confirmTarget
            ? `Delete "${confirmTarget.title}"? All registrations will be removed. This cannot be undone.`
            : "Delete this tournament?"
        }
        confirmLabel="Delete tournament"
      />

      {/* Floating mobile CTA */}
      <div className="fixed bottom-5 right-5 z-40 md:hidden">
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="group relative grid h-14 w-14 place-items-center rounded-full text-white"
          aria-label="Create tournament"
        >
          <span className="absolute inset-0 rounded-full bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500" />
          <span className="absolute -inset-1 rounded-full bg-gradient-to-br from-violet-500 via-fuchsia-400 to-cyan-400 opacity-50 blur-md" />
          <IconPlus className="relative h-6 w-6" />
        </button>
      </div>

      {!me && (
        <p className="text-center text-xs text-zinc-500">
          Sign in to create or join tournaments.
        </p>
      )}
    </div>
  );
}
