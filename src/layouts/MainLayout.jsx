import { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import PageTransition from "../components/PageTransition";
import { useTranslation } from "react-i18next";
import api from "../services/api";
import { getUser } from "../utils/auth";
import { avatarFromProfile } from "../utils/media";
import Avatar from "../components/Avatar";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import Toaster from "../components/Toast";
import Reporter from "../components/Reporter";
import BadgePoller from "../components/BadgePoller";
import MocroBot from "../components/MocroBot";
import LoginBackground from "../components/LoginBackground";
import { useTheme } from "../hooks/useTheme";
import {
  IconBell,
  IconCrosshair,
  IconReel,
  IconUsers,
} from "../components/Icon";

function RailCard({ icon, title, action, children }) {
  return (
    <section className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300">
            {icon}
          </span>
          <h3 className="section-heading text-zinc-300">{title}</h3>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function FriendRow({ row, selfId }) {
  // A friend row carries both users — show whichever one isn't me.
  const mine = Number(row.sender_id) === Number(selfId);
  const peer = mine ? row.receiver : row.sender;
  const peerId = mine ? row.receiver_id : row.sender_id;
  const name = peer?.name || `User #${peerId}`;
  return (
    <Link
      to={`/chat?peer=${peerId}`}
      className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-white/[0.04]"
    >
      <Avatar src={avatarFromProfile(peer?.profile)} name={name} size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-zinc-100">{name}</p>
        <p className="truncate text-[11px] text-zinc-500">Tap to open chat</p>
      </div>
    </Link>
  );
}

function NotificationRow({ notification }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-xl px-2 py-2 transition hover:bg-white/[0.04] ${
        notification.is_read ? "opacity-70" : ""
      }`}
    >
      <span className="mt-1 grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-cyan-300">
        <IconBell className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs text-zinc-100">
          {notification.message || notification.content || "New activity"}
        </p>
      </div>
      {!notification.is_read && (
        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-cyan-400" />
      )}
    </div>
  );
}

export default function MainLayout() {
  const { t } = useTranslation();
  const me = getUser();
  const location = useLocation();
  // The /discover 3D experience takes the whole screen — hide both rails.
  const isDiscover = location.pathname === "/discover";
  const { theme } = useTheme();
  const isLight = theme === "light";
  const [friends, setFriends] = useState([]);
  const [pending, setPending] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const load = useCallback(async () => {
    if (!me) return;
    const [friendsRes, pendingRes, notifRes] = await Promise.allSettled([
      api.get("/api/friends"),
      api.get("/api/friends/pending"),
      api.get("/api/notifications"),
    ]);
    if (friendsRes.status === "fulfilled")
      setFriends(Array.isArray(friendsRes.value.data) ? friendsRes.value.data : []);
    if (pendingRes.status === "fulfilled")
      setPending(Array.isArray(pendingRes.value.data) ? pendingRes.value.data : []);
    if (notifRes.status === "fulfilled")
      setNotifications(
        Array.isArray(notifRes.value.data) ? notifRes.value.data : []
      );
  }, [me]);

  useEffect(() => {
    const initial = setTimeout(load, 0);
    const id = setInterval(load, 60_000);
    return () => {
      clearTimeout(initial);
      clearInterval(id);
    };
  }, [load]);

  return (
    <div className="relative min-h-screen bg-app text-zinc-100">
      {/* Global spiral-galaxy backdrop — fixed inset-0 z-0. Skipped on
       *  /discover, which renders its own full-screen 3D scene. */}
      {!isDiscover && <LoginBackground />}
      <div
        className={`pointer-events-none fixed inset-0 bg-grid ambient-pulse ${
          isLight ? "opacity-[0.35]" : "opacity-[0.6]"
        }`}
      />
      {/* Faint CRT scanlines wash for the HUD feel. */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background: isLight
            ? "repeating-linear-gradient(to bottom, transparent, transparent 3px, rgba(15,23,42,0.012) 3px, rgba(15,23,42,0.012) 4px)"
            : "repeating-linear-gradient(to bottom, transparent, transparent 3px, rgba(168,85,247,0.015) 3px, rgba(168,85,247,0.015) 4px)",
        }}
      />
      {/* Cinematic vignette. Dark: black fade so the chrome reads as a
          console screen. Light: slate fade at much lower opacity so edges
          gently recede without turning into a black halo on the warm
          watercolor canvas. */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background: isLight
            ? "radial-gradient(ellipse 130% 90% at 50% 50%, transparent 60%, rgba(15,23,42,0.10) 100%)"
            : "radial-gradient(ellipse 130% 90% at 50% 50%, transparent 55%, rgba(0,0,0,0.55) 100%)",
        }}
      />
      <div className="pointer-events-none fixed -top-40 -left-32 h-96 w-96 rounded-full bg-violet-600/15 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-40 -right-32 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />

      <div className="relative z-10">
        <Navbar />

        <div className="flex w-full">
          {!isDiscover && <Sidebar />}

          <main
            className={`min-w-0 flex-1 ${
              isDiscover ? "w-full p-0" : "px-4 py-6 md:px-0"
            }`}
          >
            {isDiscover ? (
              // The 3D scene takes the page raw — a CSS `filter: blur` or
              // `transform` from PageTransition would blur the WebGL canvas
              // and reposition the `fixed`-positioned RocketLoader.
              <Outlet />
            ) : (
              <AnimatePresence mode="wait">
                <PageTransition key={location.pathname}>
                  <Outlet />
                </PageTransition>
              </AnimatePresence>
            )}
          </main>

          {!isDiscover && (
          <aside className="hidden w-80 shrink-0 py-6 xl:block">
            <div className="sticky top-[88px] space-y-4">
              <RailCard
                icon={<IconUsers className="h-3.5 w-3.5" />}
                title={t("home.squad")}
                action={
                  <Link
                    to="/friends"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-300 hover:text-cyan-200"
                  >
                    {t("home.manage")}
                  </Link>
                }
              >
                {friends.length === 0 ? (
                  <p className="px-2 py-2 text-xs text-zinc-500">
                    {t("friends.noFriends")}{" "}
                    <Link
                      to="/friends"
                      className="text-cyan-300 hover:text-cyan-200"
                    >
                      Add some.
                    </Link>
                  </p>
                ) : (
                  <div className="space-y-1">
                    {friends.slice(0, 4).map((row) => (
                      <FriendRow key={row.id} row={row} selfId={me?.id} />
                    ))}
                  </div>
                )}
              </RailCard>

              {pending.length > 0 && (
                <RailCard
                  icon={<IconUsers className="h-3.5 w-3.5" />}
                  title="Pending requests"
                  action={
                    <Link
                      to="/friends"
                      className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-300 hover:text-cyan-200"
                    >
                      Open
                    </Link>
                  }
                >
                  <p className="px-2 py-2 text-sm text-zinc-200">
                    {pending.length} pending friend request
                    {pending.length === 1 ? "" : "s"}.
                  </p>
                </RailCard>
              )}

              <RailCard
                icon={<IconBell className="h-3.5 w-3.5" />}
                title={t("home.inbox")}
                action={
                  <Link
                    to="/notifications"
                    className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-300 hover:text-cyan-200"
                  >
                    {t("home.viewAll")}
                  </Link>
                }
              >
                {notifications.length === 0 ? (
                  <p className="px-2 py-2 text-xs text-zinc-500">
                    {t("home.caughtUp")}
                  </p>
                ) : (
                  <div className="space-y-1">
                    {notifications.slice(0, 3).map((n) => (
                      <NotificationRow key={n.id} notification={n} />
                    ))}
                  </div>
                )}
              </RailCard>

              <div className="panel flex items-center gap-3 p-3 text-xs text-zinc-400">
                <IconCrosshair className="h-4 w-4 text-cyan-300" />
                <p>
                  Need teammates? Drop a party code on the{" "}
                  <Link to="/lfg" className="text-cyan-300 hover:text-cyan-200">
                    LFG board
                  </Link>
                  .
                </p>
              </div>

              <div className="panel flex items-center gap-3 p-3 text-xs text-zinc-400">
                <IconReel className="h-4 w-4 text-fuchsia-300" />
                <p>
                  Share a clip on{" "}
                  <Link to="/reels" className="text-fuchsia-300 hover:text-fuchsia-200">
                    Reels
                  </Link>
                  .
                </p>
              </div>
            </div>
          </aside>
          )}
        </div>

        <Toaster />
        <Reporter />
        <BadgePoller />
        <MocroBot />
      </div>
    </div>
  );
}
