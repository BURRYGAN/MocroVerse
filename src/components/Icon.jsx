const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

function make(path) {
  return function Icon(props) {
    return (
      <svg {...base} {...props}>
        {path}
      </svg>
    );
  };
}

export const IconHome = make(
  <>
    <path d="M3 11.5 12 4l9 7.5" />
    <path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9" />
  </>
);

export const IconUser = make(
  <>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </>
);

export const IconUsers = make(
  <>
    <circle cx="9" cy="9" r="3.5" />
    <path d="M2.5 20c1-3.5 3.6-5 6.5-5s5.5 1.5 6.5 5" />
    <circle cx="17" cy="8" r="2.8" />
    <path d="M15 14.2c2-.4 4 .4 5.5 2" />
  </>
);

export const IconChat = make(
  <path d="M21 12c0 4.4-4 8-9 8-1.3 0-2.5-.2-3.6-.6L3 21l1.6-4.5C3.6 15.3 3 13.7 3 12c0-4.4 4-8 9-8s9 3.6 9 8Z" />
);

export const IconBell = make(
  <>
    <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 8H4c0-2 2-3 2-8Z" />
    <path d="M10 20a2 2 0 0 0 4 0" />
  </>
);

export const IconReel = make(
  <>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" />
  </>
);

export const IconTrophy = make(
  <>
    <path d="M8 4h8v4a4 4 0 0 1-8 0z" />
    <path d="M4 5h4v3a3 3 0 0 1-3 3H4z" />
    <path d="M20 5h-4v3a3 3 0 0 0 3 3h1z" />
    <path d="M9 14h6l-1 4h-4z" />
    <path d="M8 21h8" />
  </>
);

export const IconCrosshair = make(
  <>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
  </>
);

export const IconStream = make(
  <>
    <path d="M4 8c2-3 6-5 8-5s6 2 8 5" />
    <path d="M6 11c1.5-2 4-3 6-3s4.5 1 6 3" />
    <circle cx="12" cy="15" r="2" />
  </>
);

export const IconMap = make(
  <>
    <path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z" />
    <path d="M9 4v16M15 6v16" />
  </>
);

export const IconChart = make(
  <>
    <path d="M4 20V8M10 20v-7M16 20V4M22 20H2" />
  </>
);

export const IconShield = make(
  <>
    <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
    <path d="m9 12 2 2 4-4" />
  </>
);

export const IconSearch = make(
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </>
);

export const IconSend = make(
  <path
    d="M3.4 20.4 21.6 12 3.4 3.6l-.1 6.7 12.6 1.7-12.6 1.7z"
    fill="currentColor"
    stroke="none"
  />
);

export const IconRefresh = make(
  <>
    <path d="M3 12a9 9 0 0 1 15.5-6.3L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-15.5 6.3L3 16" />
    <path d="M3 21v-5h5" />
  </>
);

export const IconLogout = make(
  <>
    <path d="M15 12H3" />
    <path d="m7 8-4 4 4 4" />
    <path d="M11 4h7a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-7" />
  </>
);

export const IconBolt = make(
  <path d="M13 2 4 14h6l-1 8 9-12h-6z" />
);

export const IconCoin = make(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M9 9h4.5a2.5 2.5 0 0 1 0 5H9" />
    <path d="M9 14h5a2 2 0 1 1 0 4H9" />
  </>
);

export const IconPlus = make(
  <>
    <path d="M12 5v14M5 12h14" />
  </>
);

export const IconCamera = make(
  <>
    <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
    <circle cx="12" cy="13" r="3.5" />
  </>
);

export const IconImage = make(
  <>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="m4 18 5-5 4 4 3-3 4 4" />
  </>
);

export const IconVideo = make(
  <>
    <rect x="3" y="6" width="13" height="12" rx="2" />
    <path d="m22 7-6 4 6 4z" />
  </>
);

