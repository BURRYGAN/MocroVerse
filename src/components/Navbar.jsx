import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { getCachedAvatar, getUser, logoutUser } from "../utils/auth";
import { useTheme } from "../hooks/useTheme";
import useBadgeStore from "../store/badgeStore";
import logo from "../assets/mocroverse_icon.svg";
import Avatar from "./Avatar";
import LanguageSwitcher from "./LanguageSwitcher";
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from "framer-motion";
import {
  IconBell,
  IconLogout,
  IconMoon,
  IconSearch,
  IconSun,
  IconUser,
} from "./Icon";

/** Real-time HUD clock — drops a sci-fi terminal feel into the top bar. */
function HUDClock() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const pad = (n) => String(n).padStart(2, "0");
  const hh = pad(time.getHours());
  const mm = pad(time.getMinutes());
  const ss = pad(time.getSeconds());
  return (
    <div
      className="hidden items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] tabular-nums text-cyan-300 lg:flex"
      title="System time"
    >
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400/60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300" />
      </span>
      <span className="font-bold">{hh}:{mm}</span>
      <span className="text-cyan-300/55">:{ss}</span>
    </div>
  );
}

export default function Navbar() {
  const navigate = useNavigate();
  const user = getUser();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const [avatarUrl, setAvatarUrl] = useState(() => getCachedAvatar());
  const menuRef = useRef(null);
  const createRef = useRef(null);
  const searchRef = useRef(null);

  const quickCreateOptions = [
    { icon: "🎬", label: "Upload Clip", path: "/reels?create=true" },
    { icon: "🎯", label: "Create LFG Post", path: "/lfg?create=true" },
    { icon: "🏆", label: "Create Tournament", path: "/tournaments?create=true" },
  ];

  // Unread count is owned by the shared badge store (kept fresh by BadgePoller).
  const unread = useBadgeStore((s) => s.unreadNotifications);

  useEffect(() => {
    const onAvatar = (e) => setAvatarUrl(e.detail || "");
    window.addEventListener("mv:avatar", onAvatar);
    return () => window.removeEventListener("mv:avatar", onAvatar);
  }, []);

  const handleLogout = async () => {
    try {
      await api.post("/api/logout");
    } catch {
      // ignore
    }
    logoutUser();
    navigate("/auth");
  };

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
      if (createRef.current && !createRef.current.contains(e.target)) {
        setCreateOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Poll the online-friends count every 60s for the navbar pill.
  useEffect(() => {
    let active = true;
    const fetchCount = async () => {
      try {
        const res = await api.get("/api/friends/online-count", {
          cache: false,
        });
        if (active) setOnlineCount(res.data?.online_count || 0);
      } catch {
        /* best-effort — keep the previous count */
      }
    };
    fetchCount();
    const interval = setInterval(fetchCount, 60000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const roleLabel = (user?.role || "player").toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/80 backdrop-blur-xl">
      <div className="flex h-16 w-full items-center justify-between gap-4 px-4 md:px-6">
        <Link to="/" className="flex items-center gap-3">
          <img src={logo} alt="MocroVerse" className="h-14 w-14" />
          <div className="hidden sm:flex flex-col justify-center">
            <h1 className="display-font text-lg font-extrabold tracking-wider">
              <span className="holo-text">MOCROVERSE</span>
            </h1>
            <p className="-mt-0.5 text-[10px] font-medium uppercase tracking-[0.22em] text-zinc-500">
              Moroccan Gaming Network
            </p>
          </div>
        </Link>

        <div className="relative hidden flex-1 max-w-xl md:block">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            ref={searchRef}
            type="text"
            placeholder="Search players, tournaments, clips…"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pl-9 pr-14 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-cyan-500/50 focus:bg-white/[0.06] focus:ring-2 focus:ring-cyan-500/10"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
            <span className="kbd">/</span>
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <HUDClock />
          <LanguageSwitcher compact={true} />

          {/* Quick create */}
          <div className="relative" ref={createRef}>
            <button
              type="button"
              onClick={() => setCreateOpen((v) => !v)}
              className="btn-neon flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-purple-500 to-cyan-500 text-lg font-black text-white transition-all duration-200 hover:scale-110 hover:opacity-90"
              title="Quick create"
              aria-label="Quick create"
            >
              +
            </button>
            {createOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-purple-500/30 bg-gray-900 shadow-2xl shadow-purple-500/10">
                {quickCreateOptions.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setCreateOpen(false);
                      navigate(opt.path);
                    }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-sm text-gray-300 transition-all hover:bg-purple-500/10 hover:text-white"
                  >
                    <span className="text-xl">{opt.icon}</span>
                    <span className="font-medium">{opt.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Online friends indicator */}
          <div className="flex cursor-default items-center gap-1.5 rounded-full border border-gray-700 bg-gray-800 px-3 py-1.5 transition-all hover:border-green-500/50">
            <div className="relative flex items-center justify-center">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              {onlineCount > 0 && (
                <div className="absolute h-2 w-2 animate-ping rounded-full bg-green-500" />
              )}
            </div>
            <span className="text-xs font-bold text-gray-300">{onlineCount}</span>
            <span className="hidden text-xs text-gray-500 md:block">online</span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle colour theme"
          >
            {theme === "dark" ? (
              <IconSun className="h-4 w-4" />
            ) : (
              <IconMoon className="h-4 w-4" />
            )}
          </button>

          <Link
            to="/notifications"
            className="relative grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
            title="Notifications"
          >
            <IconBell className="h-4 w-4" />
            <AnimatePresence>
              {unread > 0 && (
                <motion.span
                  key={unread}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 15 }}
                  className="absolute right-1.5 top-1.5 grid h-4 min-w-[16px] place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white"
                >
                  {unread > 99 ? "99+" : unread}
                </motion.span>
              )}
            </AnimatePresence>
          </Link>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] py-1.5 pl-1.5 pr-3 transition hover:border-white/20 hover:bg-white/[0.06]"
            >
              <Avatar
                src={avatarUrl}
                name={user?.name}
                size="sm"
                active
              />
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold leading-none">
                  {user?.name || "Player"}
                </p>
                <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.18em] text-cyan-300">
                  {roleLabel}
                </p>
              </div>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-white/10 bg-ink-900/95 shadow-xl backdrop-blur-xl">
                <div className="border-b border-white/5 px-4 py-3">
                  <p className="text-sm font-semibold">{user?.name || "Player"}</p>
                  <p className="text-[11px] text-zinc-500">
                    {user?.email || "—"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate("/profile");
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-zinc-200 transition hover:bg-white/[0.04]"
                >
                  <IconUser className="h-4 w-4 text-zinc-400" />
                  My Profile
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 border-t border-white/5 px-4 py-2.5 text-left text-sm text-rose-300 transition hover:bg-rose-500/10"
                >
                  <IconLogout className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
