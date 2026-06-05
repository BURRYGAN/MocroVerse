import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { getCachedAvatar, getUser, hasRole } from "../utils/auth";
import useBadgeStore from "../store/badgeStore";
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
  IconSparkle,
  IconStream,
  IconTrophy,
  IconUser,
  IconUsers,
} from "./Icon";

const SECTIONS = [
  {
    label: "Play",
    items: [
      { labelKey: "nav.discover", path: "/discover", icon: IconSparkle, badge: "NEW" },
      { labelKey: "nav.home", path: "/", icon: IconHome },
      { labelKey: "nav.tournaments", path: "/tournaments", icon: IconTrophy, badge: "NEW" },
      { labelKey: "nav.lfg", path: "/lfg", icon: IconCrosshair },
      { labelKey: "nav.map", path: "/map", icon: IconMap },
    ],
  },
  {
    label: "Social",
    items: [
      {
        labelKey: "nav.friends",
        path: "/friends",
        icon: IconUsers,
        countKey: "pendingFriendRequests",
        tone: "violet",
      },
      {
        labelKey: "nav.chat",
        path: "/chat",
        icon: IconChat,
        countKey: "unreadMessages",
        tone: "rose",
      },
      {
        labelKey: "nav.notifications",
        path: "/notifications",
        icon: IconBell,
        countKey: "unreadNotifications",
        tone: "rose",
      },
      { labelKey: "nav.reels", path: "/reels", icon: IconReel },
      { labelKey: "nav.streamers", path: "/streamer", icon: IconStream },
    ],
  },
  {
    label: "You",
    items: [
      { labelKey: "nav.profile", path: "/profile", icon: IconUser },
      { labelKey: "nav.stats", path: "/stats", icon: IconChart },
    ],
  },
];

const COUNT_TONES = {
  rose: "bg-rose-500 text-white",
  violet: "bg-violet-500 text-white",
};

/** Numeric activity badge — caps display at 99+, renders nothing at zero. */
function CountBadge({ count, tone }) {
  if (!count) return null;
  return (
    <span
      className={`grid h-5 min-w-[1.25rem] place-items-center rounded-full px-1.5 text-[10px] font-bold leading-none ${
        COUNT_TONES[tone] || COUNT_TONES.rose
      }`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

export default function Sidebar() {
  const { t } = useTranslation();
  const user = getUser();
  const showAdmin = hasRole("admin", "moderator");
  const [avatarUrl, setAvatarUrl] = useState(() => getCachedAvatar());
  const counts = {
    unreadMessages: useBadgeStore((s) => s.unreadMessages),
    unreadNotifications: useBadgeStore((s) => s.unreadNotifications),
    pendingFriendRequests: useBadgeStore((s) => s.pendingFriendRequests),
  };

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
                    `nav-item-flow group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? "text-white"
                        : "text-zinc-300 hover:bg-white/[0.04] hover:text-white"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.div
                          layoutId="sidebarActive"
                          className="pointer-events-none absolute inset-0 rounded-xl border border-purple-500/40 bg-purple-500/20"
                          transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        />
                      )}
                      <span
                        className={`grid h-7 w-7 place-items-center rounded-lg border transition ${
                          isActive
                            ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-200"
                            : "border-white/10 bg-white/[0.03] text-zinc-300 group-hover:border-white/20 group-hover:text-white"
                        }`}
                      >
                        <link.icon className="h-4 w-4" />
                      </span>
                      <span className="nav-label flex-1 truncate">
                        {t(link.labelKey)}
                      </span>
                      {link.countKey && (
                        <CountBadge
                          count={counts[link.countKey]}
                          tone={link.tone}
                        />
                      )}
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
                `nav-item-flow group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "active bg-amber-500/15 text-amber-200 ring-1 ring-inset ring-amber-500/30"
                    : "text-zinc-300 hover:bg-white/[0.04] hover:text-white"
                }`
              }
            >
              <span className="grid h-7 w-7 place-items-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-300">
                <IconShield className="h-4 w-4" />
              </span>
              <span className="nav-label flex-1 truncate">{t("nav.admin")}</span>
            </NavLink>
          </div>
        )}
      </nav>
    </aside>
  );
}
