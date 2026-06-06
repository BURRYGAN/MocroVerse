import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import api from "../services/api";
import { avatarFromProfile } from "../utils/media";
import { toast } from "../utils/toast";
import Avatar from "../components/Avatar";
import FollowListModal from "../components/FollowListModal";
import {
  IconChat,
  IconCrosshair,
  IconHeart,
  IconRefresh,
  IconReel,
  IconSparkle,
  IconTrophy,
  IconUser,
  IconUsers,
} from "../components/Icon";

const TABS = [
  { id: "reels", label: "Reels", icon: IconReel },
  { id: "lfg", label: "LFG", icon: IconCrosshair },
  { id: "tournaments", label: "Tournaments", icon: IconTrophy },
];

const EMPTY_TAB = { items: [], loading: false, loaded: false, error: "" };

function emptyTabs() {
  return {
    reels: { ...EMPTY_TAB },
    lfg: { ...EMPTY_TAB },
    tournaments: { ...EMPTY_TAB },
  };
}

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

const TOURNAMENT_TONE = {
  open: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  ongoing: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
  completed: "border-white/15 bg-white/[0.06] text-zinc-300",
  cancelled: "border-rose-500/30 bg-rose-500/10 text-rose-300",
};

export default function UserProfile() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [following, setFollowing] = useState(false);
  const [muted, setMuted] = useState(false);
  const [friendStatus, setFriendStatus] = useState(null);
  const [followBusy, setFollowBusy] = useState(false);
  const [muteBusy, setMuteBusy] = useState(false);
  const [friendBusy, setFriendBusy] = useState(false);

  const [modal, setModal] = useState(null); // "followers" | "following" | null
  const [activeTab, setActiveTab] = useState("reels");
  const [tabs, setTabs] = useState(emptyTabs);
  const requestedTabs = useRef({});

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/api/users/${id}/profile`, { cache: false });
      setData(res.data);
      setFollowing(!!res.data.is_following);
      setMuted(!!res.data.is_muted);
      setFriendStatus(res.data.friend_status || null);
    } catch (err) {
      setError(err?.response?.data?.message || "Could not load this profile.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // A different profile id means a fresh page — drop the cached tab content.
  useEffect(() => {
    requestedTabs.current = {};
    setActiveTab("reels");
    setTabs(emptyTabs());
  }, [id]);

  // Lazy-load a tab's content the first time it is shown. `requestedTabs`
  // guards against re-fetching on every render.
  const loadTab = useCallback(
    async (tab) => {
      if (requestedTabs.current[tab]) return;
      requestedTabs.current[tab] = true;

      setTabs((prev) => ({
        ...prev,
        [tab]: { ...prev[tab], loading: true, error: "" },
      }));
      try {
        const res = await api.get(`/api/users/${id}/${tab}`, { cache: false });
        const items = Array.isArray(res.data?.data)
          ? res.data.data
          : Array.isArray(res.data)
          ? res.data
          : [];
        setTabs((prev) => ({
          ...prev,
          [tab]: { items, loading: false, loaded: true, error: "" },
        }));
      } catch {
        setTabs((prev) => ({
          ...prev,
          [tab]: {
            ...prev[tab],
            loading: false,
            loaded: true,
            error: "Could not load this tab.",
          },
        }));
      }
    },
    [id]
  );

  useEffect(() => {
    if (!data || error) return;
    loadTab(activeTab);
  }, [data, error, activeTab, loadTab]);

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

  const handleAddFriend = async () => {
    if (friendBusy || friendStatus === "pending" || friendStatus === "accepted") {
      return;
    }
    setFriendBusy(true);
    try {
      await api.post("/api/friends/request", { receiver_id: id });
      setFriendStatus("pending");
      toast.success("Friend request sent.");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Could not send friend request."
      );
    } finally {
      setFriendBusy(false);
    }
  };

  const handleMessage = () => {
    navigate(`/chat?peer=${id}`);
  };

  if (loading) {
    return (
      <div className="w-full">
        <div className="panel-strong h-72 animate-pulse" />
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
  const bannerUrl = p.banner_url || null;
  const joinedYear = data.created_at
    ? new Date(data.created_at).getFullYear()
    : null;
  const canAddFriend = !friendStatus || friendStatus === "rejected";
  const currentTab = tabs[activeTab] || EMPTY_TAB;

  return (
    <div className="w-full space-y-6">
      <section className="panel-strong overflow-hidden">
        {/* Banner */}
        <div className="relative h-36 w-full sm:h-48 md:h-56">
          {bannerUrl ? (
            <img
              src={bannerUrl}
              alt=""
              className="h-full w-full object-cover"
              draggable={false}
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-violet-700 via-fuchsia-600 to-cyan-600" />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-transparent" />
        </div>

        {/* Header body */}
        <div className="px-5 pb-6 md:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="-mt-12 flex items-end gap-4 sm:-mt-14">
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
              >
                <Avatar src={avatarFromProfile(p)} name={displayName} size="2xl" ring />
              </motion.div>
              <div className="pb-1">
                <span className="chip border-cyan-500/30 text-cyan-200">
                  <IconSparkle className="h-3 w-3" />
                  {roleLabel}
                </span>
                <h1 className="display-font mt-2 truncate text-2xl font-extrabold tracking-wide">
                  <span className="holo-text">{displayName}</span>
                </h1>
                {p.pseudo && (
                  <p className="text-sm text-zinc-400">{data.name}</p>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2">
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
                    className={`btn-neon rounded-xl px-5 py-2 text-sm font-bold transition disabled:opacity-50 ${
                      following
                        ? "bg-gradient-to-b from-slate-200 to-slate-400 text-slate-900 hover:opacity-90"
                        : "bg-rose-500 text-white hover:bg-rose-600"
                    }`}
                  >
                    {following ? "Following ✓" : "+ Follow"}
                  </button>
                  <button
                    type="button"
                    onClick={handleAddFriend}
                    disabled={friendBusy || !canAddFriend}
                    className={`btn-neon inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-bold transition disabled:opacity-60 ${
                      friendStatus === "accepted"
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : friendStatus === "pending"
                        ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                        : "border-violet-500/40 text-violet-300 hover:bg-violet-500/15"
                    }`}
                  >
                    <IconUsers className="h-4 w-4" />
                    {friendStatus === "accepted"
                      ? "Friends"
                      : friendStatus === "pending"
                      ? "Pending"
                      : "Add Friend"}
                  </button>
                  <button
                    type="button"
                    onClick={handleMessage}
                    className="btn-neon inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-bold text-zinc-200 transition hover:border-white/25 hover:text-white"
                  >
                    <IconChat className="h-4 w-4" />
                    Message
                  </button>
                  <button
                    type="button"
                    onClick={handleMute}
                    disabled={muteBusy}
                    title={muted ? "Unmute notifications" : "Mute notifications"}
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

          {/* Meta chips */}
          <div className="mt-4 flex flex-wrap gap-2">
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
            {p.games &&
              p.games
                .split(",")
                .map((g) => g.trim())
                .filter(Boolean)
                .map((game) => (
                  <span
                    key={game}
                    className="chip border-violet-400/30 text-violet-200"
                  >
                    <IconCrosshair className="h-3 w-3" />
                    {game}
                  </span>
                ))}
          </div>

          {p.bio && (
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-zinc-300">
              {p.bio}
            </p>
          )}

          {/* Stats */}
          <div className="mt-5 flex gap-7 border-t border-white/5 pt-4">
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
            {joinedYear && <StatButton label="Joined" value={joinedYear} />}
          </div>
        </div>
      </section>

      {/* Tabs */}
      <section className="panel">
        <div className="flex border-b border-white/5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] transition ${
                  active
                    ? "border-violet-500 text-violet-300"
                    : "border-transparent text-zinc-500 hover:text-zinc-300"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-4 md:p-5">
          {currentTab.loading ? (
            <p className="py-12 text-center text-sm text-zinc-500">Loading…</p>
          ) : currentTab.error ? (
            <p className="py-12 text-center text-sm text-rose-300">
              {currentTab.error}
            </p>
          ) : currentTab.items.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-500">
              {activeTab === "reels"
                ? "No reels yet."
                : activeTab === "lfg"
                ? "No LFG posts yet."
                : "No tournaments yet."}
            </p>
          ) : activeTab === "reels" ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {currentTab.items.map((reel) => (
                <Link
                  key={reel.id}
                  to={`/reels?r=${reel.id}`}
                  className="group relative aspect-[9/16] overflow-hidden rounded-xl border border-white/10 bg-black transition hover:border-violet-500/50"
                >
                  {reel.thumbnail_url ? (
                    <img
                      src={reel.thumbnail_url}
                      alt={reel.caption || "Reel"}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <video
                      src={reel.video_url}
                      muted
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/80 to-transparent p-2 text-[11px] font-semibold text-white">
                    <span className="inline-flex items-center gap-1">
                      <IconHeart className="h-3 w-3" />
                      {reel.likes_count || 0}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : activeTab === "lfg" ? (
            <ul className="space-y-2">
              {currentTab.items.map((post) => (
                <li
                  key={post.id}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-violet-400/30 bg-violet-500/10 text-violet-200">
                    <IconCrosshair className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">
                      {post.game}
                      {post.rank && (
                        <span className="ml-2 text-xs font-medium text-zinc-400">
                          {post.rank}
                        </span>
                      )}
                    </p>
                    {post.description && (
                      <p className="truncate text-xs text-zinc-400">
                        {post.description}
                      </p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      post.is_active
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-white/[0.06] text-zinc-400"
                    }`}
                  >
                    {post.is_active ? "Open" : "Closed"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="space-y-2">
              {currentTab.items.map((tournament) => (
                <li
                  key={tournament.id}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-amber-400/30 bg-amber-400/10 text-amber-200">
                    <IconTrophy className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">
                      {tournament.title}
                    </p>
                    <p className="truncate text-xs text-zinc-400">
                      {tournament.game}
                      {typeof tournament.participants_count === "number" && (
                        <span>
                          {" "}
                          · {tournament.participants_count}
                          {tournament.max_participants
                            ? `/${tournament.max_participants}`
                            : ""}{" "}
                          players
                        </span>
                      )}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      TOURNAMENT_TONE[tournament.status] ||
                      TOURNAMENT_TONE.completed
                    }`}
                  >
                    {tournament.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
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
