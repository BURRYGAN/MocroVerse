import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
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
import { resolveMediaUrl } from "../utils/media";
import useBadgeStore from "../store/badgeStore";
import {
  IconBell,
  IconChat,
  IconComment,
  IconHeart,
  IconRefresh,
  IconSparkle,
  IconTrophy,
  IconUsers,
} from "../components/Icon";

const TYPE_META = {
  friend_request: {
    label: "Friend request",
    icon: <IconUsers className="h-4 w-4" />,
    tone: "border-cyan-500/30 bg-cyan-500/10 text-cyan-200",
  },
  friend_accepted: {
    label: "Friend accepted",
    icon: <IconUsers className="h-4 w-4" />,
    tone: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
  },
  new_message: {
    label: "New message",
    icon: <IconChat className="h-4 w-4" />,
    tone: "border-violet-500/30 bg-violet-500/10 text-violet-200",
  },
  reel_liked: {
    label: "Reel liked",
    icon: <IconHeart className="h-4 w-4" />,
    tone: "border-rose-500/30 bg-rose-500/10 text-rose-200",
  },
  reel_commented: {
    label: "New comment",
    icon: <IconComment className="h-4 w-4" />,
    tone: "border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-200",
  },
  tournament: {
    label: "Tournament",
    icon: <IconTrophy className="h-4 w-4" />,
    tone: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  },
  default: {
    label: "Notification",
    icon: <IconBell className="h-4 w-4" />,
    tone: "border-white/10 bg-white/[0.04] text-zinc-200",
  },
};

function metaFor(type) {
  return TYPE_META[type] || TYPE_META.default;
}

/** Resolve the human message + optional sender avatar from a notification. */
function notificationText(n) {
  return n?.data?.message || n?.content || n?.message || "New activity";
}
function notificationAvatar(n) {
  const a = n?.data?.sender_avatar;
  return a ? resolveMediaUrl(a) : "";
}