export const IconClip = make(
  <>
    <path d="M9 14a4 4 0 0 1 0-6l4-4a4 4 0 1 1 6 6l-2 2" />
    <path d="M15 10a4 4 0 0 1 0 6l-4 4a4 4 0 1 1-6-6l2-2" />
  </>
);

export const IconHeart = make(
  <path d="M12 21s-7-4.5-9.5-9A5 5 0 0 1 12 6a5 5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z" />
);

export const IconComment = make(
  <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 21 12z" />
);

export const IconShare = make(
  <>
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="6" r="2.5" />
    <circle cx="18" cy="18" r="2.5" />
    <path d="m8 11 8-4M8 13l8 4" />
  </>
);

export const IconChevron = make(<path d="m9 6 6 6-6 6" />);

export const IconLive = make(
  <>
    <circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" />
    <path d="M6 6a8 8 0 0 0 0 12M18 6a8 8 0 0 1 0 12" />
  </>
);

export const IconSparkle = make(
  <>
    <path d="M12 3v5M12 16v5M3 12h5M16 12h5" />
    <path d="m6 6 3 3M15 15l3 3M18 6l-3 3M9 15l-3 3" />
  </>
);

export const IconSun = make(
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" />
  </>
);

export const IconMoon = make(
  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
);

export const IconClose = make(
  <>
    <path d="M6 6l12 12M18 6L6 18" />
  </>
);

export const IconUpload = make(
  <>
    <path d="M12 16V4" />
    <path d="m7 9 5-5 5 5" />
    <path d="M5 20h14" />
  </>
);

export const IconVolumeOn = make(
  <>
    <path d="M4 10v4h4l5 4V6L8 10z" />
    <path d="M16 9a4 4 0 0 1 0 6" />
    <path d="M19 6a8 8 0 0 1 0 12" />
  </>
);

export const IconVolumeOff = make(
  <>
    <path d="M4 10v4h4l5 4V6L8 10z" />
    <path d="m16 9 5 6M21 9l-5 6" />
  </>
);

export const IconPlay = make(
  <path d="M8 5v14l11-7z" fill="currentColor" stroke="none" />
);

export const IconPause = make(
  <>
    <rect x="7" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none" />
    <rect x="13.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none" />
  </>
);

export const IconCopy = make(
  <>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </>
);

export const IconLock = make(
  <>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </>
);

export const IconDice = make(
  <>
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <circle cx="8" cy="8" r="1.2" fill="currentColor" />
    <circle cx="16" cy="8" r="1.2" fill="currentColor" />
    <circle cx="8" cy="16" r="1.2" fill="currentColor" />
    <circle cx="16" cy="16" r="1.2" fill="currentColor" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
  </>
);

export const IconCheck = make(<path d="m5 13 4 4 10-10" />);

export const IconWarning = make(
  <>
    <path d="M10.3 3.3 2.7 17a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 3.3a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9v5" />
    <path d="M12 17.5h.01" />
  </>
);

export const IconBookmark = make(
  <path d="M6 4h12v17l-6-4-6 4z" />
);

export const IconKebab = make(
  <>
    <circle cx="12" cy="5" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="12" cy="19" r="1.4" fill="currentColor" stroke="none" />
  </>
);

export const IconExpand = make(
  <>
    <path d="M4 9V5h4" />
    <path d="M20 9V5h-4" />
    <path d="M4 15v4h4" />
    <path d="M20 15v4h-4" />
  </>
);

export const IconFlag = make(
  <>
    <path d="M5 21V4" />
    <path d="M5 4h11l-2 4 2 4H5" />
  </>
);

export const IconLink = make(
  <>
    <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 1 0-5.66-5.66l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 1 0 5.66 5.66l1-1" />
  </>
);

export const IconScroll = make(
  <>
    <path d="M12 4v12" />
    <path d="m6 10 6 6 6-6" />
    <path d="M5 20h14" />
  </>
);

export const IconTrash = make(
  <>
    <path d="M3 6h18" />
    <path d="m6 6 1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </>
);
