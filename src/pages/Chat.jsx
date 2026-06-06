import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import api from "../services/api";
import echo, {
  getConnectionState,
  onConnectionState,
  reconnectEcho,
} from "../services/echo";
import { getCachedAvatar, getToken, getUser } from "../utils/auth";
import { avatarFromProfile } from "../utils/media";
import { report } from "../utils/report";
import useBadgeStore from "../store/badgeStore";
import EmojiPicker from "emoji-picker-react";
import Avatar from "../components/Avatar";
import GifPicker from "../components/GifPicker";
import {
  IconBolt,
  IconChat,
  IconChevron,
  IconFlag,
  IconRefresh,
  IconSearch,
  IconSend,
  IconSparkle,
} from "../components/Icon";

const CONNECTION_LABELS = {
  initialized: { text: "Starting", tone: "bg-zinc-500", muted: "text-zinc-400" },
  connecting: { text: "Connecting", tone: "bg-amber-400", muted: "text-amber-300" },
  connected: { text: "Online", tone: "bg-emerald-400", muted: "text-emerald-300" },
  unavailable: { text: "Reconnecting", tone: "bg-amber-400", muted: "text-amber-300" },
  failed: { text: "Connection failed", tone: "bg-red-500", muted: "text-red-300" },
  disconnected: { text: "Offline", tone: "bg-red-500", muted: "text-red-300" },
};

const MAX_MESSAGE_LEN = 2000;

function otherUserId(friend, selfId) {
  const a = Number(friend.sender_id);
  const b = Number(friend.receiver_id);
  return a === Number(selfId) ? b : a;
}

function formatTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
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

function formatDayLabel(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) return "Today";
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const wasYesterday =
    d.getFullYear() === yest.getFullYear() &&
    d.getMonth() === yest.getMonth() &&
    d.getDate() === yest.getDate();
  if (wasYesterday) return "Yesterday";
  return d.toLocaleDateString([], {
    day: "2-digit",
    month: "short",
    year: now.getFullYear() === d.getFullYear() ? undefined : "numeric",
  });
}

function groupMessagesByDay(messages) {
  const groups = [];
  let current = null;
  for (const m of messages) {
    const key = formatDayLabel(m.created_at);
    if (!current || current.label !== key) {
      current = { label: key, items: [] };
      groups.push(current);
    }
    current.items.push(m);
  }
  return groups;
}

