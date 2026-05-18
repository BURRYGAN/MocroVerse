import { useEffect, useState } from "react";
import { GiphyFetch } from "@giphy/js-fetch-api";

// Key is build-time env. Without it the picker degrades gracefully rather
// than crashing the Chat page.
const GIPHY_KEY = import.meta.env.VITE_GIPHY_API_KEY || "";
const gf = GIPHY_KEY ? new GiphyFetch(GIPHY_KEY) : null;

export default function GifPicker({ onSelect }) {
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("gaming");
  const [gifs, setGifs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!gf) return undefined;
    let cancelled = false;
    // Deferred so the loading/error setState calls run in an async callback,
    // not synchronously in the effect body.
    const run = async () => {
      setLoading(true);
      setError("");
      try {
        const res = query
          ? await gf.search(query, { limit: 24 })
          : await gf.trending({ limit: 24, type: "gifs" });
        if (!cancelled) setGifs(Array.isArray(res.data) ? res.data : []);
      } catch {
        if (!cancelled) setError("Could not load GIFs — check the API key.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    const t = setTimeout(run, 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  if (!gf) {
    return (
      <div className="w-72 rounded-2xl border border-purple-500/30 bg-ink-900 p-4 text-xs leading-relaxed text-zinc-400 shadow-2xl">
        GIF search isn&rsquo;t configured. Add{" "}
        <code className="text-cyan-300">VITE_GIPHY_API_KEY</code> to the
        frontend <code className="text-cyan-300">.env</code> and restart the
        dev server.
      </div>
    );
  }

  return (
    <div className="w-72 overflow-hidden rounded-2xl border border-purple-500/30 bg-ink-900 shadow-2xl">
      <div className="border-b border-white/10 p-3">
        <input
          type="text"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              setQuery(term.trim());
            }
          }}
          placeholder="Search GIFs…"
          className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-purple-500/50"
        />
      </div>
      <div className="h-64 overflow-y-auto p-2">
        {loading ? (
          <p className="py-10 text-center text-xs text-zinc-500">Loading…</p>
        ) : error ? (
          <p className="py-10 text-center text-xs text-rose-300">{error}</p>
        ) : gifs.length === 0 ? (
          <p className="py-10 text-center text-xs text-zinc-500">
            No GIFs found.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {gifs.map((gif) => (
              <button
                key={gif.id}
                type="button"
                onClick={() => onSelect(gif.images.fixed_height.url)}
                className="overflow-hidden rounded-lg border border-white/10 transition hover:border-purple-500/60"
              >
                <img
                  src={
                    gif.images.fixed_width_small?.url ||
                    gif.images.fixed_height.url
                  }
                  alt={gif.title || "GIF"}
                  className="h-24 w-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="border-t border-white/10 py-1 text-center text-[10px] tracking-wider text-zinc-600">
        Powered by GIPHY
      </div>
    </div>
  );
}
