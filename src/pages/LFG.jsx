import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "react-router-dom";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import api from "../services/api";

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  show: { opacity: 1, x: 0, transition: { duration: 0.4 } },
};
import { getUser } from "../utils/auth";
import { report } from "../utils/report";
import ConfirmModal from "../components/ConfirmModal";
import GameSelector from "../components/GameSelector";
import {
  IconCheck,
  IconChevron,
  IconClose,
  IconCopy,
  IconCrosshair,
  IconDice,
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

/* -------------------------------------------------------------------------- */
/*  Game themes — brand-inspired gradients + initials                          */
/* -------------------------------------------------------------------------- */

const GAME_META = {
  Valorant: {
    label: "Valorant",
    short: "VAL",
    gradient: "from-rose-500 via-red-600 to-zinc-900",
    ring: "ring-rose-500/40",
  },
  "League of Legends": {
    label: "League of Legends",
    short: "LoL",
    gradient: "from-amber-400 via-yellow-600 to-blue-900",
    ring: "ring-amber-400/40",
  },
  "EA FC": {
    label: "EA FC",
    short: "FC",
    gradient: "from-emerald-400 via-emerald-600 to-sky-700",
    ring: "ring-emerald-400/40",
  },
  Fortnite: {
    label: "Fortnite",
    short: "FN",
    gradient: "from-sky-400 via-violet-500 to-fuchsia-600",
    ring: "ring-violet-400/40",
  },
  "Rocket League": {
    label: "Rocket League",
    short: "RL",
    gradient: "from-orange-500 via-amber-500 to-sky-500",
    ring: "ring-orange-400/40",
  },
  "Call of Duty": {
    label: "Call of Duty",
    short: "CoD",
    gradient: "from-amber-500 via-orange-600 to-zinc-900",
    ring: "ring-amber-500/40",
  },
  CS2: {
    label: "CS2",
    short: "CS",
    gradient: "from-amber-300 via-orange-500 to-sky-700",
    ring: "ring-orange-400/40",
  },
  "Apex Legends": {
    label: "Apex Legends",
    short: "APX",
    gradient: "from-rose-600 via-red-700 to-zinc-900",
    ring: "ring-red-500/40",
  },
  Other: {
    label: "Other",
    short: "GG",
    gradient: "from-zinc-600 via-zinc-700 to-zinc-900",
    ring: "ring-zinc-500/30",
  },
};

const GAME_OPTIONS = Object.keys(GAME_META);

function getGameMeta(name) {
  return (
    GAME_META[name] || {
      label: name || "Other",
      short: (name || "GG").slice(0, 3).toUpperCase(),
      gradient: "from-violet-600 to-cyan-500",
      ring: "ring-cyan-500/30",
    }
  );
}

function GameBadge({ game, size = "md", ringed = false }) {
  const meta = getGameMeta(game);
  const sizeCls =
    size === "sm"
      ? "h-6 w-6 text-[9px]"
      : size === "lg"
      ? "h-10 w-10 text-xs"
      : "h-8 w-8 text-[10px]";
  return (
    <span
      className={`grid ${sizeCls} place-items-center rounded-lg bg-gradient-to-br ${meta.gradient} font-extrabold tracking-wider text-white shadow-inner shadow-black/40 ring-1 ring-inset ring-white/10 ${
        ringed ? `ring-2 ${meta.ring}` : ""
      }`}
    >
      {meta.short}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Custom dropdown                                                            */
/* -------------------------------------------------------------------------- */

function GameSelect({ value, onChange, options, allowAll = false, label = "Game" }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    if (open) {
      document.addEventListener("mousedown", onDoc);
      document.addEventListener("keydown", onKey);
    }
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const items = allowAll ? ["All", ...options] : options;
  const isAll = value === "All";
  const meta = isAll ? null : getGameMeta(value);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-ink-950/60 px-3 py-2.5 text-left text-sm transition hover:border-white/20 focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/10"
      >
        {isAll ? (
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-[10px] font-bold text-zinc-300">
            ALL
          </span>
        ) : (
          <GameBadge game={value} />
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">
            {isAll ? "All games" : meta.label}
          </span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
            {label}
          </span>
        </span>
        <IconChevron
          className={`h-4 w-4 shrink-0 text-zinc-400 transition ${
            open ? "rotate-90" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-2 max-h-72 overflow-y-auto rounded-xl border border-white/10 bg-ink-900/95 p-1 shadow-2xl backdrop-blur-xl"
        >
          {items.map((opt) => {
            const isActive = opt === value;
            const isAllOpt = opt === "All";
            const m = isAllOpt ? null : getGameMeta(opt);
            return (
              <li key={opt}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm transition ${
                    isActive
                      ? "bg-gradient-to-r from-violet-600/30 via-fuchsia-500/15 to-transparent text-white ring-1 ring-inset ring-cyan-500/30"
                      : "text-zinc-200 hover:bg-white/[0.06]"
                  }`}
                >
                  {isAllOpt ? (
                    <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-[10px] font-bold text-zinc-300">
                      ALL
                    </span>
                  ) : (
                    <GameBadge game={opt} ringed={isActive} />
                  )}
                  <span className="flex-1 truncate font-medium">
                    {isAllOpt ? "All games" : m.label}
                  </span>
                  {isActive && (
                    <IconCheck className="h-4 w-4 text-cyan-300" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                    */
/* -------------------------------------------------------------------------- */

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

function generatePartyCode(len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function copyText(text) {
  if (!text) return Promise.resolve(false);
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => false
    );
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return Promise.resolve(ok);
  } catch {
    return Promise.resolve(false);
  }
}

/* -------------------------------------------------------------------------- */
/*  Reusable UI                                                                */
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

function PartyCodeBlock({ code }) {
  const [copied, setCopied] = useState(false);
  if (!code) return null;

  const onCopy = async () => {
    const ok = await copyText(code);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      className="group flex w-full items-center gap-3 rounded-xl border border-cyan-500/30 bg-gradient-to-r from-violet-600/10 via-fuchsia-500/5 to-cyan-500/10 px-3 py-2.5 text-left transition hover:border-cyan-400/50 hover:bg-cyan-500/10"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-inner shadow-black/30">
        <IconSparkle className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-300">
          Party code &middot; tap to copy
        </p>
        <p className="truncate font-mono text-base font-extrabold tracking-[0.28em] text-white">
          {code}
        </p>
      </div>
      <span
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
          copied
            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
            : "border-white/10 bg-white/[0.04] text-zinc-200 group-hover:border-cyan-400/50 group-hover:text-cyan-100"
        }`}
      >
        {copied ? (
          <>
            <IconCheck className="h-3.5 w-3.5" />
            Copied
          </>
        ) : (
          <>
            <IconCopy className="h-3.5 w-3.5" />
            Copy
          </>
        )}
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

/* -------------------------------------------------------------------------- */
/*  Create modal                                                               */
/* -------------------------------------------------------------------------- */

function CreateModal({ open, onClose, onCreated }) {
  const initial = useRef({
    game: "Valorant",
    rank: "",
    party_code: "",
    description: "",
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

  const changePartyCode = (e) => {
    const next = e.target.value.replace(/\s+/g, "").slice(0, 32);
    setForm((prev) => ({ ...prev, party_code: next }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const payload = {
        game: form.game,
        rank: form.rank || null,
        party_code: form.party_code || null,
        description: form.description || null,
      };
      const res = await api.post("/api/lfg", payload);
      onCreated?.(res.data?.post);
      onClose();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.errors?.game?.[0] ||
          err?.response?.data?.errors?.party_code?.[0] ||
          "Could not create LFG."
      );
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-white/10 bg-ink-900 shadow-[0_30px_120px_rgba(0,0,0,0.6)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-24 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-700 via-fuchsia-500 to-cyan-500" />
          <div className="absolute inset-0 bg-grid opacity-30" />
          <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-black/30 blur-3xl" />
          <div className="relative flex h-full items-center justify-between px-6">
            <div>
              <span className="chip border-white/30 text-white">
                <IconSparkle className="h-3 w-3" />
                Squad up
              </span>
              <h2 className="display-font mt-1 text-lg font-extrabold tracking-[0.14em] text-white">
                POST AN LFG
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

        <form onSubmit={submit} className="space-y-5 p-6">
          <div className="block">
            <FieldHeader
              icon={<IconCrosshair className="h-3 w-3" />}
              label="Game"
            />
            <GameSelector
              value={form.game}
              onChange={(g) => setForm((prev) => ({ ...prev, game: g }))}
            />
          </div>
          <label className="block">
            <FieldHeader
              icon={<IconTrophy className="h-3 w-3" />}
              label="Rank"
              hint="Optional"
            />
            <input
              type="text"
              name="rank"
              value={form.rank}
              onChange={change}
              placeholder="Diamond, Immortal, etc."
              className="w-full rounded-xl border border-white/10 bg-ink-950/60 px-3 py-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/10"
            />
          </label>

          <div>
            <FieldHeader
              icon={<IconSparkle className="h-3 w-3" />}
              label="Party code"
              hint="Paste from Valorant / Riot / etc."
            />
            <div className="flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-gradient-to-r from-violet-600/10 via-fuchsia-500/5 to-cyan-500/10 px-3 py-2 transition focus-within:border-cyan-400/60 focus-within:ring-2 focus-within:ring-cyan-500/10">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-violet-600 to-cyan-500 text-white">
                <IconSparkle className="h-3.5 w-3.5" />
              </span>
              <input
                type="text"
                name="party_code"
                value={form.party_code}
                onChange={changePartyCode}
                placeholder="Paste lobby code here"
                spellCheck={false}
                className="flex-1 bg-transparent py-2 font-mono text-base font-bold tracking-[0.22em] text-white outline-none placeholder:font-sans placeholder:text-xs placeholder:font-medium placeholder:tracking-normal placeholder:text-zinc-400"
              />
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({ ...prev, party_code: generatePartyCode(6) }))
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-100 transition hover:border-cyan-400/50 hover:text-cyan-200"
                title="Generate code"
              >
                <IconDice className="h-3.5 w-3.5" />
                Generate
              </button>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500">
              Other players will copy this and paste it in-game to join your
              party.
            </p>
          </div>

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
              placeholder="Mic required, friendly, looking for duo…"
              className="w-full resize-none rounded-xl border border-white/10 bg-ink-950/60 px-3 py-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/10"
            />
          </label>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-white/5 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost text-xs"
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="btn-neon group relative inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-white transition disabled:opacity-50"
            >
              <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500" />
              <span className="absolute -inset-px rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400 opacity-50 blur-md transition group-hover:opacity-80" />
              <span className="relative inline-flex items-center gap-2">
                <IconPlus className="h-3.5 w-3.5" />
                {busy ? "Posting…" : "Post LFG"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Post card                                                                  */
/* -------------------------------------------------------------------------- */

function PostCard({ post, onDelete, busy, currentUserId }) {
  const author = post.user || {};
  const authorName = author.name || `User ${post.user_id}`;
  const isMine =
    currentUserId && Number(post.user_id) === Number(currentUserId);
  const meta = getGameMeta(post.game);

  return (
    <article className="panel relative overflow-hidden p-5 transition hover:border-white/15">
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-violet-600/15 blur-3xl" />

      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 text-xs font-bold text-white shadow-inner shadow-black/30">
            {initials(authorName)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{authorName}</p>
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-500">
              {formatRelative(post.created_at)}
              {author.role && <> &middot; {author.role.toUpperCase()}</>}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-3 text-[11px] font-medium text-zinc-100">
            <GameBadge game={post.game} size="sm" />
            {meta.label}
          </span>
          {post.rank && (
            <span className="chip border-amber-400/30 text-amber-300">
              <IconTrophy className="h-3 w-3" />
              {post.rank}
            </span>
          )}
        </div>
      </div>

      {post.description && (
        <p className="relative mt-3 max-w-prose text-sm leading-relaxed text-zinc-200">
          {post.description}
        </p>
      )}

      {post.party_code && (
        <div className="relative mt-3">
          <PartyCodeBlock code={post.party_code} />
        </div>
      )}

      <div className="relative mt-4 flex items-center justify-end border-t border-white/5 pt-3">
        {isMine ? (
          <button
            type="button"
            onClick={() => onDelete(post)}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
          >
            <IconTrash className="h-3.5 w-3.5" />
            Delete
          </button>
        ) : (
          <button
            type="button"
            onClick={() =>
              report({
                userId: post.user_id,
                label: authorName,
                context: "LFG lobby",
              })
            }
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-rose-500/40 hover:text-rose-300"
          >
            <IconFlag className="h-3.5 w-3.5" />
            Report
          </button>
        )}
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function LFG() {
  const me = getUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [gameFilter, setGameFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [confirmTarget, setConfirmTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (gameFilter !== "All") params.game = gameFilter;
      const res = await api.get("/api/lfg", { params });
      setPosts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err?.response?.data?.message || "Could not load LFG board.");
    } finally {
      setLoading(false);
    }
  }, [gameFilter]);

  useEffect(() => {
    load();
  }, [load]);

  // Quick-create deep link: /lfg?create=true opens the create modal.
  useEffect(() => {
    if (searchParams.get("create") === "true") {
      setCreateOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const onCreated = (post) => {
    if (!post) return;
    setPosts((prev) => [post, ...prev]);
  };

  const onDelete = (post) => setConfirmTarget(post);

  const confirmDelete = async () => {
    const post = confirmTarget;
    if (!post) return;
    setBusyId(post.id);
    setActionError("");
    try {
      await api.delete(`/api/lfg/${post.id}`);
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      setConfirmTarget(null);
    } catch (err) {
      setActionError(err?.response?.data?.message || "Could not delete.");
    } finally {
      setBusyId(null);
    }
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return posts;
    const q = search.trim().toLowerCase();
    return posts.filter((p) =>
      [p.game, p.rank, p.description, p.party_code, p.user?.name]
        .filter(Boolean)
        .some((s) => String(s).toLowerCase().includes(q))
    );
  }, [posts, search]);

  return (
    <div className="w-full space-y-5">
      <section className="panel-strong corner-brackets scan-lines relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="chip border-cyan-500/30 text-cyan-200">
              <IconSparkle className="h-3 w-3" />
              Looking for Group
            </span>
            <h1 className="display-font mt-3 text-3xl font-extrabold leading-tight tracking-wide md:text-4xl">
              Find your <span className="text-gradient">squad</span>
            </h1>
            <p className="mt-1 max-w-md text-sm text-zinc-400">
              {posts.length} active {posts.length === 1 ? "lobby" : "lobbies"} on
              the board. Drop your party code, players paste it in-game.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <PrimaryCTA onClick={() => setCreateOpen(true)}>
                Post LFG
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

      <section className="panel flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="md:w-72">
          <GameSelect
            value={gameFilter}
            onChange={setGameFilter}
            options={GAME_OPTIONS}
            allowAll
            label="Filter by game"
          />
        </div>

        <div className="relative md:w-72">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search description, rank, code…"
            className="w-full rounded-xl border border-white/10 bg-ink-900/60 py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/10"
          />
        </div>
      </section>

      {actionError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {actionError}
        </div>
      )}

      <section className="space-y-3">
        {loading && (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="panel flex items-center gap-3 p-5">
                <div className="h-11 w-11 animate-pulse rounded-xl bg-white/10" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-2/5 animate-pulse rounded bg-white/10" />
                  <div className="h-2 w-1/5 animate-pulse rounded bg-white/5" />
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
            <div className="mb-4 flex justify-center">
              <span className="hud-chip">LFG // Standby</span>
            </div>
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.03]">
              <IconUsers className="h-5 w-5 text-zinc-400" />
            </div>
            <p className="display-font text-base font-bold tracking-wide">
              No LFG posts yet
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Be the first to drop a party code.
            </p>
            <div className="mt-4 inline-block">
              <PrimaryCTA onClick={() => setCreateOpen(true)}>
                Post LFG
              </PrimaryCTA>
            </div>
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="space-y-3"
          >
            {filtered.map((post) => (
              <motion.div
                key={post.id}
                variants={itemVariants}
                whileHover={{ scale: 1.01 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
              >
                <PostCard
                  post={post}
                  currentUserId={me?.id}
                  busy={busyId === post.id}
                  onDelete={onDelete}
                />
              </motion.div>
            ))}
          </motion.div>
        )}
      </section>

      <CreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={onCreated}
      />

      <ConfirmModal
        isOpen={!!confirmTarget}
        onClose={() => setConfirmTarget(null)}
        onConfirm={confirmDelete}
        busy={busyId !== null && confirmTarget && busyId === confirmTarget.id}
        title="Delete LFG post"
        message={
          confirmTarget
            ? `Are you sure you want to delete this ${confirmTarget.game} lobby? This action cannot be undone.`
            : "Are you sure?"
        }
        confirmLabel="Delete lobby"
      />

      <div className="fixed bottom-5 right-5 z-40 md:hidden">
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="group relative grid h-14 w-14 place-items-center rounded-full text-white"
          aria-label="Post LFG"
        >
          <span className="absolute inset-0 rounded-full bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500" />
          <span className="absolute -inset-1 rounded-full bg-gradient-to-br from-violet-500 via-fuchsia-400 to-cyan-400 opacity-50 blur-md" />
          <IconPlus className="relative h-6 w-6" />
        </button>
      </div>

      {!me && (
        <p className="text-center text-xs text-zinc-500">
          Sign in to post a lobby.
        </p>
      )}
    </div>
  );
}
