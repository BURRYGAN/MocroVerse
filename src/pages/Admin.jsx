import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { getUser } from "../utils/auth";
import {
  IconBell,
  IconChart,
  IconRefresh,
  IconShield,
  IconSparkle,
  IconUsers,
} from "../components/Icon";

const STATUS_META = {
  pending: { label: "Pending", tone: "border-amber-400/30 bg-amber-400/10 text-amber-200" },
  reviewed: { label: "Reviewed", tone: "border-emerald-500/30 bg-emerald-500/15 text-emerald-200" },
  dismissed: { label: "Dismissed", tone: "border-zinc-500/30 bg-white/[0.04] text-zinc-300" },
};

function statusMeta(s) {
  const key = String(s || "").toLowerCase();
  return STATUS_META[key] || { label: s || "Unknown", tone: "border-white/10 bg-white/[0.04] text-zinc-300" };
}

function formatRelative(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)}d`;
  return d.toLocaleDateString([], { day: "2-digit", month: "short" });
}

function StatTile({ label, value, accent = "from-violet-600 to-cyan-500", icon }) {
  return (
    <div className="panel relative overflow-hidden p-5">
      <div
        className={`absolute -right-6 -top-6 h-20 w-20 rounded-full bg-gradient-to-br ${accent} opacity-20 blur-2xl`}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="section-heading">{label}</p>
          <p className="mt-1 display-font text-3xl font-extrabold tracking-wide text-white">
            {value}
          </p>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-cyan-300">
          {icon}
        </span>
      </div>
    </div>
  );
}

export default function Admin() {
  const me = getUser();
  const [reports, setReports] = useState([]);
  const [friendsCount, setFriendsCount] = useState(0);
  const [notificationsCount, setNotificationsCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [reportsRes, friendsRes, notificationsRes] = await Promise.allSettled([
        api.get("/api/admin/reports"),
        api.get("/api/friends"),
        api.get("/api/notifications"),
      ]);

      if (reportsRes.status === "fulfilled") {
        setReports(
          Array.isArray(reportsRes.value.data) ? reportsRes.value.data : []
        );
      } else {
        throw reportsRes.reason;
      }

      if (friendsRes.status === "fulfilled") {
        setFriendsCount(
          Array.isArray(friendsRes.value.data) ? friendsRes.value.data.length : 0
        );
      }
      if (notificationsRes.status === "fulfilled") {
        setNotificationsCount(
          Array.isArray(notificationsRes.value.data)
            ? notificationsRes.value.data.length
            : 0
        );
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          (err?.response?.status === 403
            ? "Admin access required."
            : "Could not load admin data.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (report, status) => {
    setActionError("");
    setBusyId(report.id);
    try {
      await api.put(`/api/admin/reports/${report.id}`, { status });
      setReports((prev) =>
        prev.map((r) => (r.id === report.id ? { ...r, status } : r))
      );
    } catch (err) {
      setActionError(
        err?.response?.data?.message || "Could not update status."
      );
    } finally {
      setBusyId(null);
    }
  };

  const counts = useMemo(() => {
    const pending = reports.filter(
      (r) => String(r.status).toLowerCase() === "pending"
    ).length;
    const reviewed = reports.filter(
      (r) => String(r.status).toLowerCase() === "reviewed"
    ).length;
    return { total: reports.length, pending, reviewed };
  }, [reports]);

  const filtered = useMemo(() => {
    if (filter === "all") return reports;
    return reports.filter(
      (r) => String(r.status || "").toLowerCase() === filter
    );
  }, [reports, filter]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="panel-strong relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="chip border-amber-400/30 text-amber-200">
              <IconShield className="h-3 w-3" />
              {(me?.role || "admin").toUpperCase()}
            </span>
            <h1 className="display-font mt-2 text-3xl font-extrabold tracking-wide md:text-4xl">
              Admin <span className="text-gradient">console</span>
            </h1>
            <p className="mt-1 max-w-md text-sm text-zinc-400">
              Live moderation queue and platform pulse.
            </p>
          </div>
          <button type="button" onClick={load} className="btn-ghost text-xs">
            <IconRefresh className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Open reports"
          value={loading ? "…" : counts.pending}
          accent="from-rose-500 to-amber-500"
          icon={<IconShield className="h-4 w-4" />}
        />
        <StatTile
          label="Reviewed"
          value={loading ? "…" : counts.reviewed}
          accent="from-emerald-500 to-cyan-400"
          icon={<IconSparkle className="h-4 w-4" />}
        />
        <StatTile
          label="Your friends"
          value={loading ? "…" : friendsCount}
          accent="from-violet-500 to-cyan-500"
          icon={<IconUsers className="h-4 w-4" />}
        />
        <StatTile
          label="Notifications"
          value={loading ? "…" : notificationsCount}
          accent="from-fuchsia-500 to-amber-400"
          icon={<IconBell className="h-4 w-4" />}
        />
      </div>

      {actionError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {actionError}
        </div>
      )}

      <section className="panel">
        <div className="flex flex-col gap-3 border-b border-white/5 p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="display-font text-lg font-bold tracking-wide">
              Reports queue
            </h2>
            <p className="text-xs text-zinc-500">
              {counts.total} total &middot; {counts.pending} pending
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
            {[
              { id: "all", label: "All", count: counts.total },
              { id: "pending", label: "Pending", count: counts.pending },
              { id: "reviewed", label: "Reviewed", count: counts.reviewed },
            ].map((t) => {
              const active = filter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilter(t.id)}
                  className={`relative rounded-xl px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] transition ${
                    active ? "text-white" : "text-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  {active && (
                    <span className="absolute inset-0 -z-0 rounded-xl bg-gradient-to-r from-violet-600/30 to-cyan-500/20 ring-1 ring-inset ring-cyan-500/30" />
                  )}
                  <span className="relative inline-flex items-center gap-2">
                    {t.label}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-white/10 text-white"
                          : "bg-white/[0.04] text-zinc-400"
                      }`}
                    >
                      {t.count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-3">
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3"
                >
                  <div className="h-10 w-10 animate-pulse rounded-xl bg-white/10" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-white/10" />
                    <div className="h-2 w-1/4 animate-pulse rounded bg-white/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center">
              <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.03]">
                <IconShield className="h-5 w-5 text-zinc-400" />
              </div>
              <p className="text-sm text-zinc-300">No reports here</p>
              <p className="mt-1 text-xs text-zinc-500">
                {filter === "pending"
                  ? "Nothing to triage."
                  : "Queue is empty."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-white/5">
              {filtered.map((report) => {
                const sm = statusMeta(report.status);
                const busy = busyId === report.id;
                return (
                  <li
                    key={report.id}
                    className="flex flex-col gap-3 rounded-xl p-3 md:flex-row md:items-center md:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">
                        Report #{report.id}
                      </p>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                        Target user #{report.reported_user_id} &middot; reported by
                        #{report.reporter_id} &middot; {formatRelative(report.created_at)}
                      </p>
                      {report.reason && (
                        <p className="mt-1 max-w-prose text-sm text-zinc-300">
                          {report.reason}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${sm.tone}`}
                      >
                        {sm.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateStatus(report, "reviewed")}
                        disabled={busy || String(report.status).toLowerCase() === "reviewed"}
                        className="btn-primary text-[11px] disabled:opacity-50"
                      >
                        Mark reviewed
                      </button>
                      <button
                        type="button"
                        onClick={() => updateStatus(report, "dismissed")}
                        disabled={busy || String(report.status).toLowerCase() === "dismissed"}
                        className="btn-ghost text-[11px] disabled:opacity-50"
                      >
                        Dismiss
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <section className="panel p-5">
        <div className="flex items-center gap-2">
          <IconChart className="h-4 w-4 text-cyan-300" />
          <h2 className="display-font text-base font-bold tracking-wide">
            Quick actions
          </h2>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          More moderation tools (user search, post moderation) require backend
          endpoints that aren&rsquo;t exposed yet.
        </p>
      </section>
    </div>
  );
}
