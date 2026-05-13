import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import api, { API_URL } from "../services/api";
import { getUser } from "../utils/auth";
import { avatarFromProfile } from "../utils/media";
import { toast } from "../utils/toast";
import ConfirmModal from "../components/ConfirmModal";
import Avatar from "../components/Avatar";
import {
  IconBookmark,
  IconCheck,
  IconClose,
  IconComment,
  IconCrosshair,
  IconExpand,
  IconFlag,
  IconHeart,
  IconKebab,
  IconLink,
  IconPause,
  IconPlay,
  IconPlus,
  IconRefresh,
  IconReel,
  IconScroll,
  IconShare,
  IconSparkle,
  IconTrash,
  IconUpload,
  IconVideo,
  IconVolumeOff,
  IconVolumeOn,
} from "../components/Icon";

const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB

function absUrl(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const base = (API_URL || "").replace(/\/$/, "");
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}

function formatCount(n) {
  const v = Number(n || 0);
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
  return String(v);
}

function initials(label) {
  const s = String(label || "?").trim();
  if (!s) return "?";
  const parts = s.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function ActionButton({ onClick, active, count, children, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col items-center gap-1"
      aria-label={label}
    >
      <span
        className={`grid h-12 w-12 place-items-center rounded-full border transition ${
          active
            ? "border-rose-400/60 bg-rose-500/20 text-rose-300"
            : "border-white/15 bg-black/40 text-white backdrop-blur hover:border-white/30"
        }`}
      >
        {children}
      </span>
      <span className="text-[11px] font-semibold tabular-nums text-white drop-shadow">
        {formatCount(count)}
      </span>
    </button>
  );
}

function ReelCard({
  reel,
  isActive,
  muted,
  onToggleMute,
  onToggleLike,
  onToggleSave,
  onShare,
  onOpenComments,
  onOpenMenu,
  onEnded,
  currentUserId,
}) {
  const videoRef = useRef(null);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [captionOpen, setCaptionOpen] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive) {
      v.muted = muted;
      const p = v.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } else {
      v.pause();
      v.currentTime = 0;
    }
  }, [isActive, muted]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onPlay = () => setPaused(false);
    const onPauseEvt = () => setPaused(true);
    const onEndedEvt = () => onEnded?.(reel);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPauseEvt);
    v.addEventListener("ended", onEndedEvt);
    return () => {
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPauseEvt);
      v.removeEventListener("ended", onEndedEvt);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reel.id]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  const onTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setProgress((v.currentTime / v.duration) * 100);
  };

  const author = reel.user || {};
  const authorName = author.name || `User ${reel.user_id}`;
  const isMine = currentUserId && Number(reel.user_id) === Number(currentUserId);

  return (
    <article className="relative h-full w-full snap-start snap-always">
      <div className="relative mx-auto flex h-full w-full max-w-[480px] items-center justify-center bg-black">
        {/* Video */}
        <video
          ref={videoRef}
          src={absUrl(reel.video_url)}
          poster={reel.thumbnail_url ? absUrl(reel.thumbnail_url) : undefined}
          // No native `loop` — we want the `ended` event so auto-scroll can hook in.
          playsInline
          muted={muted}
          preload="metadata"
          onClick={togglePlay}
          onTimeUpdate={onTimeUpdate}
          onLoadedData={() => setReady(true)}
          data-reel-video
          data-reel-id={reel.id}
          className="h-full w-full cursor-pointer object-cover"
        />

        {paused && (
          <button
            type="button"
            onClick={togglePlay}
            className="pointer-events-none absolute inset-0 grid place-items-center"
          >
            <span className="grid h-20 w-20 place-items-center rounded-full bg-black/45 backdrop-blur-sm">
              <IconPlay className="h-10 w-10 text-white" />
            </span>
          </button>
        )}

        {!ready && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-gradient-to-b from-zinc-900 via-black to-zinc-900">
            <div className="grid h-14 w-14 place-items-center rounded-full border border-white/10 bg-white/[0.04]">
              <IconVideo className="h-6 w-6 animate-pulse text-zinc-500" />
            </div>
          </div>
        )}

        {/* Top gradient + mute + kebab */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/60 to-transparent" />
        <div className="absolute right-3 top-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur transition hover:border-white/30"
            aria-label={muted ? "Unmute" : "Mute"}
          >
            {muted ? (
              <IconVolumeOff className="h-4 w-4" />
            ) : (
              <IconVolumeOn className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={togglePlay}
            className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur transition hover:border-white/30"
            aria-label={paused ? "Play" : "Pause"}
          >
            {paused ? <IconPlay className="h-4 w-4" /> : <IconPause className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={(e) => onOpenMenu(reel, videoRef.current, e.currentTarget)}
            className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur transition hover:border-white/30"
            aria-label="More"
          >
            <IconKebab className="h-4 w-4" />
          </button>
        </div>

        {/* Right action rail */}
        <div className="absolute bottom-24 right-3 flex flex-col items-center gap-4">
          <ActionButton
            onClick={() => onToggleLike(reel)}
            active={!!reel.liked_by_me}
            count={reel.likes_count}
            label="Like"
          >
            <IconHeart
              className={`h-5 w-5 ${reel.liked_by_me ? "fill-current text-rose-400" : ""}`}
            />
          </ActionButton>
          <ActionButton
            onClick={() => onOpenComments(reel)}
            count={reel.comments_count}
            label="Comments"
          >
            <IconComment className="h-5 w-5" />
          </ActionButton>
          <ActionButton
            onClick={() => onToggleSave(reel)}
            active={!!reel.saved_by_me}
            count={reel.saves_count}
            label="Save"
          >
            <IconBookmark
              className={`h-5 w-5 ${reel.saved_by_me ? "fill-current text-amber-300" : ""}`}
            />
          </ActionButton>
          <ActionButton
            onClick={() => onShare(reel)}
            count={reel.views_count}
            label="Share"
          >
            <IconShare className="h-5 w-5" />
          </ActionButton>
        </div>

        {/* Bottom info overlay */}
        <div className="absolute inset-x-0 bottom-0 px-4 pb-6 pt-16 bg-gradient-to-t from-black/85 via-black/40 to-transparent">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-cyan-500 text-xs font-bold text-white ring-2 ring-white/20">
              {initials(authorName)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white drop-shadow">
                @{authorName}
              </p>
              {author.role && (
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-cyan-300">
                  {author.role}
                </p>
              )}
            </div>
            {!isMine && (
              <button
                type="button"
                className="ml-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur transition hover:bg-white/20"
              >
                Follow
              </button>
            )}
          </div>
          {reel.caption && (
            <div className="mt-3 max-w-[88%]">
              <p
                className={`text-sm text-white/90 drop-shadow ${
                  captionOpen ? "" : "line-clamp-2"
                }`}
              >
                {reel.caption}
              </p>
              {reel.caption.length > 80 && (
                <button
                  type="button"
                  onClick={() => setCaptionOpen((v) => !v)}
                  className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-300"
                >
                  {captionOpen ? "Show less" : "More"}
                </button>
              )}
            </div>
          )}

          {/* Progress bar */}
          <div className="mt-4 h-0.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-white/80 transition-[width] duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

function formatRelative(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)}d`;
  return d.toLocaleDateString([], { day: "2-digit", month: "short" });
}

/* -------------------------------------------------------------------------- */
/*  Comments drawer                                                            */
/* -------------------------------------------------------------------------- */

function CommentsDrawer({ open, reel, onClose, onCommentsCountChange }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [phase, setPhase] = useState("closed"); // closed | opening | open | closing
  const listEndRef = useRef(null);

  // Animate open/close via phase ticks
  useEffect(() => {
    if (open) {
      const t1 = setTimeout(() => setPhase("opening"), 0);
      const t2 = setTimeout(() => setPhase("open"), 20);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
    const t1 = setTimeout(() => setPhase("closing"), 0);
    const t2 = setTimeout(() => setPhase("closed"), 220);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Load comments when the drawer opens for a new reel
  useEffect(() => {
    if (!open || !reel) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    setComments([]);
    api
      .get(`/api/reels/${reel.id}/comments`)
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setComments(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err?.response?.data?.message || "Could not load comments."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, reel]);

  const submit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !reel || sending) return;
    setSending(true);
    try {
      const res = await api.post(`/api/reels/${reel.id}/comments`, {
        content: trimmed,
      });
      const created = res.data?.comment;
      const count = res.data?.comments_count;
      if (created) setComments((prev) => [created, ...prev]);
      if (typeof count === "number") onCommentsCountChange?.(reel.id, count);
      setText("");
      requestAnimationFrame(() =>
        listEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not post comment.");
    } finally {
      setSending(false);
    }
  };

  const removeComment = async (comment) => {
    if (!reel) return;
    try {
      const res = await api.delete(
        `/api/reels/${reel.id}/comments/${comment.id}`
      );
      setComments((prev) => prev.filter((c) => c.id !== comment.id));
      const count = res.data?.comments_count;
      if (typeof count === "number") onCommentsCountChange?.(reel.id, count);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not delete comment.");
    }
  };

  if (phase === "closed") return null;
  const visible = phase === "open";

  return (
    <div
      className="fixed inset-0 z-50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Comments"
    >
      <div
        className={`absolute inset-0 transition-all duration-200 ${
          visible ? "bg-black/70 backdrop-blur-sm opacity-100" : "opacity-0"
        }`}
      />
      <div
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-white/10 bg-ink-900/95 shadow-[-30px_0_80px_rgba(0,0,0,0.6)] backdrop-blur-xl transition-transform duration-200 ease-out ${
          visible ? "translate-x-0" : "translate-x-full"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          <div>
            <h2 className="display-font text-base font-extrabold tracking-[0.14em]">
              Comments
            </h2>
            <p className="text-xs text-zinc-500">
              {comments.length}{" "}
              {comments.length === 1 ? "comment" : "comments"} on this reel
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:border-white/20 hover:text-white"
            aria-label="Close"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-2 py-3">
          {loading ? (
            <div className="space-y-3 p-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3"
                >
                  <div className="h-9 w-9 animate-pulse rounded-full bg-white/10" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-white/10" />
                    <div className="h-3 w-2/3 animate-pulse rounded bg-white/[0.06]" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="m-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          ) : comments.length === 0 ? (
            <div className="py-10 text-center">
              <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.03]">
                <IconComment className="h-5 w-5 text-zinc-400" />
              </div>
              <p className="text-sm text-zinc-200">No comments yet</p>
              <p className="mt-1 text-xs text-zinc-500">
                Be the first to drop one.
              </p>
            </div>
          ) : (
            <ul className="space-y-1 p-2">
              {comments.map((c) => {
                const userName = c.user?.name || `User ${c.user_id}`;
                const userAvatar = avatarFromProfile(c.user?.profile);
                return (
                  <li
                    key={c.id}
                    className="group flex items-start gap-3 rounded-xl p-2 transition hover:bg-white/[0.03]"
                  >
                    <Avatar src={userAvatar} name={userName} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="truncate text-sm font-semibold text-white">
                          {userName}
                        </span>
                        <span className="text-[10px] text-zinc-500">
                          {formatRelative(c.created_at)}
                        </span>
                      </div>
                      <p className="mt-0.5 break-words text-sm text-zinc-200">
                        {c.content}
                      </p>
                    </div>
                    {c.is_mine && (
                      <button
                        type="button"
                        onClick={() => removeComment(c)}
                        className="opacity-0 transition group-hover:opacity-100"
                        title="Delete"
                      >
                        <IconTrash className="h-3.5 w-3.5 text-rose-300 hover:text-rose-200" />
                      </button>
                    )}
                  </li>
                );
              })}
              <div ref={listEndRef} />
            </ul>
          )}
        </div>

        <form
          onSubmit={submit}
          className="border-t border-white/5 bg-ink-950/40 px-3 py-3"
        >
          <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-ink-900/60 px-3 py-2 transition focus-within:border-cyan-500/50 focus-within:ring-2 focus-within:ring-cyan-500/10">
            <textarea
              rows={1}
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 500))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit(e);
                }
              }}
              placeholder="Add a comment"
              className="flex-1 resize-none bg-transparent py-2 text-sm leading-relaxed outline-none placeholder:text-zinc-500"
            />
            <button
              type="submit"
              disabled={!text.trim() || sending}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-[0_0_18px_rgba(124,58,237,0.35)] transition disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Post comment"
            >
              {sending ? (
                <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
              ) : (
                <IconPlus className="h-4 w-4" />
              )}
            </button>
          </div>
          <p className="mt-1 px-1 text-right text-[10px] text-zinc-500">
            {text.length}/500
          </p>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Kebab menu                                                                 */
/* -------------------------------------------------------------------------- */

function ReelMenuItem({ icon, label, onClick, tone = "default", trailing }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition ${
        tone === "danger"
          ? "text-rose-300 hover:bg-rose-500/10"
          : "text-zinc-100 hover:bg-white/[0.05]"
      }`}
    >
      <span
        className={`grid h-8 w-8 place-items-center rounded-lg border ${
          tone === "danger"
            ? "border-rose-500/30 bg-rose-500/10 text-rose-200"
            : "border-white/10 bg-white/[0.04] text-zinc-300"
        }`}
      >
        {icon}
      </span>
      <span className="flex-1">{label}</span>
      {trailing}
    </button>
  );
}

function ReelMenu({
  open,
  reel,
  videoEl,
  onClose,
  onToggleSave,
  onCopyLink,
  onReport,
  onDelete,
  autoScroll,
  onToggleAutoScroll,
  currentUserId,
}) {
  if (!open || !reel) return null;
  const isMine = currentUserId && Number(reel.user_id) === Number(currentUserId);

  const goFullscreen = async () => {
    try {
      const el = videoEl;
      if (!el) return;
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitEnterFullscreen) el.webkitEnterFullscreen(); // iOS Safari
    } catch {
      toast.error("Fullscreen not available.");
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[55] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-sm overflow-hidden rounded-t-3xl border border-white/10 bg-ink-900 shadow-[0_30px_120px_rgba(0,0,0,0.6)] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
            Reel options
          </span>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:text-white"
            aria-label="Close"
          >
            <IconClose className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="py-1">
          <ReelMenuItem
            icon={
              <IconBookmark
                className={`h-4 w-4 ${reel.saved_by_me ? "fill-current text-amber-300" : ""}`}
              />
            }
            label={reel.saved_by_me ? "Unsave" : "Save"}
            onClick={() => {
              onToggleSave(reel);
              onClose();
            }}
          />
          <ReelMenuItem
            icon={<IconExpand className="h-4 w-4" />}
            label="Full screen"
            onClick={goFullscreen}
          />
          <ReelMenuItem
            icon={<IconScroll className="h-4 w-4" />}
            label="Auto scroll"
            onClick={onToggleAutoScroll}
            trailing={
              <span
                className={`h-5 w-9 rounded-full p-0.5 transition ${
                  autoScroll
                    ? "bg-gradient-to-r from-violet-500 to-cyan-400"
                    : "bg-white/[0.06]"
                }`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    autoScroll ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </span>
            }
          />
          <ReelMenuItem
            icon={<IconLink className="h-4 w-4" />}
            label="Copy link"
            onClick={() => {
              onCopyLink(reel);
              onClose();
            }}
          />
          {!isMine && (
            <ReelMenuItem
              icon={<IconFlag className="h-4 w-4" />}
              label="Report"
              tone="danger"
              onClick={() => {
                onReport(reel);
                onClose();
              }}
            />
          )}
          {isMine && (
            <ReelMenuItem
              icon={<IconTrash className="h-4 w-4" />}
              label="Delete reel"
              tone="danger"
              onClick={() => {
                onDelete(reel);
                onClose();
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Report modal                                                               */
/* -------------------------------------------------------------------------- */

const REPORT_REASONS = [
  "Inappropriate content",
  "Spam",
  "Harassment",
  "Hate speech",
  "False information",
  "Other",
];

function ReportModal({ open, reel, onClose }) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [extra, setExtra] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) {
      setReason(REPORT_REASONS[0]);
      setExtra("");
      setBusy(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, busy]);

  if (!open || !reel) return null;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const full = extra.trim()
        ? `[Reel #${reel.id}] ${reason} — ${extra.trim()}`
        : `[Reel #${reel.id}] ${reason}`;
      await api.post("/api/reports", {
        reported_user_id: reel.user_id,
        reason: full.slice(0, 500),
      });
      toast.success("Report submitted. Thanks for keeping the community safe.");
      onClose();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not submit report.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={() => !busy && onClose()}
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
              <h2 className="display-font mt-1 text-base font-extrabold tracking-[0.14em] text-white">
                REPORT THIS REEL
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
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
              {REPORT_REASONS.map((r) => {
                const active = reason === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReason(r)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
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
              value={extra}
              onChange={(e) => setExtra(e.target.value.slice(0, 400))}
              rows={3}
              placeholder="Add any context that helps the moderators…"
              className="w-full resize-none rounded-xl border border-white/10 bg-ink-950/60 px-3 py-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-rose-400/40 focus:ring-2 focus:ring-rose-400/10"
            />
            <p className="mt-1 text-right text-[11px] text-zinc-500">
              {extra.length}/400
            </p>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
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

function formatDuration(sec) {
  if (!sec || !Number.isFinite(sec)) return "—";
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

function UploadModal({ open, onClose, onUploaded }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [duration, setDuration] = useState(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setPreviewUrl("");
      setCaption("");
      setDuration(null);
      setProgress(0);
      setBusy(false);
      setError("");
      setDragOver(false);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, busy]);

  const pickFile = (f) => {
    setError("");
    if (!f) return;
    if (!f.type.startsWith("video/")) {
      setError("Please pick a video file (MP4, WebM, or MOV).");
      return;
    }
    if (f.size > MAX_VIDEO_BYTES) {
      setError("Video is too large (max 100 MB).");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    pickFile(e.dataTransfer?.files?.[0]);
  };

  const replaceFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl("");
    setDuration(null);
    setProgress(0);
    inputRef.current?.click();
  };

  const onUpload = async (e) => {
    e.preventDefault();
    if (!file || busy) return;
    setBusy(true);
    setError("");
    setProgress(0);
    try {
      const form = new FormData();
      form.append("video", file);
      if (caption.trim()) form.append("caption", caption.trim());
      if (duration) form.append("duration", String(Math.floor(duration)));
      const res = await api.post("/api/reels", form, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (ev) => {
          if (ev.total) setProgress(Math.round((ev.loaded / ev.total) * 100));
        },
      });
      onUploaded?.(res.data?.reel);
      onClose();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.errors?.video?.[0] ||
          "Upload failed. Please try a different file."
      );
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  const sizeMb = file ? file.size / (1024 * 1024) : 0;
  const sizeLabel = file ? `${sizeMb.toFixed(1)} MB` : "";
  const uploadedMb = file ? ((progress / 100) * sizeMb).toFixed(1) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={() => !busy && onClose()}
    >
      <div
        className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-ink-900 shadow-[0_30px_120px_rgba(0,0,0,0.6)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Banner */}
        <div className="relative h-24 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-700 via-fuchsia-500 to-cyan-500" />
          <div className="absolute inset-0 bg-grid opacity-30" />
          <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-black/30 blur-3xl" />
          <div className="relative flex h-full items-center justify-between px-6">
            <div>
              <span className="chip border-white/30 text-white">
                <IconReel className="h-3 w-3" />
                New reel
              </span>
              <h2 className="display-font mt-1 text-lg font-extrabold tracking-[0.14em] text-white">
                UPLOAD A CLIP
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="Close"
              className="grid h-9 w-9 place-items-center rounded-xl border border-white/30 bg-black/30 text-white backdrop-blur transition hover:bg-black/50 disabled:opacity-50"
            >
              <IconClose className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form
          onSubmit={onUpload}
          className="grid gap-5 p-5 sm:p-6 md:grid-cols-[260px_1fr]"
        >
          {/* Phone-style preview / drop zone */}
          <div className="mx-auto w-full max-w-[260px]">
            <div className="relative">
              {/* Phone frame */}
              <div className="relative aspect-[9/16] overflow-hidden rounded-[28px] border border-white/10 bg-black shadow-[0_20px_60px_rgba(0,0,0,0.55)] ring-1 ring-white/5">
                {/* Notch */}
                <div className="pointer-events-none absolute left-1/2 top-1.5 z-10 h-4 w-20 -translate-x-1/2 rounded-b-2xl bg-black/95" />
                <div className="pointer-events-none absolute left-1/2 top-2 z-10 h-2 w-12 -translate-x-1/2 rounded-full bg-zinc-900" />

                {!file ? (
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (!dragOver) setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={onDrop}
                    className={`group flex h-full w-full flex-col items-center justify-center gap-3 px-5 text-center transition ${
                      dragOver
                        ? "bg-cyan-500/10"
                        : "bg-gradient-to-b from-zinc-900 via-ink-900 to-ink-950"
                    }`}
                  >
                    <span
                      className={`relative grid h-14 w-14 place-items-center rounded-2xl border ${
                        dragOver
                          ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                          : "border-white/10 bg-white/[0.04] text-cyan-300"
                      } transition`}
                    >
                      <span className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500 opacity-30 blur-md group-hover:opacity-50" />
                      <IconUpload className="relative h-6 w-6" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">
                        Drop a video here
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-500">
                        or click to browse
                      </p>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-1.5 py-0.5">
                        MP4
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-1.5 py-0.5">
                        WEBM
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-1.5 py-0.5">
                        MOV
                      </span>
                    </div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-600">
                      Max 100 MB
                    </p>
                  </button>
                ) : (
                  <video
                    src={previewUrl}
                    controls
                    playsInline
                    onLoadedMetadata={(e) =>
                      setDuration(e.currentTarget.duration)
                    }
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            </div>

            {file && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                <span className="chip">
                  <IconVideo className="h-3 w-3" />
                  {formatDuration(duration)}
                </span>
                <span className="chip">{sizeLabel}</span>
                <span className="chip border-emerald-500/30 text-emerald-200">
                  <IconCheck className="h-3 w-3" />
                  Ready
                </span>
              </div>
            )}
          </div>

          {/* Right pane: meta + caption + actions */}
          <div className="flex flex-col">
            <div>
              <p className="section-heading">Caption</p>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value.slice(0, 500))}
                placeholder="Add a caption, drop your IGN, tag the game…"
                rows={5}
                className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-ink-950/60 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/10"
              />
              <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-500">
                <span className="inline-flex items-center gap-1.5">
                  <IconSparkle className="h-3 w-3 text-cyan-300" />
                  Tip: use hashtags like #valorant #clip
                </span>
                <span className="font-mono">{caption.length}/500</span>
              </div>
            </div>

            {/* Quick tags */}
            <div className="mt-4">
              <p className="section-heading mb-2">Quick tags</p>
              <div className="flex flex-wrap gap-1.5">
                {["#valorant", "#clip", "#ranked", "#duo", "#eafc"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() =>
                      setCaption((c) =>
                        c.includes(t) ? c : (c ? c.trimEnd() + " " : "") + t
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition hover:border-cyan-400/50 hover:bg-cyan-500/10 hover:text-cyan-200"
                  >
                    <IconCrosshair className="h-3 w-3 text-cyan-300" />
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* File info row */}
            {file && (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/10 bg-ink-950/60 p-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-cyan-300">
                  <IconVideo className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">
                    {file.name}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {sizeLabel} &middot; {formatDuration(duration)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={replaceFile}
                  disabled={busy}
                  className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-50"
                >
                  Replace
                </button>
              </div>
            )}

            {error && (
              <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            {busy && (
              <div className="mt-3 rounded-xl border border-white/10 bg-ink-950/60 p-3">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-70" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
                    </span>
                    Uploading
                  </span>
                  <span className="font-mono text-zinc-200">{progress}%</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 transition-[width]"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-1 text-right text-[10px] text-zinc-500">
                  {uploadedMb} MB / {sizeLabel}
                </p>
              </div>
            )}

            <div className="mt-auto flex items-center justify-end gap-2 pt-5">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.08] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!file || busy}
                className="group relative inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-white transition disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500" />
                <span className="absolute -inset-px rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400 opacity-50 blur-md transition group-hover:opacity-90" />
                <span className="relative inline-flex items-center gap-2">
                  <IconUpload className="h-3.5 w-3.5" />
                  {busy ? "Uploading…" : "Share reel"}
                </span>
              </button>
            </div>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            onChange={(e) => pickFile(e.target.files?.[0])}
            className="hidden"
          />
        </form>
      </div>
    </div>
  );
}

export default function Reels() {
  const me = getUser();
  const [reels, setReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [error, setError] = useState("");
  const [muted, setMuted] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [commentsReel, setCommentsReel] = useState(null);
  const [menuState, setMenuState] = useState(null); // { reel, videoEl } | null
  const [reportReel, setReportReel] = useState(null);

  const [autoScroll, setAutoScroll] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("reels:autoScroll") === "1";
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (autoScroll) localStorage.setItem("reels:autoScroll", "1");
    else localStorage.removeItem("reels:autoScroll");
  }, [autoScroll]);

  const scrollRef = useRef(null);
  const cardRefs = useRef([]);
  const sentinelRef = useRef(null);
  const loadingMoreRef = useRef(false);

  /**
   * Fetches one page of reels. Replaces the list when `pageNum === 1`, otherwise
   * appends. The backend returns { data, meta }, but we also keep a legacy
   * fallback in case an older response shape is cached somewhere.
   */
  const fetchPage = useCallback(async (pageNum) => {
    const res = await api.get("/api/reels", { params: { page: pageNum } });
    const body = res.data || {};
    const data = Array.isArray(body) ? body : body.data || [];
    const meta = body.meta || {
      current_page: pageNum,
      last_page: Array.isArray(body) ? pageNum : pageNum,
    };
    return { data, meta };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data, meta } = await fetchPage(1);
      setReels(data);
      setPage(meta.current_page || 1);
      setLastPage(meta.last_page || 1);
      setActiveIndex(0);
    } catch (err) {
      setError(err?.response?.data?.message || "Could not load reels.");
    } finally {
      setLoading(false);
    }
  }, [fetchPage]);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current) return;
    if (page >= lastPage) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const next = page + 1;
      const { data, meta } = await fetchPage(next);
      // Drop duplicates if the server happens to return a row we already have.
      setReels((prev) => {
        const seen = new Set(prev.map((r) => r.id));
        const fresh = data.filter((r) => !seen.has(r.id));
        return prev.concat(fresh);
      });
      setPage(meta.current_page || next);
      setLastPage(meta.last_page || next);
    } catch (err) {
      setError(err?.response?.data?.message || "Could not load more reels.");
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [fetchPage, page, lastPage]);

  useEffect(() => {
    load();
  }, [load]);

  // IntersectionObserver on the bottom sentinel: load more when it scrolls in.
  useEffect(() => {
    const root = scrollRef.current;
    const target = sentinelRef.current;
    if (!root || !target) return;
    if (page >= lastPage) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      { root, rootMargin: "200px", threshold: 0 }
    );
    io.observe(target);
    return () => io.disconnect();
  }, [page, lastPage, loadMore, reels.length]);

  // IntersectionObserver to pick active reel
  useEffect(() => {
    if (!scrollRef.current || reels.length === 0) return;
    const root = scrollRef.current;
    const io = new IntersectionObserver(
      (entries) => {
        let best = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!best || entry.intersectionRatio > best.intersectionRatio) {
              best = entry;
            }
          }
        }
        if (best?.target?.dataset?.idx) {
          setActiveIndex(Number(best.target.dataset.idx));
        }
      },
      { root, threshold: [0.5, 0.75, 0.95] }
    );
    cardRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [reels]);

  const onToggleLike = useCallback(async (reel) => {
    const optimistic = {
      liked_by_me: !reel.liked_by_me,
      likes_count: (reel.likes_count || 0) + (reel.liked_by_me ? -1 : 1),
    };
    setReels((prev) =>
      prev.map((r) => (r.id === reel.id ? { ...r, ...optimistic } : r))
    );
    try {
      const res = await api.post(`/api/reels/${reel.id}/like`);
      const { liked, likes_count } = res.data || {};
      setReels((prev) =>
        prev.map((r) =>
          r.id === reel.id
            ? { ...r, liked_by_me: !!liked, likes_count: likes_count ?? r.likes_count }
            : r
        )
      );
    } catch {
      setReels((prev) =>
        prev.map((r) => (r.id === reel.id ? { ...r, ...reel } : r))
      );
    }
  }, []);

  const onToggleSave = useCallback(async (reel) => {
    const optimistic = {
      saved_by_me: !reel.saved_by_me,
      saves_count: (reel.saves_count || 0) + (reel.saved_by_me ? -1 : 1),
    };
    setReels((prev) =>
      prev.map((r) => (r.id === reel.id ? { ...r, ...optimistic } : r))
    );
    try {
      const res = await api.post(`/api/reels/${reel.id}/save`);
      const { saved, saves_count } = res.data || {};
      setReels((prev) =>
        prev.map((r) =>
          r.id === reel.id
            ? { ...r, saved_by_me: !!saved, saves_count: saves_count ?? r.saves_count }
            : r
        )
      );
      toast.success(optimistic.saved_by_me ? "Saved to your collection" : "Removed from saves");
    } catch {
      setReels((prev) =>
        prev.map((r) => (r.id === reel.id ? { ...r, ...reel } : r))
      );
      toast.error("Could not save reel.");
    }
  }, []);

  const buildShareUrl = useCallback((reel) => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/reels?r=${reel.id}`;
  }, []);

  const copyText = async (text) => {
    if (!text) return false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        /* fallthrough */
      }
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
      return ok;
    } catch {
      return false;
    }
  };

  const onCopyLink = useCallback(
    async (reel) => {
      const url = buildShareUrl(reel);
      const ok = await copyText(url);
      if (ok) toast.success("Link copied to clipboard");
      else toast.error("Could not copy link.");
    },
    [buildShareUrl]
  );

  const onShare = useCallback(
    async (reel) => {
      const url = buildShareUrl(reel);
      const text = reel.caption
        ? `${reel.caption}`
        : `Check out this clip on MocroVerse`;
      if (navigator.share) {
        try {
          await navigator.share({
            title: "MocroVerse Reel",
            text,
            url,
          });
          return;
        } catch {
          // user cancelled or share failed — fall back to copy
        }
      }
      const ok = await copyText(url);
      if (ok) toast.success("Link copied to clipboard");
      else toast.error("Could not share.");
    },
    [buildShareUrl]
  );

  const onCommentsCountChange = useCallback((reelId, count) => {
    setReels((prev) =>
      prev.map((r) => (r.id === reelId ? { ...r, comments_count: count } : r))
    );
  }, []);

  const onOpenComments = useCallback((reel) => setCommentsReel(reel), []);
  const onOpenMenu = useCallback(
    (reel, videoEl) => setMenuState({ reel, videoEl }),
    []
  );

  const onDelete = (reel) => setConfirmTarget(reel);

  const confirmDelete = async () => {
    const reel = confirmTarget;
    if (!reel) return;
    setDeleting(true);
    try {
      await api.delete(`/api/reels/${reel.id}`);
      setReels((prev) => prev.filter((r) => r.id !== reel.id));
      setConfirmTarget(null);
      toast.success("Reel deleted");
    } catch (err) {
      setError(err?.response?.data?.message || "Could not delete reel.");
    } finally {
      setDeleting(false);
    }
  };

  const onUploaded = (newReel) => {
    if (!newReel) return;
    setReels((prev) => [newReel, ...prev]);
    setActiveIndex(0);
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    });
  };

  // Auto-scroll: when a reel ends, advance to the next one if enabled.
  const onReelEnded = useCallback(
    (reel) => {
      if (!autoScroll) {
        // No auto-scroll: just loop the current video
        const el = document.querySelector(
          `video[data-reel-id="${reel.id}"]`
        );
        if (el) {
          el.currentTime = 0;
          el.play().catch(() => {});
        }
        return;
      }
      const idx = reels.findIndex((r) => r.id === reel.id);
      if (idx < 0) return;
      const nextIdx = idx + 1;
      if (nextIdx >= reels.length) {
        // Already at the end — replay the last one in a loop
        const el = document.querySelector(`video[data-reel-id="${reel.id}"]`);
        if (el) {
          el.currentTime = 0;
          el.play().catch(() => {});
        }
        return;
      }
      const nextEl = cardRefs.current[nextIdx];
      if (nextEl) {
        nextEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [autoScroll, reels]
  );

  const empty = !loading && !error && reels.length === 0;

  const header = useMemo(
    () => (
      <div className="flex items-center justify-between gap-3 border-b border-white/5 bg-ink-950/60 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <h1 className="display-font text-base font-extrabold tracking-[0.16em]">
            REELS
          </h1>
          <span className="chip border-rose-400/30 text-rose-300">
            <IconVideo className="h-3 w-3" />
            {reels.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:border-white/20 hover:text-white"
            title="Refresh"
          >
            <IconRefresh className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="btn-primary px-3 py-2 text-xs"
          >
            <IconPlus className="h-3.5 w-3.5" />
            Upload
          </button>
        </div>
      </div>
    ),
    [reels.length, loading, load]
  );

  return (
    <div className="-mx-4 -my-6 md:-mx-6">
      <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-[480px] flex-col overflow-hidden bg-black md:rounded-2xl md:border md:border-white/10">
        {header}

        <div className="relative flex-1 overflow-hidden">
          {loading && (
            <div className="absolute inset-0 grid place-items-center bg-black">
              <div className="grid h-16 w-16 place-items-center rounded-full border border-white/10 bg-white/[0.04]">
                <IconVideo className="h-7 w-7 animate-pulse text-zinc-500" />
              </div>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 grid place-items-center bg-black p-6">
              <div className="max-w-sm rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-center">
                <p className="text-sm text-red-300">{error}</p>
                <button
                  type="button"
                  onClick={load}
                  className="btn-ghost mt-3 text-xs"
                >
                  Try again
                </button>
              </div>
            </div>
          )}

          {empty && (
            <div className="absolute inset-0 grid place-items-center bg-black p-6">
              <div className="max-w-sm text-center">
                <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full border border-white/10 bg-white/[0.04]">
                  <IconVideo className="h-6 w-6 text-zinc-400" />
                </div>
                <p className="display-font text-base font-bold tracking-wide">
                  No reels yet
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Be the first to drop a clip.
                </p>
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="btn-primary mt-4 text-xs"
                >
                  <IconUpload className="h-3.5 w-3.5" />
                  Upload your first reel
                </button>
              </div>
            </div>
          )}

          <div
            ref={scrollRef}
            className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain bg-black [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {reels.map((reel, idx) => (
              <div
                key={reel.id}
                ref={(el) => (cardRefs.current[idx] = el)}
                data-idx={idx}
                className="h-full w-full"
              >
                <ReelCard
                  reel={reel}
                  isActive={idx === activeIndex}
                  muted={muted}
                  onToggleMute={() => setMuted((m) => !m)}
                  onToggleLike={onToggleLike}
                  onToggleSave={onToggleSave}
                  onShare={onShare}
                  onOpenComments={onOpenComments}
                  onOpenMenu={onOpenMenu}
                  onEnded={onReelEnded}
                  currentUserId={me?.id}
                />
              </div>
            ))}

            {/* Infinite-scroll sentinel + status row */}
            {reels.length > 0 && (
              <div
                ref={sentinelRef}
                className="snap-end flex h-24 w-full items-center justify-center bg-black text-xs text-zinc-500"
              >
                {loadingMore ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-70" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
                    </span>
                    Loading more reels…
                  </span>
                ) : page >= lastPage ? (
                  <span className="uppercase tracking-[0.18em] text-zinc-600">
                    No more reels
                  </span>
                ) : (
                  <span className="uppercase tracking-[0.18em] text-zinc-600">
                    Scroll for more
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={onUploaded}
      />

      <ConfirmModal
        isOpen={!!confirmTarget}
        onClose={() => !deleting && setConfirmTarget(null)}
        onConfirm={confirmDelete}
        busy={deleting}
        title="Delete reel"
        message="This will permanently remove the video from your profile and the feed. This action cannot be undone."
        confirmLabel="Delete reel"
      />

      <CommentsDrawer
        open={!!commentsReel}
        reel={commentsReel}
        onClose={() => setCommentsReel(null)}
        onCommentsCountChange={onCommentsCountChange}
      />

      <ReelMenu
        open={!!menuState}
        reel={menuState?.reel}
        videoEl={menuState?.videoEl}
        autoScroll={autoScroll}
        onToggleAutoScroll={() => setAutoScroll((v) => !v)}
        onClose={() => setMenuState(null)}
        onToggleSave={onToggleSave}
        onCopyLink={onCopyLink}
        onReport={(reel) => setReportReel(reel)}
        onDelete={onDelete}
        currentUserId={me?.id}
      />

      <ReportModal
        open={!!reportReel}
        reel={reportReel}
        onClose={() => setReportReel(null)}
      />
    </div>
  );
}
