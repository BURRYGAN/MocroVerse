import { Link } from "react-router-dom";
import {
  IconCrosshair,
  IconSparkle,
  IconTrophy,
  IconUsers,
} from "../components/Icon";

export default function Tournaments() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="panel-strong relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-400/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="relative">
          <span className="chip border-amber-400/30 text-amber-200">
            <IconTrophy className="h-3 w-3" />
            Coming soon
          </span>
          <h1 className="display-font mt-3 text-3xl font-extrabold tracking-wide md:text-4xl">
            Tournaments
          </h1>
          <p className="mt-2 max-w-md text-sm text-zinc-400">
            The tournament feature isn&rsquo;t connected to the backend yet —
            there&rsquo;s no <code className="font-mono text-cyan-300">tournaments</code>{" "}
            table in the database. Real brackets, prize pools, and live
            standings will land here once the API ships.
          </p>
        </div>
      </section>

      <section className="panel p-5">
        <div className="flex items-center gap-2">
          <IconSparkle className="h-4 w-4 text-cyan-300" />
          <h2 className="display-font text-sm font-bold uppercase tracking-[0.14em]">
            What&rsquo;s next
          </h2>
        </div>
        <ul className="mt-3 space-y-2 text-sm text-zinc-300">
          <li className="flex items-start gap-2">
            <span className="mt-1 inline-flex h-2 w-2 shrink-0 rounded-full bg-cyan-400" />
            Migration: <code className="font-mono text-zinc-100">tournaments</code>,
            <code className="font-mono text-zinc-100"> tournament_signups</code>.
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 inline-flex h-2 w-2 shrink-0 rounded-full bg-cyan-400" />
            Endpoints:{" "}
            <code className="font-mono text-zinc-100">GET /api/tournaments</code>,{" "}
            <code className="font-mono text-zinc-100">POST /api/tournaments/&#123;id&#125;/join</code>.
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 inline-flex h-2 w-2 shrink-0 rounded-full bg-cyan-400" />
            UI: bracket view, prize tracker, live standings.
          </li>
        </ul>
      </section>

      <section className="panel p-5">
        <p className="text-sm text-zinc-300">
          In the meantime, find squadmates and post lobbies on the LFG board.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to="/lfg" className="btn-primary text-xs">
            <IconCrosshair className="h-3.5 w-3.5" />
            Open LFG
          </Link>
          <Link to="/friends" className="btn-ghost text-xs">
            <IconUsers className="h-3.5 w-3.5" />
            Friends
          </Link>
        </div>
      </section>
    </div>
  );
}
