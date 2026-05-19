import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import api from "../services/api";
import { getUser } from "../utils/auth";
import {
  IconBell,
  IconChart,
  IconChat,
  IconCrosshair,
  IconRefresh,
  IconSparkle,
  IconTrophy,
  IconUsers,
} from "../components/Icon";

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

function StatTile({ label, value, accent = "from-violet-600 to-cyan-500", icon }) {
  return (
    <div className="panel relative overflow-hidden px-4 py-6">
      <div
        className={`absolute -right-6 -top-6 h-20 w-20 rounded-full bg-gradient-to-br ${accent} opacity-20 blur-2xl`}
      />
      <div className="relative flex flex-col items-center justify-center text-center">
        <span className="mx-auto mb-3 grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-cyan-300">
          {icon}
        </span>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">
          {label}
        </p>
        <p className="display-font text-3xl font-bold tracking-wide text-white">
          {value}
        </p>
      </div>
    </div>
  );
}

export default function Home() {
  const { t } = useTranslation();
  const cachedUser = getUser();
  const [me, setMe] = useState(cachedUser);
  const [profile, setProfile] = useState(null);
  const [friends, setFriends] = useState([]);
  const [pending, setPending] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [meRes, profileRes, friendsRes, pendingRes, notifRes] =
        await Promise.allSettled([
          api.get("/api/me"),
          api.get("/api/profile"),
          api.get("/api/friends"),
          api.get("/api/friends/pending"),
          api.get("/api/notifications"),
        ]);
      if (meRes.status === "fulfilled") setMe(meRes.value.data || cachedUser);
      if (profileRes.status === "fulfilled") setProfile(profileRes.value.data);
      if (friendsRes.status === "fulfilled") {
        setFriends(
          Array.isArray(friendsRes.value.data) ? friendsRes.value.data : []
        );
      }
      if (pendingRes.status === "fulfilled") {
        setPending(
          Array.isArray(pendingRes.value.data) ? pendingRes.value.data : []
        );
      }
      if (notifRes.status === "fulfilled") {
        setNotifications(
          Array.isArray(notifRes.value.data) ? notifRes.value.data : []
        );
      }

      // If everything failed, surface a real error
      if (
        [meRes, friendsRes, notifRes].every((r) => r.status === "rejected")
      ) {
        throw meRes.reason;
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Could not load your dashboard.");
    } finally {
      setLoading(false);
    }
  }, [cachedUser]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const displayName = profile?.pseudo || me?.name || "Player";
  const unread = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="w-full space-y-6">
      <section className="panel-strong relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-cyan-500/20 blur-3xl" />

        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="chip border-cyan-500/30 text-cyan-200">
              <IconSparkle className="h-3 w-3" />
              Welcome back
            </span>
            <h1 className="display-font mt-3 text-3xl font-extrabold leading-tight tracking-wide md:text-4xl">
              {t("home.welcome")}, <span className="text-gradient">{displayName}</span>
            </h1>
            <p className="mt-1 max-w-md text-sm text-zinc-400">
              {loading
                ? "Loading your dashboard…"
                : `${friends.length} friend${friends.length === 1 ? "" : "s"} on the squad${
                    pending.length
                      ? ` · ${pending.length} pending request${pending.length === 1 ? "" : "s"}`
                      : ""
                  }${unread ? ` · ${unread} unread notification${unread === 1 ? "" : "s"}` : ""}.`}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/lfg" className="btn-primary text-xs">
                <IconCrosshair className="h-3.5 w-3.5" />
                {t("home.queueUp")}
              </Link>
              <Link to="/friends" className="btn-ghost text-xs">
                <IconUsers className="h-3.5 w-3.5" />
                {t("home.manageFriends")}
              </Link>
              <button type="button" onClick={load} className="btn-ghost text-xs">
                <IconRefresh
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
                {t("home.refresh")}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 md:w-[360px]">
            <StatTile
              label={t("home.friends")}
              value={loading ? "…" : friends.length}
              icon={<IconUsers className="h-4 w-4" />}
            />
            <StatTile
              label={t("home.pending")}
              value={loading ? "…" : pending.length}
              accent="from-amber-400 to-rose-500"
              icon={<IconBell className="h-4 w-4" />}
            />
            <StatTile
              label={t("home.unread")}
              value={loading ? "…" : unread}
              accent="from-fuchsia-500 to-cyan-400"
              icon={<IconSparkle className="h-4 w-4" />}
            />
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {/* Notifications preview */}
        <section className="panel flex flex-col">
          <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
            <div className="flex items-center gap-2">
              <IconBell className="h-4 w-4 text-cyan-300" />
              <h2 className="display-font text-sm font-bold uppercase tracking-[0.14em]">
                {t("home.notifications")}
              </h2>
            </div>
            <Link
              to="/notifications"
              className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-300 hover:text-cyan-200"
            >
              {t("home.viewAll")}
            </Link>
          </div>

          <div className="flex-1 p-3">
            {loading ? (
              <div className="space-y-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-12 animate-pulse rounded-xl bg-white/[0.04]"
                  />
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-zinc-500">
                {t("home.caughtUp")}
              </p>
            ) : (
              <ul className="divide-y divide-white/5">
                {notifications.slice(0, 4).map((n) => (
                  <li
                    key={n.id}
                    className={`flex items-start gap-3 p-2 ${
                      n.is_read ? "opacity-70" : ""
                    }`}
                  >
                    <span className="mt-1 grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-cyan-300">
                      <IconBell className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-zinc-100">
                        {n.message || n.content || "New activity"}
                      </p>
                      <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                        {formatRelative(n.created_at)}
                      </p>
                    </div>
                    {!n.is_read && (
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-cyan-400" />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Friend requests preview */}
        <section className="panel flex flex-col">
          <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
            <div className="flex items-center gap-2">
              <IconUsers className="h-4 w-4 text-cyan-300" />
              <h2 className="display-font text-sm font-bold uppercase tracking-[0.14em]">
                {t("home.friendRequests")}
              </h2>
            </div>
            <Link
              to="/friends"
              className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-300 hover:text-cyan-200"
            >
              Open
            </Link>
          </div>
          <div className="flex-1 p-3">
            {loading ? (
              <div className="space-y-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-12 animate-pulse rounded-xl bg-white/[0.04]"
                  />
                ))}
              </div>
            ) : pending.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-zinc-500">
                {t("home.noPending")}
              </p>
            ) : (
              <ul className="space-y-1">
                {pending.slice(0, 4).map((row) => {
                  const fromId = row.sender_id;
                  return (
                    <li key={row.id}>
                      <Link
                        to={`/users/${fromId}`}
                        className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-white/[0.04]"
                      >
                        <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-cyan-500 text-[10px] font-bold text-white">
                          {String(fromId).slice(0, 2)}
                        </div>
                        <p className="flex-1 truncate text-sm text-zinc-100">
                          User #{fromId} wants to be friends
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Profile snapshot */}
      <section className="panel p-5">
        <div className="flex items-center gap-2">
          <IconChart className="h-4 w-4 text-cyan-300" />
          <h2 className="display-font text-sm font-bold uppercase tracking-[0.14em]">
            Profile snapshot
          </h2>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="chip border-cyan-500/30 text-cyan-200">
            {(me?.role || "player").toUpperCase()}
          </span>
          {profile?.city && (
            <span className="chip">
              <IconUsers className="h-3 w-3" />
              {profile.city}
            </span>
          )}
          {profile?.rank && (
            <span className="chip border-amber-400/30 text-amber-300">
              <IconTrophy className="h-3 w-3" />
              {profile.rank}
            </span>
          )}
          {profile?.games && (
            <span className="chip border-violet-400/30 text-violet-200">
              <IconCrosshair className="h-3 w-3" />
              {profile.games}
            </span>
          )}
          {!profile?.city && !profile?.rank && !profile?.games && !loading && (
            <span className="text-xs text-zinc-500">
              Complete your profile to get matched with the right players.
            </span>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/profile" className="btn-ghost text-xs">
            <IconUsers className="h-3.5 w-3.5" />
            {t("profile.editProfile")}
          </Link>
          <Link to="/chat" className="btn-ghost text-xs">
            <IconChat className="h-3.5 w-3.5" />
            Open chat
          </Link>
        </div>
      </section>
    </div>
  );
}
