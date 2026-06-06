import { useCallback, useEffect, useMemo, useState } from "react";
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
import { getUser } from "../utils/auth";
import { avatarFromProfile } from "../utils/media";
import useBadgeStore from "../store/badgeStore";
import { report } from "../utils/report";
import { toast } from "../utils/toast";
import Avatar from "../components/Avatar";
import ConfirmModal from "../components/ConfirmModal";
import {
  IconCrosshair,
  IconFlag,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconUsers,
} from "../components/Icon";

function TabButton({ id, current, count, setCurrent, children }) {
  const active = current === id;
  return (
    <button
      type="button"
      onClick={() => setCurrent(id)}
      className={`relative rounded-xl px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] transition ${
        active ? "text-white" : "text-zinc-500 hover:text-zinc-200"
      }`}
    >
      {active && (
        <span className="absolute inset-0 -z-0 rounded-xl bg-gradient-to-r from-violet-600/30 to-cyan-500/20 ring-1 ring-inset ring-cyan-500/30" />
      )}
      <span className="relative inline-flex items-center gap-2">
        {children}
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
            active ? "bg-white/10 text-white" : "bg-white/[0.04] text-zinc-400"
          }`}
        >
          {count}
        </span>
      </span>
    </button>
  );
}

export default function Friends() {
  const me = getUser();
  const myId = me?.id ? Number(me.id) : null;

  const [tab, setTab] = useState("friends");
  const [friends, setFriends] = useState([]);
  const [pending, setPending] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchId, setSearchId] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sendOk, setSendOk] = useState("");

  const [respondingId, setRespondingId] = useState(null);
  const [respondError, setRespondError] = useState("");

  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [friendsRes, pendingRes] = await Promise.all([
        api.get("/api/friends"),
        api.get("/api/friends/pending"),
      ]);
      setFriends(Array.isArray(friendsRes.data) ? friendsRes.data : []);
      setPending(Array.isArray(pendingRes.data) ? pendingRes.data : []);
    } catch (err) {
      setError(err?.response?.data?.message || "Could not load friends.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Keep the sidebar "Friends" badge in sync — responding to a request here
  // clears it without waiting for the 30s poll.
  const setPendingFriendRequests = useBadgeStore(
    (s) => s.setPendingFriendRequests
  );
  useEffect(() => {
    if (!loading) setPendingFriendRequests(pending.length);
  }, [loading, pending.length, setPendingFriendRequests]);

  const otherUserId = (row) => {
    const a = Number(row.sender_id);
    const b = Number(row.receiver_id);
    return a === myId ? b : a;
  };

  const otherUser = (row) =>
    Number(row.sender_id) === myId ? row.receiver : row.sender;

  const sendRequest = async (e) => {
    e.preventDefault();
    setSendError("");
    setSendOk("");
    const id = Number(searchId);
    if (!id || Number.isNaN(id)) {
      setSendError("Enter a valid user ID.");
      return;
    }
    setSending(true);
    try {
      await api.post("/api/friends/request", { receiver_id: id });
      setSendOk(`Request sent to user #${id}.`);
      setSearchId("");
      // Refresh both lists — e.g. re-requesting someone who'd messaged you
      // first, or any state change, should reflect immediately.
      await loadAll();
    } catch (err) {
      setSendError(
        err?.response?.data?.message ||
          err?.response?.data?.errors?.receiver_id?.[0] ||
          "Could not send request."
      );
    } finally {
      setSending(false);
    }
  };

  const respond = async (id, status) => {
    setRespondError("");
    setRespondingId(id);
    try {
      await api.post(`/api/friends/respond/${id}`, { status });
      // refresh both lists
      await loadAll();
    } catch (err) {
      setRespondError(
        err?.response?.data?.message || "Could not update request."
      );
    } finally {
      setRespondingId(null);
    }
  };

  const confirmRemove = async () => {
    const row = removeTarget;
    if (!row) return;
    setRemoving(true);
    setRespondError("");
    try {
      await api.delete(`/api/friends/${row.id}`);
      setFriends((prev) => prev.filter((f) => f.id !== row.id));
      setRemoveTarget(null);
      toast.success("Friend removed.");
    } catch (err) {
      setRespondError(
        err?.response?.data?.message || "Could not remove friend."
      );
    } finally {
      setRemoving(false);
    }
  };

  const filteredFriends = useMemo(() => friends, [friends]);

  return (
    <div className="w-full space-y-6">
      <section className="panel-strong corner-brackets scan-lines relative overflow-hidden p-6">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="relative flex items-center justify-between gap-4">
          <div>
            <span className="chip border-cyan-500/30 text-cyan-200">
              <IconUsers className="h-3 w-3" />
              Squad
            </span>
            <h1 className="display-font mt-2 text-2xl font-extrabold tracking-wide">
              Friends & Requests
            </h1>
            <p className="text-sm text-zinc-400">
              Manage your squad — accept requests, find teammates, queue up.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="btn-ghost text-xs"
            title="Refresh"
          >
            <IconRefresh className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </section>

      {/* Add by ID */}
      <section className="panel p-5">
        <h2 className="section-heading mb-3">Send a friend request</h2>
        <form onSubmit={sendRequest} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="number"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="Enter a user ID (e.g. 2)"
              className="w-full rounded-xl border border-white/10 bg-ink-900/60 py-3 pl-9 pr-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/10"
            />
          </div>
          <button
            type="submit"
            disabled={sending || !searchId.trim()}
            className="btn-primary text-xs"
          >
            <IconPlus className="h-3.5 w-3.5" />
            {sending ? "Sending…" : "Send request"}
          </button>
        </form>
        {sendError && (
          <p className="mt-2 text-xs text-red-300">{sendError}</p>
        )}
        {sendOk && <p className="mt-2 text-xs text-emerald-300">{sendOk}</p>}
      </section>

      {/* Tabs */}
      <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
        <TabButton
          id="friends"
          current={tab}
          setCurrent={setTab}
          count={friends.length}
        >
          Friends
        </TabButton>
        <TabButton
          id="pending"
          current={tab}
          setCurrent={setTab}
          count={pending.length}
        >
          Pending
        </TabButton>
      </div>

      {respondError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {respondError}
        </div>
      )}

      {/* Content */}
      <section className="panel p-5">
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3"
              >
                <div className="h-10 w-10 animate-pulse rounded-xl bg-white/10" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-white/10" />
                  <div className="h-2 w-1/4 animate-pulse rounded bg-white/5" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        ) : tab === "friends" ? (
          filteredFriends.length === 0 ? (
            <div className="py-10 text-center">
              <div className="mb-4 flex justify-center">
                <span className="hud-chip">Squad // Empty</span>
              </div>
              <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.03]">
                <IconUsers className="h-5 w-5 text-zinc-400" />
              </div>
              <p className="text-sm text-zinc-300">No friends yet</p>
              <p className="mt-1 text-xs text-zinc-500">
                Send a request above or accept incoming ones.
              </p>
            </div>
          ) : (
            <motion.ul
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="space-y-2"
            >
              {filteredFriends.map((row) => {
                const peerId = otherUserId(row);
                const peer = otherUser(row);
                const peerName = peer?.name || `User ${peerId}`;
                const peerAvatar = avatarFromProfile(peer?.profile);
                return (
                  <motion.li
                    key={row.id}
                    variants={itemVariants}
                    className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 transition hover:border-white/10"
                  >
                    <Avatar
                      src={peerAvatar}
                      name={peerName}
                      size="md"
                      square
                    />
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/users/${peerId}`}
                        className="block truncate text-sm font-medium text-zinc-100 transition hover:text-violet-300"
                      >
                        {peerName}
                      </Link>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                        ID #{peerId} &middot; {row.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          report({ userId: peerId, label: peerName })
                        }
                        className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-300"
                        title="Report player"
                      >
                        <IconFlag className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRemoveTarget({ ...row, peerName })}
                        className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-300"
                        title="Remove friend"
                      >
                        <IconTrash className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          window.location.assign(`/chat`);
                        }}
                        className="btn-ghost text-xs"
                      >
                        <IconCrosshair className="h-3.5 w-3.5" />
                        Message
                      </button>
                    </div>
                  </motion.li>
                );
              })}
            </motion.ul>
          )
        ) : pending.length === 0 ? (
          <div className="py-10 text-center">
            <div className="mb-4 flex justify-center">
              <span className="hud-chip">Inbox // Clear</span>
            </div>
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.03]">
              <IconUsers className="h-5 w-5 text-zinc-400" />
            </div>
            <p className="text-sm text-zinc-300">No pending requests</p>
            <p className="mt-1 text-xs text-zinc-500">
              You&rsquo;re all caught up.
            </p>
          </div>
        ) : (
          <motion.ul
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="space-y-2"
          >
            {pending.map((row) => {
              const fromId = Number(row.sender_id);
              const sender = row.sender;
              const senderName = sender?.name || `User ${fromId}`;
              const senderAvatar = avatarFromProfile(sender?.profile);
              const busy = respondingId === row.id;
              return (
                <motion.li
                  key={row.id}
                  variants={itemVariants}
                  className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 transition hover:border-white/10"
                >
                  <Avatar
                    src={senderAvatar}
                    name={senderName}
                    size="md"
                    square
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/users/${fromId}`}
                      className="block truncate text-sm font-medium text-zinc-100 transition hover:text-violet-300"
                    >
                      {senderName}
                    </Link>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                      Wants to be friends &middot; ID #{fromId}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => respond(row.id, "rejected")}
                      disabled={busy}
                      className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-200 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => respond(row.id, "accepted")}
                      disabled={busy}
                      className="btn-primary text-xs disabled:opacity-50"
                    >
                      {busy ? "…" : "Accept"}
                    </button>
                  </div>
                </motion.li>
              );
            })}
          </motion.ul>
        )}
      </section>

      <ConfirmModal
        isOpen={!!removeTarget}
        onClose={() => !removing && setRemoveTarget(null)}
        onConfirm={confirmRemove}
        busy={removing}
        title="Remove friend"
        message={
          removeTarget
            ? `Remove ${removeTarget.peerName} from your friends? You can always send a new request later.`
            : "Remove this friend?"
        }
        confirmLabel="Remove friend"
      />
    </div>
  );
}
