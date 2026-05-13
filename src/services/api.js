import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8000";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
};

const bootToken =
  typeof window !== "undefined" ? localStorage.getItem("token") : null;
if (bootToken) setAuthToken(bootToken);

/* -------------------------------------------------------------------------- */
/*  In-memory GET cache (30s TTL)                                              */
/* -------------------------------------------------------------------------- */

const CACHE_TTL_MS = 30_000;
const CACHE_MAX = 200;

const cache = new Map(); // key → { ts, response, inflight }

function buildKey(config) {
  const url = config.url || "";
  const params = config.params ? JSON.stringify(config.params) : "";
  const auth = config.headers?.Authorization || "";
  return `${auth}::${url}::${params}`;
}

function evictIfNeeded() {
  if (cache.size <= CACHE_MAX) return;
  // Drop the oldest entry
  const firstKey = cache.keys().next().value;
  if (firstKey) cache.delete(firstKey);
}

function isCacheableGet(config) {
  if (!config || config.method?.toLowerCase() !== "get") return false;
  if (config.cache === false || config.headers?.["X-No-Cache"]) return false;
  return true;
}

/**
 * Drop all cached entries whose URL contains any of the given patterns.
 * Called automatically after mutations.
 */
export function invalidateCache(patterns = []) {
  if (!patterns.length) {
    cache.clear();
    return;
  }
  for (const key of Array.from(cache.keys())) {
    if (patterns.some((p) => key.includes(p))) cache.delete(key);
  }
}

function mutationInvalidations(url = "") {
  // Pattern → list of cache key fragments that should be cleared.
  if (url.startsWith("/api/messages")) return ["/api/messages"];
  if (url.startsWith("/api/friends")) return ["/api/friends"];
  if (url.startsWith("/api/notifications")) return ["/api/notifications"];
  if (url.startsWith("/api/reels")) return ["/api/reels"];
  if (url.startsWith("/api/lfg")) return ["/api/lfg"];
  if (url.startsWith("/api/profile") || url.startsWith("/api/me"))
    return ["/api/profile", "/api/me"];
  if (url.startsWith("/api/admin/reports")) return ["/api/admin/reports"];
  return [];
}

api.interceptors.request.use((config) => {
  if (!isCacheableGet(config)) return config;

  const key = buildKey(config);
  const entry = cache.get(key);
  const fresh = entry && Date.now() - entry.ts < CACHE_TTL_MS;

  if (fresh && entry.response) {
    config.adapter = () =>
      Promise.resolve({
        ...entry.response,
        config,
        cached: true,
      });
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const { config } = response;
    if (isCacheableGet(config) && !response.cached) {
      const key = buildKey(config);
      cache.set(key, { ts: Date.now(), response });
      evictIfNeeded();
    }

    const method = config?.method?.toLowerCase();
    if (method && method !== "get") {
      const targets = mutationInvalidations(config.url || "");
      if (targets.length) invalidateCache(targets);
    }
    return response;
  },
  (err) => {
    if (err?.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      invalidateCache();
    }
    return Promise.reject(err);
  }
);

export { API_URL };
export default api;
