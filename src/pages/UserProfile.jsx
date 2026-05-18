import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { avatarFromProfile } from "../utils/media";
import { toast } from "../utils/toast";
import Avatar from "../components/Avatar";
import FollowListModal from "../components/FollowListModal";
import {
  IconCrosshair,
  IconRefresh,
  IconSparkle,
  IconTrophy,
  IconUser,
} from "../components/Icon";

function StatButton({ label, value, onClick }) {
  const inner = (
    <>
      <div className="text-xl font-black text-white">{value ?? 0}</div>
      <div className="text-[10px] uppercase tracking-[0.16em] text-zinc-400">
        {label}
      </div>
    </>
  );
  if (!onClick) {
    return <div className="text-center">{inner}</div>;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-center transition hover:opacity-80"
    >
      {inner}
    </button>
  );
}

export default function UserProfile() {
  const { id } = useParams();
  const me = getUser();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [following, setFollowing] = useState(false);
  const [muted, setMuted] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [muteBusy, setMuteBusy] = useState(false);
  const [modal, setModal] = useState(null); // "followers" | "following" | null

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/api/users/${id}/profile`, { cache: false });
      setData(res.data);
      setFollowing(!!res.data.is_following);
      setMuted(!!res.data.is_muted);
    } catch (err) {
      setError(
        err?.response?.data?.message || "Could not load this profile."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFollow = async () => {
    if (followBusy) return;
    setFollowBusy(true);
    try {
      const res = await api.post(`/api/users/${id}/follow`);
      setFollowing(!!res.data.following);
      setData((prev) =>
        prev ? { ...prev, followers_count: res.data.followers_count } : prev
      );
    } catch {
      toast.error("Could not update follow.");
    } finally {
      setFollowBusy(false);
    }
  };

  const handleMute = async () => {
    if (muteBusy) return;
    setMuteBusy(true);
    try {
      const res = await api.post(`/api/users/${id}/mute`);
      setMuted(!!res.data.muted);
      toast.success(res.data.message || (res.data.muted ? "Muted" : "Unmuted"));
    } catch {
      toast.error("Could not update mute.");
    } finally {
      setMuteBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full">
        <div className="panel-strong h-64 animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="w-full">
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error || "Profile not found."}
        </div>
        <button type="button" onClick={load} className="btn-ghost mt-3 text-xs">
          <IconRefresh className="h-4 w-4" />
          Try again
        </button>
      </div>
    );
  }

  const p = data.profile || {};
  const displayName = p.pseudo || data.name || "Player";
  const roleLabel = (data.role || "player").toUpperCase();

  return (
    <div className="w-full space-y-6">
      <section className="panel-strong relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="relative flex flex-col items-start gap-6 p-6 md:flex-row md:items-center md:p-8">
          <Avatar
            src={avatarFromProfile(p)}
            name={displayName}
            size="2xl"
            ring
          />

          <div className="min-w-0 flex-1">
            <span className="chip border-cyan-500/30 text-cyan-200">
              <IconSparkle className="h-3 w-3" />
              {roleLabel}
            </span>
            <h1 className="display-font mt-2 truncate text-3xl font-extrabold tracking-wide">
              {displayName}
            </h1>
            {p.pseudo && (
              <p className="text-sm text-zinc-400">{data.name}</p>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              {p.city && (
                <span className="chip">
                  <IconUser className="h-3 w-3" />
                  {p.city}
                </span>
              )}
              {p.rank && (
                <span className="chip border-amber-400/30 text-amber-300">
                  <IconTrophy className="h-3 w-3" />
                  {p.rank}
                </span>
              )}
              {p.games && (
                <span className="chip border-violet-400/30 text-violet-200">
                  <IconCrosshair className="h-3 w-3" />
                  {p.games}
                </span>
              )}
            </div>

            {p.bio && (
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-zinc-300">
                {p.bio}
              </p>
            )}

            {/* Stats */}
            <div className="mt-4 flex gap-6">
              <StatButton
                label="Followers"
                value={data.followers_count}
                onClick={() => setModal("followers")}
              />
              <StatButton
                label="Following"
                value={data.following_count}
                onClick={() => setModal("following")}
              />
              <StatButton label="Friends" value={data.friends_count} />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {data.is_self ? (
              <Link to="/profile" className="btn-ghost text-xs">
                <IconUser className="h-4 w-4" />
                Edit your profile
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleFollow}
                  disabled={followBusy}
                  className={`rounded-xl px-6 py-2 text-sm font-bold transition disabled:opacity-50 ${
                    following
                      ? "border border-white/15 bg-white/[0.06] text-zinc-300 hover:border-rose-500/40 hover:text-rose-300"
                      : "bg-gradient-to-r from-violet-600 to-cyan-500 text-white hover:opacity-90"
                  }`}
                >
                  {following ? "Following ✓" : "+ Follow"}
                </button>
                <button
                  type="button"
                  onClick={handleMute}
                  disabled={muteBusy}
                  title={
                    muted ? "Unmute notifications" : "Mute notifications"
                  }
                  className={`grid h-10 w-10 place-items-center rounded-xl text-lg transition disabled:opacity-50 ${
                    muted
                      ? "border border-rose-500/40 bg-rose-500/15 text-rose-300"
                      : "border border-white/15 bg-white/[0.04] text-zinc-300 hover:text-white"
                  }`}
                >
                  {muted ? "🔕" : "🔔"}
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {modal && (
        <FollowListModal
          userId={data.id}
          mode={modal}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