function timeAgo(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return `${Math.max(1, Math.floor(diff))}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return d.toLocaleDateString([], { day: "2-digit", month: "short" });
}

export default function Notifications() {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [actionError, setActionError] = useState("");
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/notifications");
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(
        err?.response?.data?.message || "Could not load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    setActionError("");
    setBusyIds((prev) => new Set(prev).add(id));
    try {
      await api.post(`/api/notifications/${id}/read`);
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      setActionError(
        err?.response?.data?.message || "Could not mark as read."
      );
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const markAllRead = async () => {
    if (!items.some((n) => !n.is_read)) return;
    // Optimistic — flip everything, then call the bulk endpoint.
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try {
      await api.post("/api/notifications/read-all");
    } catch (err) {
      setActionError(
        err?.response?.data?.message || "Could not mark all as read."
      );
      load();
    }
  };

  const filtered = useMemo(() => {
    if (filter === "unread") return items.filter((n) => !n.is_read);
    if (filter === "read") return items.filter((n) => n.is_read);
    return items;
  }, [items, filter]);

  const unreadCount = useMemo(
    () => items.filter((n) => !n.is_read).length,
    [items]
  );

  // Keep the sidebar/navbar badge in sync with what's actually on screen —
  // marking items read here clears the badge without waiting for the poller.
  const setUnreadNotifications = useBadgeStore((s) => s.setUnreadNotifications);
  useEffect(() => {
    if (!loading) setUnreadNotifications(unreadCount);
  }, [loading, unreadCount, setUnreadNotifications]);

  return (
    <div className="w-full space-y-6">
      <section className="panel-strong corner-brackets scan-lines relative overflow-hidden p-6">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="relative flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="chip border-cyan-500/30 text-cyan-200">
              <IconSparkle className="h-3 w-3" />
              Inbox
            </span>
            <h1 className="display-font mt-2 text-2xl font-extrabold tracking-wide">
              {t("notifications.title")}
            </h1>
            <p className="text-sm text-zinc-400">
              {unreadCount > 0
                ? `${unreadCount} unread item${unreadCount === 1 ? "" : "s"}`
                : "You're all caught up."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={load} className="btn-ghost text-xs">
              <IconRefresh className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={markAllRead}
              disabled={unreadCount === 0}
              className="btn-primary text-xs disabled:opacity-40"
            >
              {t("notifications.markAllRead")}
            </button>
          </div>
        </div>
      </section>

      <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
        {[
          { id: "all", label: "All", count: items.length },
          { id: "unread", label: "Unread", count: unreadCount },
          { id: "read", label: "Read", count: items.length - unreadCount },
        ].map((t) => {
          const active = filter === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`relative rounded-xl px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] transition ${
                active ? "text-white" : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              {active && (
                <span className="absolute inset-0 -z-0 rounded-xl bg-gradient-to-r from-violet-600/30 to-cyan-500/20 ring-1 ring-inset ring-cyan-500/30" />
              )}
              <span className="relative inline-flex items-center gap-2">
                {t.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active ? "bg-white/10 text-white" : "bg-white/[0.04] text-zinc-400"
                  }`}
                >
                  {t.count}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {actionError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {actionError}
        </div>
      )}

      <section className="panel p-2 md:p-3">
        {loading ? (
          <div className="space-y-2 p-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3"
              >
                <div className="h-10 w-10 animate-pulse rounded-xl bg-white/10" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/2 animate-pulse rounded bg-white/10" />
                  <div className="h-2 w-1/4 animate-pulse rounded bg-white/5" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center">
            <div className="mb-4 flex justify-center">
              <span className="hud-chip">Inbox // Quiet</span>
            </div>
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.03]">
              <IconBell className="h-5 w-5 text-zinc-400" />
            </div>
            <p className="text-sm text-zinc-300">
              {filter === "unread"
                ? "Nothing new."
                : t("notifications.noNotifications")}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              We&rsquo;ll let you know when something happens.
            </p>
          </div>
        ) : (
          <motion.ul
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="divide-y divide-white/5"
          >
            {filtered.map((n) => {
              const meta = metaFor(n.type);
              const busy = busyIds.has(n.id);
              const avatar = notificationAvatar(n);
              const senderId = n?.data?.sender_id;
              const badge = (
                <>
                  {avatar ? (
                    <img
                      src={avatar}
                      alt=""
                      className="h-10 w-10 rounded-xl object-cover ring-1 ring-white/10"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <span
                      className={`grid h-10 w-10 place-items-center rounded-xl border ${meta.tone}`}
                    >
                      {meta.icon}
                    </span>
                  )}
                  <span
                    className={`absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-lg border ${meta.tone}`}
                  >
                    {meta.icon}
                  </span>
                </>
              );
              return (
                <motion.li
                  key={n.id}
                  variants={itemVariants}
                  className={`flex items-start gap-3 rounded-xl p-3 transition ${
                    n.is_read
                      ? "opacity-80"
                      : "bg-gradient-to-r from-violet-600/10 to-transparent"
                  }`}
                >
                  {senderId ? (
                    <Link
                      to={`/users/${senderId}`}
                      className="relative mt-0.5 shrink-0"
                      title="View profile"
                    >
                      {badge}
                    </Link>
                  ) : (
                    <span className="relative mt-0.5 shrink-0">{badge}</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="section-heading">{meta.label}</span>
                      {!n.is_read && (
                        <span className="inline-flex h-2 w-2 rounded-full bg-cyan-400" />
                      )}
                      <span className="ml-auto text-[11px] text-zinc-500">
                        {timeAgo(n.created_at)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-zinc-100">
                      {notificationText(n)}
                    </p>
                  </div>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      disabled={busy}
                      className="btn-ghost shrink-0 text-[11px] disabled:opacity-50"
                    >
                      {busy ? "…" : "Mark read"}
                    </button>
                  )}
                </motion.li>
              );
            })}
          </motion.ul>
        )}
      </section>
    </div>
  );
}
