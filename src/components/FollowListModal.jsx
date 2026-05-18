import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { avatarFromProfile } from "../utils/media";
import Avatar from "./Avatar";
import { IconClose } from "./Icon";

/**
 * Modal listing a user's followers or following.
 * `mode` is "followers" | "following".
 */
export default function FollowListModal({ userId, mode, onClose }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get(`/api/users/${userId}/${mode}`, {
          cache: false,
        });
        if (!cancelled) {
          setUsers(Array.isArray(res.data) ? res.data : []);
        }
      } catch {
        if (!cancelled) setError("Could not load this list.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    const t = setTimeout(run, 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [userId, mode]);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-sm overflow-hidden rounded-2xl border border-white/10 bg-ink-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-white/5 px-4 py-3">
          <h2 className="display-font text-sm font-extrabold uppercase tracking-[0.16em]">
            {mode === "followers" ? "Followers" : "Following"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:text-white"
            aria-label="Close"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </header>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {loading ? (
            <p className="py-8 text-center text-xs text-zinc-500">Loading…</p>
          ) : error ? (
            <p className="py-8 text-center text-xs text-rose-300">{error}</p>
          ) : users.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">
              {mode === "followers"
                ? "No followers yet."
                : "Not following anyone yet."}
            </p>
          ) : (
            <ul className="space-y-1">
              {users.map((u) => (
                <li key={u.id}>
                  <Link
                    to={`/users/${u.id}`}
                    onClick={onClose}
                    className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-white/[0.04]"
                  >
                    <Avatar
                      src={avatarFromProfile(u)}
                      name={u.pseudo || u.name}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-100">
                        {u.pseudo || u.name}
                      </p>
                      {u.pseudo && u.name && (
                        <p className="truncate text-[11px] text-zinc-500">
                          {u.name}
                        </p>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