function StatusPill({ state }) {
  const { t } = useTranslation();
  const info = CONNECTION_LABELS[state] || CONNECTION_LABELS.initialized;
  const pulsing = state === "connecting" || state === "unavailable";
  // Online/offline have translation keys; transient states fall back to English.
  const text =
    state === "connected"
      ? t("chat.online")
      : state === "disconnected"
      ? t("chat.offline")
      : info.text;
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium">
      <span className="relative flex h-2 w-2">
        {pulsing && (
          <span className={`absolute inline-flex h-full w-full rounded-full opacity-70 animate-ping ${info.tone}`} />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${info.tone}`} />
      </span>
      <span className={info.muted}>{text}</span>
    </span>
  );
}

function PendingDots() {
  return (
    <span className="inline-flex items-center gap-0.5">
      <span className="h-1 w-1 animate-pulse rounded-full bg-current" />
      <span className="h-1 w-1 animate-pulse rounded-full bg-current [animation-delay:120ms]" />
      <span className="h-1 w-1 animate-pulse rounded-full bg-current [animation-delay:240ms]" />
    </span>
  );
}

export default function Chat() {
  const { t } = useTranslation();
  // Auth is read from localStorage (token + cached user). The cached `user`
  // object can occasionally be missing even when a valid `token` exists
  // (e.g. opened in another browser, or `user` cleared independently).
  // So we hydrate from /api/me before deciding the visitor is logged out.
  const [currentUser, setCurrentUser] = useState(() => getUser());
  const [authChecked, setAuthChecked] = useState(() => !!getUser()?.id);

  const currentUserId = currentUser?.id ? Number(currentUser.id) : null;

  const META_KEY = currentUserId ? `chat:meta:${currentUserId}` : null;
  const ACTIVE_KEY = currentUserId ? `chat:active:${currentUserId}` : null;

  // Hydrate the authenticated user when a token exists but the cached user
  // object doesn't. Runs in a timer so React 19's set-state-in-effect rule
  // stays satisfied (the work is deferred out of the effect body).
  useEffect(() => {
    if (authChecked) return undefined;

    let cancelled = false;
    const hydrate = async () => {
      const token = getToken();
      if (!token) {
        // No token at all → genuinely logged out.
        if (!cancelled) setAuthChecked(true);
        return;
      }
      try {
        const res = await api.get("/api/me");
        if (!cancelled && res.data?.id) {
          localStorage.setItem("user", JSON.stringify(res.data));
          setCurrentUser(res.data);
        }
      } catch {
        // Invalid/expired token — the api 401 interceptor clears storage.
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    };

    const t = setTimeout(hydrate, 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [authChecked]);

  const [friends, setFriends] = useState([]);
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [friendsError, setFriendsError] = useState("");
  const [search, setSearch] = useState("");
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showGif, setShowGif] = useState(false);

  const [activePeerId, setActivePeerId] = useState(() => {
    if (!ACTIVE_KEY) return null;
    const raw = localStorage.getItem(ACTIVE_KEY);
    return raw ? Number(raw) : null;
  });

  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState("");

  const [messageText, setMessageText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const [connState, setConnState] = useState(
    () => getConnectionState?.() || "initialized"
  );

  const [convoMeta, setConvoMeta] = useState(() => {
    if (!META_KEY) return {};
    try {
      const raw = localStorage.getItem(META_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [atBottom, setAtBottom] = useState(true);
  const [newSinceScroll, setNewSinceScroll] = useState(0);
  const [myAvatar, setMyAvatar] = useState(() => getCachedAvatar());

  const setUnreadMessages = useBadgeStore((s) => s.setUnreadMessages);

  useEffect(() => {
    const onAvatar = (e) => setMyAvatar(e.detail || "");
    window.addEventListener("mv:avatar", onAvatar);
    return () => window.removeEventListener("mv:avatar", onAvatar);
  }, []);

  const activePeerRef = useRef(activePeerId);
  activePeerRef.current = activePeerId;
  const scrollRef = useRef(null);
  const bottomRef = useRef(null);
  const composerRef = useRef(null);

  useEffect(() => {
    if (!META_KEY) return;
    try {
      localStorage.setItem(META_KEY, JSON.stringify(convoMeta));
    } catch {
      /* ignore quota */
    }
  }, [META_KEY, convoMeta]);

  useEffect(() => {
    if (!ACTIVE_KEY) return;
    if (activePeerId) localStorage.setItem(ACTIVE_KEY, String(activePeerId));
    else localStorage.removeItem(ACTIVE_KEY);
  }, [ACTIVE_KEY, activePeerId]);

  useEffect(() => {
    const off = onConnectionState((state) => setConnState(state));
    return off;
  }, []);

  // Close the emoji / GIF pickers when clicking anywhere outside them.
  useEffect(() => {
    const onDown = (e) => {
      if (
        !e.target.closest(".emoji-picker-wrapper") &&
        !e.target.closest(".gif-picker-wrapper")
      ) {
        setShowEmoji(false);
        setShowGif(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  // Open a specific conversation when arrived at via /chat?peer=<id>
  // (e.g. clicking a squad member). Consumed once, then the param is cleared.
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const peer = searchParams.get("peer");
    if (!peer) return undefined;
    const id = Number(peer);
    const timer = setTimeout(() => {
      if (id) {
        setActivePeerId(id);
        setSidebarOpenMobile(false);
      }
      setSearchParams({}, { replace: true });
    }, 0);
    return () => clearTimeout(timer);
  }, [searchParams, setSearchParams]);

  const loadFriends = useCallback(async () => {
    if (!currentUserId) return;
    setFriendsLoading(true);
    setFriendsError("");
    try {
      const res = await api.get("/api/friends");
      const rows = Array.isArray(res.data) ? res.data : [];
      setFriends(rows);
      if (!activePeerRef.current && rows.length) {
        setActivePeerId(otherUserId(rows[0], currentUserId));
      }
    } catch (err) {
      setFriendsError(
        err?.response?.data?.message || "Could not load friends."
      );
    } finally {
      setFriendsLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    loadFriends();
  }, [loadFriends]);

  useEffect(() => {
    if (!currentUserId || !activePeerId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    setMessagesLoading(true);
    setMessagesError("");
    api
      .get(`/api/messages/${activePeerId}`)
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setMessages(list);
        const last = list[list.length - 1];
        if (last) {
          setConvoMeta((prev) => ({
            ...prev,
            [activePeerId]: {
              ...(prev[activePeerId] || {}),
              lastMessage: last.content || "",
              lastAt: last.created_at,
              unread: 0,
            },
          }));
        } else {
          setConvoMeta((prev) => ({
            ...prev,
            [activePeerId]: { ...(prev[activePeerId] || {}), unread: 0 },
          }));
        }
        // Reset scroll state
        setAtBottom(true);
        setNewSinceScroll(0);
        requestAnimationFrame(() => {
          bottomRef.current?.scrollIntoView({ block: "end" });
        });
        // Opening a conversation marks its messages seen server-side —
        // refresh the sidebar badge to match.
        api
          .get("/api/messages/unread-count", { cache: false })
          .then((countRes) => {
            if (!cancelled) setUnreadMessages(countRes.data?.count);
          })
          .catch(() => {
            /* badge is best-effort */
          });
      })
      .catch((err) => {
        if (cancelled) return;
        setMessagesError(
          err?.response?.data?.message || "Could not load conversation."
        );
      })
      .finally(() => {
        if (!cancelled) setMessagesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentUserId, activePeerId, setUnreadMessages]);

  useEffect(() => {
    if (!currentUserId) return;
    const channelName = `chat.${currentUserId}`;
    // Private channel — Echo will POST to /broadcasting/auth with the
    // Sanctum bearer token before subscribing.
    const channel = echo.private(channelName);

    const handler = (payload) => {
      // The Reverb event now carries a full broadcastWith() payload with
      // top-level keys. We keep `payload.message` as a back-compat fallback
      // for the previous Pusher shape.
      const msg = payload?.id ? payload : payload?.message;
      if (!msg) return;
      const senderId = Number(msg.sender_id);
      const peer = activePeerRef.current;

      if (senderId === peer) {
        setMessages((prev) => {
          if (msg.id && prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        setConvoMeta((prev) => ({
          ...prev,
          [peer]: {
            lastMessage: msg.content || "",
            lastAt: msg.created_at,
            unread: 0,
          },
        }));
      } else {
        setConvoMeta((prev) => {
          const prevEntry = prev[senderId] || { unread: 0 };
          return {
            ...prev,
            [senderId]: {
              lastMessage: msg.content || "",
              lastAt: msg.created_at,
              unread: (prevEntry.unread || 0) + 1,
            },
          };
        });
      }
    };

    channel.listen(".MessageSent", handler);

    return () => {
      try {
        channel.stopListening(".MessageSent", handler);
      } catch {
        /* noop */
      }
      echo.leave(`private-${channelName}`);
    };
  }, [currentUserId]);

  // Smart auto-scroll: only stick to bottom when user is already near it.
  useEffect(() => {
    if (atBottom) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      setNewSinceScroll(0);
    } else {
      const last = messages[messages.length - 1];
      if (last && Number(last.sender_id) !== currentUserId) {
        setNewSinceScroll((n) => n + 1);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const near = distance < 80;
    setAtBottom(near);
    if (near) setNewSinceScroll(0);
  };

  const jumpToLatest = () => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    setAtBottom(true);
    setNewSinceScroll(0);
  };

  // Auto-grow composer
  useEffect(() => {
    const el = composerRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [messageText]);

  const doSend = useCallback(
    async (content, type = "text") => {
      const peer = activePeerRef.current;
      if (!peer) return;
      const trimmed = content.trim();
      if (!trimmed) return;

      const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const optimistic = {
        id: tempId,
        sender_id: currentUserId,
        receiver_id: peer,
        content: trimmed,
        type,
        created_at: new Date().toISOString(),
        _status: "pending",
      };
      setMessages((prev) => [...prev, optimistic]);
      setSending(true);
      setSendError("");

      try {
        const res = await api.post("/api/messages", {
          receiver_id: Number(peer),
          content: trimmed,
          type,
        });
        const real = res.data?.data;
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...real, _status: "sent" } : m))
        );
        if (real) {
          setConvoMeta((prevMeta) => ({
            ...prevMeta,
            [peer]: {
              lastMessage:
                real.type === "gif" ? "🎬 GIF" : real.content || "",
              lastAt: real.created_at,
              unread: 0,
            },
          }));
        }
      } catch (err) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId ? { ...m, _status: "error" } : m
          )
        );
        setSendError(
          err?.response?.data?.message ||
            "Could not send message. Tap to retry."
        );
      } finally {
        setSending(false);
      }
    },
    [currentUserId]
  );

  const sendMessage = (e) => {
    e.preventDefault();
    if (!messageText.trim() || sending) return;
    const text = messageText.slice(0, MAX_MESSAGE_LEN);
    setMessageText("");
    doSend(text);
  };

  const retrySend = (failedMsg) => {
    setMessages((prev) => prev.filter((m) => m.id !== failedMsg.id));
    doSend(failedMsg.content, failedMsg.type || "text");
  };

  const handleGifSelect = (url) => {
    setShowGif(false);
    doSend(url, "gif");
  };

  const sortedFilteredFriends = useMemo(() => {
    const q = search.trim().toLowerCase();
    const enriched = friends.map((f) => {
      const peerId = otherUserId(f, currentUserId);
      const peer =
        Number(f.sender_id) === Number(currentUserId) ? f.receiver : f.sender;
      const label = peer?.name || `User ${peerId}`;
      const avatar = avatarFromProfile(peer?.profile);
      const meta = convoMeta[peerId] || {};
      return { friend: f, peerId, label, avatar, meta };
    });
    const filtered = q
      ? enriched.filter(
          ({ label, peerId }) =>
            label.toLowerCase().includes(q) || String(peerId).includes(q)
        )
      : enriched;
    filtered.sort((a, b) => {
      const ta = a.meta.lastAt ? new Date(a.meta.lastAt).getTime() : 0;
      const tb = b.meta.lastAt ? new Date(b.meta.lastAt).getTime() : 0;
      if (ta !== tb) return tb - ta;
      return a.label.localeCompare(b.label);
    });
    return filtered;
  }, [friends, convoMeta, search, currentUserId]);

  const totalUnread = useMemo(
    () =>
      Object.values(convoMeta).reduce(
        (acc, m) => acc + (m?.unread || 0),
        0
      ),
    [convoMeta]
  );

  const activeFriend = useMemo(
    () =>
      friends.find(
        (fr) => otherUserId(fr, currentUserId) === Number(activePeerId)
      ) || null,
    [friends, activePeerId, currentUserId]
  );

  const activeFriendPeer = useMemo(() => {
    if (!activeFriend) return null;
    return Number(activeFriend.sender_id) === Number(currentUserId)
      ? activeFriend.receiver
      : activeFriend.sender;
  }, [activeFriend, currentUserId]);

  const activeFriendLabel =
    activeFriendPeer?.name || (activePeerId ? `User ${activePeerId}` : "");
  const activeFriendAvatar = avatarFromProfile(activeFriendPeer?.profile);

  const groupedMessages = useMemo(
    () => groupMessagesByDay(messages),
    [messages]
  );

  const selectPeer = (peerId) => {
    setActivePeerId(peerId);
    setSidebarOpenMobile(false);
    // Clear unread proactively
    setConvoMeta((prev) => ({
      ...prev,
      [peerId]: { ...(prev[peerId] || {}), unread: 0 },
    }));
  };

  // Still verifying the session — show a spinner instead of flashing the
  // "Sign in to chat" message at a user who is actually logged in.
  if (!authChecked) {
    return (
      <div className="mx-auto max-w-md py-10">
        <div className="panel-strong p-8 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/[0.03]">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/15 border-t-cyan-400" />
          </div>
          <h2 className="display-font text-xl font-bold tracking-wide">
            Loading chat…
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Checking your session.
          </p>
        </div>
      </div>
    );
  }

  // Auth check is done and there is genuinely no logged-in user.
  if (!currentUserId) {
    return (
      <div className="mx-auto max-w-md py-10">
        <div className="panel-strong p-8 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/[0.03]">
            <IconChat className="h-5 w-5 text-zinc-400" />
          </div>
          <h2 className="display-font text-xl font-bold tracking-wide">
            Sign in to chat
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Please log in to access your conversations.
          </p>
        </div>
      </div>
    );
  }

  const showSidebarMobile = !activePeerId || sidebarOpenMobile;

  return (
    <div className="h-[calc(100vh-7rem)] w-full">
      <div className="grid h-full grid-cols-1 gap-4 md:grid-cols-[340px_1fr] md:gap-5">
        {/* Sidebar */}
        <aside
          className={`panel-strong flex h-full flex-col overflow-hidden ${
            showSidebarMobile ? "" : "hidden md:flex"
          }`}
        >
          <div className="border-b border-white/5 px-5 py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="display-font text-sm font-extrabold uppercase tracking-[0.16em]">
                  Chats
                </h2>
                {totalUnread > 0 && (
                  <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                    {totalUnread > 99 ? "99+" : totalUnread}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={loadFriends}
                className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:border-white/20 hover:text-white"
                title="Refresh"
              >
                <IconRefresh className={`h-3.5 w-3.5 ${friendsLoading ? "animate-spin" : ""}`} />
              </button>
            </div>

            <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2">
              <Avatar
                src={myAvatar}
                name={currentUser?.name}
                size="sm"
                active={connState === "connected"}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {currentUser?.name || `User ${currentUserId}`}
                </p>
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-cyan-300">
                  {(currentUser?.role || "player").toUpperCase()}
                </p>
              </div>
              <StatusPill state={connState} />
            </div>

            <div className="relative mt-3">
              <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("chat.searchConversations")}
                className="w-full rounded-xl border border-white/10 bg-ink-900/60 py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/10"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {friendsLoading && friends.length === 0 && (
              <div className="space-y-2 p-3">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5"
                  >
                    <div className="h-10 w-10 animate-pulse rounded-full bg-white/10" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-2/3 animate-pulse rounded bg-white/10" />
                      <div className="h-2 w-1/2 animate-pulse rounded bg-white/5" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {friendsError && (
              <div className="m-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {friendsError}
              </div>
            )}

            {!friendsLoading && !friendsError && friends.length === 0 && (
              <div className="px-5 py-8 text-center">
                <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.03]">
                  <IconChat className="h-5 w-5 text-zinc-500" />
                </div>
                <p className="text-sm text-zinc-300">
                  {t("chat.noConversations")}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {t("chat.addFriends")}
                </p>
              </div>
            )}

            {sortedFilteredFriends.length > 0 && (
              <ul className="px-2 py-2">
                {sortedFilteredFriends.map(({ friend, peerId, label, avatar, meta }) => {
                  const isActive = peerId === Number(activePeerId);
                  const hasPreview = !!meta.lastMessage;
                  return (
                    <li key={friend.id}>
                      <button
                        type="button"
                        onClick={() => selectPeer(peerId)}
                        className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                          isActive
                            ? "bg-gradient-to-r from-violet-600/20 via-fuchsia-500/5 to-transparent ring-1 ring-inset ring-cyan-500/30"
                            : "hover:bg-white/[0.04]"
                        }`}
                      >
                        <Avatar
                          src={avatar}
                          name={label}
                          ring={isActive}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`truncate text-sm ${
                                meta.unread ? "font-bold text-white" : "font-medium text-zinc-100"
                              }`}
                            >
                              {label}
                            </span>
                            {meta.lastAt && (
                              <span className="shrink-0 text-[10px] text-zinc-500">
                                {formatRelative(meta.lastAt)}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-2">
                            <span
                              className={`truncate text-[12px] ${
                                meta.unread
                                  ? "text-zinc-100"
                                  : hasPreview
                                  ? "text-zinc-500"
                                  : "text-zinc-600"
                              }`}
                            >
                              {hasPreview ? meta.lastMessage : `ID #${peerId}`}
                            </span>
                            {meta.unread ? (
                              <span className="grid h-4 min-w-[16px] shrink-0 place-items-center rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-1 text-[10px] font-bold text-white">
                                {meta.unread > 99 ? "99+" : meta.unread}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {!friendsLoading &&
              friends.length > 0 &&
              sortedFilteredFriends.length === 0 && (
                <div className="px-5 py-6 text-center text-xs text-zinc-500">
                  No matches for &ldquo;{search}&rdquo;.
                </div>
              )}
          </div>

          <div className="flex items-center justify-between border-t border-white/5 px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <IconBolt className="h-3.5 w-3.5 text-amber-300" />
              <span className="font-mono">Realtime</span>
            </span>
            {connState !== "connected" && (
              <button
                type="button"
                onClick={reconnectEcho}
                className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-zinc-200 transition hover:border-cyan-500/40 hover:text-cyan-300"
              >
                Reconnect
              </button>
            )}
          </div>
        </aside>

        {/* Conversation */}
        <section
          className={`panel-strong flex h-full flex-col overflow-hidden ${
            showSidebarMobile ? "hidden md:flex" : ""
          }`}
        >
          <header className="flex items-center justify-between gap-4 border-b border-white/5 px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpenMobile(true)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:border-white/20 md:hidden"
                title="Back"
              >
                <IconChevron className="h-4 w-4 rotate-180" />
              </button>
              {activePeerId ? (
                <>
                  <Avatar
                    src={activeFriendAvatar}
                    name={activeFriendLabel}
                    active={connState === "connected"}
                    ring
                  />
                  <div className="min-w-0">
                    <Link
                      to={`/users/${activePeerId}`}
                      className="block truncate display-font text-base font-bold tracking-wide transition hover:opacity-80"
                    >
                      <span className="holo-text">{activeFriendLabel}</span>
                    </Link>
                    <p className="truncate text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                      Direct message &middot; ID #{activePeerId}
                    </p>
                  </div>
                </>
              ) : (
                <div>
                  <h2 className="display-font text-base font-bold tracking-wide">
                    {t("chat.selectConversation")}
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Pick a contact from the list to start chatting.
                  </p>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {activePeerId && (
                <button
                  type="button"
                  onClick={() =>
                    report({
                      userId: Number(activePeerId),
                      label: activeFriendLabel,
                      context: "Chat",
                    })
                  }
                  className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-300"
                  title="Report player"
                >
                  <IconFlag className="h-4 w-4" />
                </button>
              )}
              <StatusPill state={connState} />
            </div>
          </header>

          <div className="relative flex-1 overflow-hidden">
            <div
              ref={scrollRef}
              onScroll={onScroll}
              className="absolute inset-0 space-y-4 overflow-y-auto px-5 py-5"
            >
              {messagesLoading && (
                <div className="space-y-3">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`flex ${i % 2 ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`h-10 animate-pulse rounded-2xl bg-white/[0.06] ${
                          i % 2 ? "w-1/3" : "w-1/2"
                        }`}
                      />
                    </div>
                  ))}
                </div>
              )}

              {messagesError && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  {messagesError}
                </div>
              )}

              {!messagesLoading &&
                !messagesError &&
                activePeerId &&
                messages.length === 0 && (
                  <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                    <div className="mb-3 grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/[0.03]">
                      <IconSparkle className="h-5 w-5 text-cyan-300" />
                    </div>
                    <p className="text-sm font-medium text-zinc-200">
                      Start the conversation
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Send the first message to {activeFriendLabel}.
                    </p>
                  </div>
                )}

              {groupedMessages.map((group) => (
                <div key={group.label} className="space-y-1">
                  <div className="my-3 flex items-center gap-3">
                    <div className="h-px flex-1 bg-white/[0.06]" />
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-400">
                      {group.label}
                    </span>
                    <div className="h-px flex-1 bg-white/[0.06]" />
                  </div>

                  {group.items.map((msg, idx) => {
                    const isMine = Number(msg.sender_id) === currentUserId;
                    const prev = group.items[idx - 1];
                    const next = group.items[idx + 1];
                    const continuesPrev =
                      prev && Number(prev.sender_id) === Number(msg.sender_id);
                    const continuesNext =
                      next && Number(next.sender_id) === Number(msg.sender_id);
                    const isPending = msg._status === "pending";
                    const isError = msg._status === "error";
                    const isGif = msg.type === "gif";
                    return (
                      <div
                        key={msg.id ?? `tmp-${idx}`}
                        className={`flex ${isMine ? "justify-end" : "justify-start"} ${
                          continuesPrev ? "mt-0.5" : "mt-2"
                        }`}
                      >
                        <div
                          className={`group/message flex max-w-[78%] flex-col ${
                            isMine ? "items-end" : "items-start"
                          }`}
                        >
                          <div
                            className={`rounded-2xl shadow-sm transition ${
                              isGif
                                ? "overflow-hidden p-1"
                                : "whitespace-pre-wrap break-words px-4 py-2.5 text-sm leading-relaxed"
                            } ${
                              isMine
                                ? isError
                                  ? "border border-rose-500/40 bg-rose-500/10 text-rose-100"
                                  : "bg-gradient-to-br from-violet-600 to-cyan-500 text-white"
                                : "border border-white/10 bg-white/[0.04] text-zinc-100"
                            } ${isPending ? "opacity-70" : ""} ${
                              isMine
                                ? continuesPrev
                                  ? "rounded-tr-md"
                                  : ""
                                : continuesPrev
                                ? "rounded-tl-md"
                                : ""
                            } ${
                              isMine
                                ? continuesNext
                                  ? "rounded-br-md"
                                  : ""
                                : continuesNext
                                ? "rounded-bl-md"
                                : ""
                            }`}
                          >
                            {isGif ? (
                              <img
                                src={msg.content}
                                alt="GIF"
                                loading="lazy"
                                onClick={() =>
                                  window.open(
                                    msg.content,
                                    "_blank",
                                    "noopener"
                                  )
                                }
                                className="max-h-[220px] max-w-[240px] cursor-pointer rounded-lg"
                              />
                            ) : (
                              msg.content
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-zinc-500">
                            <span className="opacity-0 transition group-hover/message:opacity-100">
                              {formatTime(msg.created_at)}
                            </span>
                            {isPending && (
                              <span className="inline-flex items-center gap-1 text-zinc-400">
                                <PendingDots /> sending
                              </span>
                            )}
                            {isError && (
                              <button
                                type="button"
                                onClick={() => retrySend(msg)}
                                className="font-medium text-rose-300 transition hover:text-rose-200"
                              >
                                Failed &middot; tap to retry
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}

              <div ref={bottomRef} />
            </div>

            {!atBottom && newSinceScroll > 0 && (
              <button
                type="button"
                onClick={jumpToLatest}
                className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-black/40 transition hover:opacity-95"
              >
                {newSinceScroll} new message{newSinceScroll > 1 ? "s" : ""} &middot;
                jump to latest
              </button>
            )}
          </div>

          {sendError && (
            <div className="mx-5 mb-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {sendError}
            </div>
          )}

          <form
            onSubmit={sendMessage}
            className="border-t border-white/5 bg-ink-950/40 px-4 py-3"
          >
            <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-ink-900/60 px-3 py-2 transition focus-within:border-cyan-500/50 focus-within:ring-2 focus-within:ring-cyan-500/10">
              <div className="emoji-picker-wrapper relative shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowEmoji((v) => !v);
                    setShowGif(false);
                  }}
                  disabled={!activePeerId}
                  className="grid h-9 w-9 place-items-center rounded-lg text-lg transition hover:bg-white/[0.06] disabled:opacity-40"
                  title="Emoji"
                >
                  😊
                </button>
                {showEmoji && (
                  <div className="absolute bottom-12 left-0 z-50">
                    <EmojiPicker
                      onEmojiClick={(emojiData) =>
                        setMessageText((prev) =>
                          (prev + emojiData.emoji).slice(0, MAX_MESSAGE_LEN)
                        )
                      }
                      theme="dark"
                      width={300}
                      height={380}
                      searchPlaceholder="Search emoji…"
                      previewConfig={{ showPreview: false }}
                      skinTonesDisabled
                    />
                  </div>
                )}
              </div>
              <div className="gif-picker-wrapper relative shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowGif((v) => !v);
                    setShowEmoji(false);
                  }}
                  disabled={!activePeerId}
                  className="grid h-9 w-9 place-items-center rounded-lg text-[11px] font-bold text-zinc-400 transition hover:bg-white/[0.06] hover:text-purple-300 disabled:opacity-40"
                  title="GIF"
                >
                  GIF
                </button>
                {showGif && (
                  <div className="absolute bottom-12 left-0 z-50">
                    <GifPicker onSelect={handleGifSelect} />
                  </div>
                )}
              </div>
              <textarea
                ref={composerRef}
                rows={1}
                value={messageText}
                onChange={(e) =>
                  setMessageText(e.target.value.slice(0, MAX_MESSAGE_LEN))
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(e);
                  }
                }}
                disabled={!activePeerId}
                placeholder={
                  activePeerId
                    ? `Message ${activeFriendLabel}`
                    : "Pick a conversation to start chatting"
                }
                className="flex-1 resize-none bg-transparent py-2 text-sm leading-relaxed outline-none placeholder:text-zinc-500 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!activePeerId || !messageText.trim()}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-[0_0_20px_rgba(124,58,237,0.35)] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                title="Send"
              >
                <IconSend className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-zinc-500">
              <span>
                <span className="kbd">Enter</span> to send,
                <span className="kbd ml-1">Shift</span> +
                <span className="kbd ml-1">Enter</span> for new line
              </span>
              <span className="font-mono">
                {messageText.length}/{MAX_MESSAGE_LEN}
              </span>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
