import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { getCachedAvatar, getUser, logoutUser } from "../utils/auth";
import { useTheme } from "../hooks/useTheme";
import logo from "../assets/logo.png";
import Avatar from "./Avatar";
import {
  IconBell,
  IconLogout,
  IconMoon,
  IconSearch,
  IconSun,
  IconUser,
} from "./Icon";

export default function Navbar() {
  const navigate = useNavigate();
  const user = getUser();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [avatarUrl, setAvatarUrl] = useState(() => getCachedAvatar());
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const onAvatar = (e) => setAvatarUrl(e.detail || "");
    window.addEventListener("mv:avatar", onAvatar);
    return () => window.removeEventListener("mv:avatar", onAvatar);
  }, []);

  const loadUnread = useCallback(async () => {
    try {
      const res = await api.get("/api/notifications");
      const list = Array.isArray(res.data) ? res.data : [];
      setUnread(list.filter((n) => !n.is_read).length);
    } catch {
      // Silent — Navbar is decorative for unread.
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    const initial = setTimeout(loadUnread, 0);
    const id = setInterval(loadUnread, 30_000);
    const onFocus = () => loadUnread();
    window.addEventListener("focus", onFocus);
    return () => {
      clearTimeout(initial);
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [loadUnread, user]);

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
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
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
          <div className="relative h-10 w-10 shrink-0">
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500 opacity-30 blur-md" />
            <div className="relative grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500">
              <img src={logo} alt="" className="h-7 w-7 drop-shadow" />
            </div>
          </div>
          <div className="hidden sm:block">
            <h1 className="display-font text-lg font-extrabold tracking-wider">
              MOCRO<span className="text-gradient">VERSE</span>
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
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 grid h-4 min-w-[16px] place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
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
