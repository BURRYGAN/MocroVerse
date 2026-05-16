import { useState } from "react";

const SIZES = {
  xs: "h-6 w-6 text-[9px]",
  sm: "h-8 w-8 text-[10px]",
  md: "h-10 w-10 text-xs",
  lg: "h-12 w-12 text-sm",
  xl: "h-20 w-20 text-base",
  "2xl": "h-28 w-28 text-xl",
};

function initials(label) {
  const s = String(label || "?").trim();
  if (!s) return "?";
  const parts = s.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Avatar({
  src,
  name,
  size = "md",
  active = false,
  ring = false,
  square = false,
  className = "",
}) {
  const [broken, setBroken] = useState(false);
  const sizeCls = SIZES[size] || SIZES.md;
  const shape = square ? "rounded-xl" : "rounded-full";
  const usable = src && !broken;

  return (
    <span className={`relative inline-block shrink-0 ${className}`}>
      {ring && (
        <span
          className={`absolute -inset-0.5 ${shape} bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500 opacity-60 blur-[2px]`}
        />
      )}
      <span
        className={`relative grid ${sizeCls} ${shape} place-items-center overflow-hidden bg-gradient-to-br from-violet-600 to-cyan-500 font-extrabold text-white shadow-inner shadow-black/30 ring-1 ring-inset ring-white/10`}
      >
        {usable ? (
          <img
            src={src}
            alt={name || ""}
            onError={() => setBroken(true)}
            className="h-full w-full object-cover"
            draggable={false}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="tracking-wider">{initials(name)}</span>
        )}
      </span>
      {active && (
        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-ink-900" />
      )}
    </span>
  );
}
