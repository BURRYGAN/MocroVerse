import { Link } from "react-router-dom";
import {
  IconReel,
  IconSparkle,
  IconStream,
  IconVideo,
} from "../components/Icon";

export default function Streamer() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="panel-strong relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-rose-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="relative">
          <span className="chip border-rose-400/30 text-rose-200">
            <IconStream className="h-3 w-3" />
            Coming soon
          </span>
          <h1 className="display-font mt-3 text-3xl font-extrabold tracking-wide md:text-4xl">
            Streamers
          </h1>
          <p className="mt-2 max-w-md text-sm text-zinc-400">
            Live streaming integration isn&rsquo;t wired up yet — the database
            doesn&rsquo;t have a streams table. We&rsquo;ll plug in Twitch /
            YouTube / Kick lookups and show live viewer counts here as soon as
            the API ships.
          </p>
        </div>
      </section>

      <section className="panel p-5">
        <div className="flex items-center gap-2">
          <IconSparkle className="h-4 w-4 text-cyan-300" />
          <h2 className="display-font text-sm font-bold uppercase tracking-[0.14em]">
            What you can already do
          </h2>
        </div>
        <p className="mt-2 text-sm text-zinc-300">
          Upload clips to <strong>Reels</strong> — they&rsquo;re saved to the
          database and play back instantly across devices.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to="/reels" className="btn-primary text-xs">
            <IconReel className="h-3.5 w-3.5" />
            Open Reels
          </Link>
          <Link to="/profile" className="btn-ghost text-xs">
            <IconVideo className="h-3.5 w-3.5" />
            Update profile
          </Link>
        </div>
      </section>
    </div>
  );
}
