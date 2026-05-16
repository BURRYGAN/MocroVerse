import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { getUser } from "../utils/auth";
import {
  IconBell,
  IconChart,
  IconRefresh,
  IconShield,
  IconSparkle,
  IconTrophy,
  IconUsers,
} from "../components/Icon";

function StatTile({ label, value, accent = "from-violet-600 to-cyan-500", icon }) {
  return (
    <div className="panel relative overflow-hidden px-5 py-6">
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

function Bar({ label, value, total, accent = "from-violet-500 to-cyan-400" }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-zinc-400">
        <span>{label}</span>
        <span className="font-mono text-zinc-100">
          {value} / {total}
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/[0.05]">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${accent}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function Stats() {
  const me = getUser();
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
      const [profileRes, friendsRes, pendingRes, notifRes] =
        await Promise.allSettled([
          api.get("/api/profile"),
          api.get("/api/friends"),
          api.get("/api/friends/pending"),
          api.get("/api/notifications"),
        ]);
      if (profileRes.status === "fulfilled") setProfile(profileRes.value.data);
      if (friendsRes.status === "fulfilled")
        setFriends(
          Array.isArray(friendsRes.value.data) ? friendsRes.value.data : []
        );
      if (pendingRes.status === "fulfilled")
        setPending(
          Array.isArray(pendingRes.value.data) ? pendingRes.value.data : []
        );
      if (notifRes.status === "fulfilled")
        setNotifications(
          Array.isArray(notifRes.value.data) ? notifRes.value.data : []
        );
    } catch (err) {
      setError(err?.response?.data?.message || "Could not load stats.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const unread = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const profileCompleteness = useMemo(() => {
    if (!profile) return { filled: 0, total: 5, pct: 0 };
    const keys = ["pseudo", "city", "rank", "games", "bio"];
    const filled = keys.filter(
      (k) => profile[k] && String(profile[k]).trim().length > 0
    ).length;
    return {
      filled,
      total: keys.length,
      pct: Math.round((filled / keys.length) * 100),
    };
  }, [profile]);

  return (
    <div className="w-full space-y-6">
      <section className="panel-strong relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="chip border-cyan-500/30 text-cyan-200">
              <IconChart className="h-3 w-3" />
              Live data
            </span>
            <h1 className="display-font mt-3 text-3xl font-extrabold tracking-wide md:text-4xl">
              Your <span className="text-gradient">stats</span>
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Real numbers from your account &middot; refreshed live.
            </p>
          </div>
          <button type="button" onClick={load} className="btn-ghost text-xs">
            <IconRefresh
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Friends"
          value={loading ? "…" : friends.length}
          icon={<IconUsers className="h-4 w-4" />}
        />
        <StatTile
          label="Pending"
          value={loading ? "…" : pending.length}
          accent="from-amber-400 to-rose-500"
          icon={<IconBell className="h-4 w-4" />}
        />
        <StatTile
          label="Notifications"
          value={loading ? "…" : notifications.length}
          accent="from-fuchsia-500 to-cyan-400"
          icon={<IconSparkle className="h-4 w-4" />}
        />
        <StatTile
          label="Role"
          value={(me?.role || "player").toUpperCase()}
          accent="from-emerald-400 to-cyan-500"
          icon={<IconShield className="h-4 w-4" />}
        />
      </div>

      <section className="panel p-5">
        <div className="flex items-center gap-2">
          <IconTrophy className="h-4 w-4 text-cyan-300" />
          <h2 className="display-font text-sm font-bold uppercase tracking-[0.14em]">
            Profile completeness
          </h2>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          {profileCompleteness.filled}/{profileCompleteness.total} fields filled
          ({profileCompleteness.pct}%)
        </p>
        <div className="mt-3 space-y-3">
          <Bar
            label="Profile fields"
            value={profileCompleteness.filled}
            total={profileCompleteness.total}
          />
          <Bar
            label="Inbox cleared"
            value={notifications.length - unread}
            total={Math.max(1, notifications.length)}
            accent="from-emerald-500 to-cyan-400"
          />
          <Bar
            label="Friend requests answered"
            value={friends.length}
            total={Math.max(1, friends.length + pending.length)}
            accent="from-amber-400 to-fuchsia-500"
          />
        </div>
      </section>

      <section className="panel p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IconSparkle className="h-4 w-4 text-cyan-300" />
            <h2 className="display-font text-sm font-bold uppercase tracking-[0.14em]">
              Profile chips
            </h2>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {profile?.city && <span className="chip">{profile.city}</span>}
          {profile?.rank && (
            <span className="chip border-amber-400/30 text-amber-300">
              {profile.rank}
            </span>
          )}
          {profile?.games &&
            String(profile.games)
              .split(",")
              .map((g) => g.trim())
              .filter(Boolean)
              .map((g) => (
                <span
                  key={g}
                  className="chip border-violet-400/30 text-violet-200"
                >
                  {g}
                </span>
              ))}
          {!loading &&
            !profile?.city &&
            !profile?.rank &&
            !profile?.games && (
              <span className="text-xs text-zinc-500">
                Add city, rank, and games on your profile to unlock more stats.
              </span>
            )}
        </div>
      </section>
    </div>
  );
}
