import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { getCachedAvatar, getUser, hasRole } from "../utils/auth";
import Avatar from "./Avatar";
import {
  IconBell,
  IconChart,
  IconChat,
  IconCrosshair,
  IconHome,
  IconMap,
  IconReel,
  IconShield,
  IconStream,
  IconTrophy,
  IconUser,
  IconUsers,
} from "./Icon";

const SECTIONS = [
  {
    label: "Play",
    items: [
      { name: "Home", path: "/", icon: IconHome },
      { name: "Tournaments", path: "/tournaments", icon: IconTrophy, badge: "NEW" },
      { name: "Looking for Group", path: "/lfg", icon: IconCrosshair },
      { name: "Map Maroc", path: "/map", icon: IconMap },
    ],
  },
  {
    label: "Social",
    items: [
      { name: "Friends", path: "/friends", icon: IconUsers },
      { name: "Chat", path: "/chat", icon: IconChat },
      { name: "Notifications", path: "/notifications", icon: IconBell },
      { name: "Reels", path: "/reels", icon: IconReel },
      { name: "Streamers", path: "/streamer", icon: IconStream },
    ],
  },
  {
    label: "You",
    items: [
      { name: "Profile", path: "/profile", icon: IconUser },
      { name: "Stats", path: "/stats", icon: IconChart },
    ],
  },
];

export default function Sidebar() {
  const user = getUser();
  const showAdmin = hasRole("admin", "moderator");
  const [avatarUrl, setAvatarUrl] = useState(() => getCachedAvatar());

  useEffect(() => {
    const onAvatar = (e) => setAvatarUrl(e.detail || "");
    window.addEventListener("mv:avatar", onAvatar);
    return () => window.removeEventListener("mv:avatar", onAvatar);
  }, []);

  return (
    <aside className="sticky top-16 hidden h-[calc(100vh-64px)] w-64 shrink-0 border-r border-white/5 bg-ink-950/40 px-3 py-5 md:block">
      <div className="mb-5 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
        <div className="flex items-center gap-3">
          <Avatar src={avatarUrl} name={user?.name} size="md" active square />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {user?.name || "Player"}
            </p>
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-cyan-300">
              {(user?.role || "player").toUpperCase()}
            </p>
          </div>
        </div>
      </div>

      <nav className="space-y-5">
        {SECTIONS.map((section) => (
          <div key={section.label}>
            <p className="section-heading mb-2 px-2">{section.label}</p>
            <div className="space-y-1">
              {section.items.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  end={link.path === "/"}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? "bg-gradient-to-r from-violet-600/20 via-fuchsia-500/10 to-transparent text-white ring-1 ring-inset ring-cyan-500/30"
                        : "text-zinc-300 hover:bg-white/[0.04] hover:text-white"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`grid h-7 w-7 place-items-center rounded-lg border transition ${
                          isActive
                            ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-200"
                            : "border-white/10 bg-white/[0.03] text-zinc-300 group-hover:border-white/20 group-hover:text-white"
                        }`}
                      >
                        <link.icon className="h-4 w-4" />
                      </span>
                      <span className="flex-1 truncate">{link.name}</span>
                      {link.badge && (
                        <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-300">
                          {link.badge}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}

        {showAdmin && (
          <div>
            <p className="section-heading mb-2 px-2">Staff</p>
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-amber-500/15 text-amber-200 ring-1 ring-inset ring-amber-500/30"
                    : "text-zinc-300 hover:bg-white/[0.04] hover:text-white"
                }`
              }
            >
              <span className="grid h-7 w-7 place-items-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-300">
                <IconShield className="h-4 w-4" />
              </span>
              <span className="flex-1 truncate">Admin Console</span>
            </NavLink>
          </div>
        )}
      </nav>
    </aside>
  );
}
