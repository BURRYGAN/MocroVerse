import { useCallback, useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import api from "../services/api";
import { resolveMediaUrl } from "../utils/media";
import {
  IconCrosshair,
  IconMap,
  IconRefresh,
  IconSparkle,
  IconTrophy,
  IconUsers,
} from "../components/Icon";

/* -------------------------------------------------------------------------- */
/*  PRIVACY                                                                    */
/*                                                                             */
/*  Coordinates are city centers only, never exact user location.              */
/*  We never read or store GPS / IP / device data — we only translate the      */
/*  `profiles.city` text the user typed into a fixed lat/lng below.            */
/* -------------------------------------------------------------------------- */
const MOROCCAN_CITIES = {
  Casablanca: [33.5731, -7.5898],
  Rabat: [34.0209, -6.8416],
  Marrakech: [31.6295, -7.9811],
  Fes: [34.0181, -5.0078],
  Tanger: [35.7595, -5.834],
  Tangier: [35.7595, -5.834],
  Agadir: [30.4278, -9.5981],
  Meknes: [33.8935, -5.5473],
  Oujda: [34.6867, -1.9114],
  Kenitra: [34.261, -6.5802],
  Tetouan: [35.5785, -5.3684],
  Safi: [32.2994, -9.2372],
  Mohammedia: [33.6861, -7.3833],
  "Beni Mellal": [32.3373, -6.3498],
  Nador: [35.1681, -2.9335],
  Sale: [34.0365, -6.8326],
  // Light extras with common spellings
  Salé: [34.0365, -6.8326],
  Fès: [34.0181, -5.0078],
};

const MOROCCO_CENTER = [31.7917, -7.0926];
const DEFAULT_ZOOM = 6;

function normalizeCity(raw) {
  if (!raw) return null;
  return String(raw).trim();
}

function lookupCityCoords(city) {
  if (!city) return null;
  if (MOROCCAN_CITIES[city]) return MOROCCAN_CITIES[city];
  // Case-insensitive fallback
  const key = Object.keys(MOROCCAN_CITIES).find(
    (k) => k.toLowerCase() === city.toLowerCase()
  );
  return key ? MOROCCAN_CITIES[key] : null;
}

/**
 * Deterministically offset two players in the same city so the markers don't
 * overlap exactly. Still well within the city footprint — a few hundred meters.
 */
function offsetFor(center, index, total) {
  if (!center || total <= 1 || index === 0) return center;
  const radius = 0.012 + (index % 3) * 0.004; // ~1.3km
  const angle = (index / total) * Math.PI * 2;
  return [center[0] + Math.cos(angle) * radius, center[1] + Math.sin(angle) * radius];
}

function initials(label) {
  const s = String(label || "?").trim();
  if (!s) return "?";
  const parts = s.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function makeIcon(gamer) {
  const avatar = resolveMediaUrl(gamer.avatar);
  const inner = avatar
    ? `<img src="${avatar}" alt="" loading="lazy" decoding="async" />`
    : `<span>${initials(gamer.pseudo)}</span>`;
  const online = gamer.is_online
    ? `<span class="mv-pin-online"></span>`
    : "";
  return L.divIcon({
    html: `
      <div class="mv-pin-wrap">
        <div class="mv-pin-pulse"></div>
        <div class="mv-pin">${inner}${online}</div>
        <div class="mv-pin-tail"></div>
      </div>
    `,
    className: "",
    iconSize: [38, 46],
    iconAnchor: [19, 46],
    popupAnchor: [0, -42],
  });
}

function gamesArray(s) {
  if (!s) return [];
  return String(s)
    .split(",")
    .map((g) => g.trim())
    .filter(Boolean);
}

function FilterPill({ id, current, setCurrent, children, count }) {
  const active = current === id;
  return (
    <button
      type="button"
      onClick={() => setCurrent(id)}
      className={`relative shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] transition ${
        active ? "text-white" : "text-zinc-500 hover:text-zinc-200"
      }`}
    >
      {active && (
        <span className="absolute inset-0 -z-0 rounded-xl bg-gradient-to-r from-violet-600/30 to-cyan-500/20 ring-1 ring-inset ring-cyan-500/30" />
      )}
      <span className="relative inline-flex items-center gap-2">
        {children}
        {typeof count === "number" && (
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
              active ? "bg-white/10 text-white" : "bg-white/[0.04] text-zinc-400"
            }`}
          >
            {count}
          </span>
        )}
      </span>
    </button>
  );
}

export default function MapPage() {
  const [gamers, setGamers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [gameFilter, setGameFilter] = useState("All");
  const [rankFilter, setRankFilter] = useState("All");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/map/gamers");
      setGamers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err?.response?.data?.message || "Could not load the map.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const games = useMemo(() => {
    const set = new Set();
    gamers.forEach((g) =>
      gamesArray(g.games).forEach((name) => set.add(name))
    );
    return ["All", ...Array.from(set).sort()];
  }, [gamers]);

  const ranks = useMemo(() => {
    const set = new Set();
    gamers.forEach((g) => g.rank && set.add(g.rank));
    return ["All", ...Array.from(set).sort()];
  }, [gamers]);

  const filtered = useMemo(() => {
    return gamers.filter((g) => {
      if (gameFilter !== "All") {
        const arr = gamesArray(g.games);
        if (!arr.some((x) => x.toLowerCase() === gameFilter.toLowerCase()))
          return false;
      }
      if (rankFilter !== "All") {
        if (String(g.rank || "").toLowerCase() !== rankFilter.toLowerCase())
          return false;
      }
      return true;
    });
  }, [gamers, gameFilter, rankFilter]);

  const markers = useMemo(() => {
    // Group filtered gamers by city so we can fan them out around the center.
    const byCity = new Map();
    for (const g of filtered) {
      const city = normalizeCity(g.city);
      if (!city) continue;
      const coords = lookupCityCoords(city);
      if (!coords) continue;
      if (!byCity.has(city)) byCity.set(city, { coords, list: [] });
      byCity.get(city).list.push(g);
    }
    const out = [];
    for (const { coords, list } of byCity.values()) {
      list.forEach((g, idx) => {
        out.push({
          gamer: g,
          position: offsetFor(coords, idx, list.length),
        });
      });
    }
    return out;
  }, [filtered]);

  const onlineCount = useMemo(
    () => filtered.filter((g) => g.is_online).length,
    [filtered]
  );

  return (
    <div className="-mx-4 -my-6 md:-mx-6">
      <div className="relative h-[calc(100vh-4rem)]">
        {/* Map */}
        <MapContainer
          center={MOROCCO_CENTER}
          zoom={DEFAULT_ZOOM}
          minZoom={5}
          maxZoom={16}
          scrollWheelZoom
          className="h-full w-full"
          attributionControl
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          {markers.map(({ gamer, position }) => (
            <Marker
              key={`${gamer.id}-${gamer.city}`}
              position={position}
              icon={makeIcon(gamer)}
            >
              <Popup>
                <PopupCard gamer={gamer} />
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        {/* Top overlay: hero + filters */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[1000] p-4">
          <div className="pointer-events-auto mx-auto max-w-6xl">
            <div className="panel-strong relative overflow-hidden p-4 md:p-5">
              <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.35]" />
              <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-violet-600/25 blur-3xl" />
              <div className="relative flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <span className="chip border-cyan-500/30 text-cyan-200">
                    <IconMap className="h-3 w-3" />
                    Map Maroc
                  </span>
                  <h1 className="display-font mt-2 text-xl font-extrabold tracking-wide md:text-2xl">
                    {loading ? "Loading map…" : (
                      <>
                        <span className="text-gradient">{filtered.length}</span>{" "}
                        gamer{filtered.length === 1 ? "" : "s"} on the map
                        {onlineCount > 0 && (
                          <span className="ml-2 text-xs font-medium normal-case tracking-normal text-emerald-300">
                            · {onlineCount} online
                          </span>
                        )}
                      </>
                    )}
                  </h1>
                  <p className="mt-0.5 text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                    City-center pins · No real GPS
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex max-w-[60vw] items-center gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.03] p-1 md:max-w-none">
                    {games.slice(0, 7).map((g) => (
                      <FilterPill
                        key={g}
                        id={g}
                        current={gameFilter}
                        setCurrent={setGameFilter}
                      >
                        {g === "All" ? "All games" : g}
                      </FilterPill>
                    ))}
                    {games.length > 7 && (
                      <select
                        value={gameFilter}
                        onChange={(e) => setGameFilter(e.target.value)}
                        className="rounded-xl border border-white/10 bg-ink-900/60 px-2 py-1.5 text-xs outline-none transition focus:border-cyan-500/40"
                      >
                        {games.map((g) => (
                          <option key={g} value={g}>
                            {g === "All" ? "All games" : g}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <select
                    value={rankFilter}
                    onChange={(e) => setRankFilter(e.target.value)}
                    className="rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2 text-xs outline-none transition focus:border-cyan-500/40"
                  >
                    {ranks.map((r) => (
                      <option key={r} value={r}>
                        {r === "All" ? "All ranks" : r}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={load}
                    className="grid h-8 w-8 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:border-white/20 hover:text-white"
                    title="Refresh"
                  >
                    <IconRefresh
                      className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                    />
                  </button>
                </div>
              </div>

              {error && (
                <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {error}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom-right privacy note */}
        <div className="pointer-events-none absolute bottom-6 right-3 z-[1000]">
          <div className="pointer-events-auto rounded-xl border border-white/10 bg-ink-950/80 px-3 py-2 text-[10px] uppercase tracking-[0.18em] text-zinc-400 backdrop-blur-md">
            <IconSparkle className="mr-1 inline h-3 w-3 text-cyan-300" />
            Coordinates are city centers only — never your real location.
          </div>
        </div>
      </div>
    </div>
  );
}

function PopupCard({ gamer }) {
  const avatar = resolveMediaUrl(gamer.avatar);
  const games = gamesArray(gamer.games);

  return (
    <div className="mv-popup w-[240px]">
      <div className="flex items-center gap-3">
        <div className="relative h-12 w-12 shrink-0">
          <div className="absolute -inset-0.5 rounded-full bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500 opacity-60 blur" />
          <div className="relative grid h-12 w-12 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-violet-600 to-cyan-500 text-xs font-bold text-white ring-1 ring-white/15">
            {avatar ? (
              <img
                src={avatar}
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            ) : (
              initials(gamer.pseudo)
            )}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-bold text-white">
              {gamer.pseudo || `User ${gamer.id}`}
            </span>
            {gamer.is_online && (
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
            <IconMap className="h-3 w-3 text-cyan-300" />
            {gamer.city}
            {gamer.is_online && (
              <span className="text-emerald-300">· online</span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1">
        {gamer.rank && (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
            <IconTrophy className="h-3 w-3" /> {gamer.rank}
          </span>
        )}
        {games.length === 0 ? (
          <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
            No games listed
          </span>
        ) : (
          games.map((g) => (
            <span
              key={g}
              className="inline-flex items-center gap-1 rounded-full border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 text-[10px] font-semibold text-violet-200"
            >
              <IconCrosshair className="h-3 w-3" /> {g}
            </span>
          ))
        )}
      </div>

      <div className="mt-3 flex items-center gap-1.5 border-t border-white/5 pt-2 text-[10px] uppercase tracking-[0.14em] text-zinc-500">
        <IconUsers className="h-3 w-3" /> ID #{gamer.id}
      </div>
    </div>
  );
}
