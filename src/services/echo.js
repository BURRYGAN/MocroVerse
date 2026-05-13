import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { API_URL } from "./api";

window.Pusher = Pusher;

const PUSHER_KEY = import.meta.env.VITE_PUSHER_KEY || "26995bbfd21d30fcf05b";
const PUSHER_CLUSTER = import.meta.env.VITE_PUSHER_CLUSTER || "eu";
const PUSHER_FORCE_TLS =
  (import.meta.env.VITE_PUSHER_FORCE_TLS ?? "true") !== "false";

const broadcastingAuthEndpoint = `${API_URL.replace(
  /\/$/,
  ""
)}/broadcasting/auth`;

function authHeaders() {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token
    ? { Authorization: `Bearer ${token}`, Accept: "application/json" }
    : { Accept: "application/json" };
}

const echo = new Echo({
  broadcaster: "pusher",
  key: PUSHER_KEY,
  cluster: PUSHER_CLUSTER,
  forceTLS: PUSHER_FORCE_TLS,
  enabledTransports: ["ws", "wss"],
  authEndpoint: broadcastingAuthEndpoint,
  auth: { headers: authHeaders() },
  // Pusher auto-reconnects; these are extra safety nets.
  activityTimeout: 30000,
  pongTimeout: 15000,
  unavailableTimeout: 10000,
});

export function refreshEchoAuth() {
  // Re-attach the freshest bearer token (e.g. after login/logout).
  const headers = authHeaders();
  echo.connector.options.auth = { headers };
  if (echo.connector.pusher?.config) {
    echo.connector.pusher.config.auth = { headers };
  }
}

const listeners = new Set();
export function onConnectionState(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
function emit(state, extra) {
  listeners.forEach((cb) => {
    try {
      cb(state, extra);
    } catch {
      // ignore listener errors
    }
  });
}

const pusher = echo.connector.pusher;

pusher.connection.bind("state_change", ({ current }) => {
  emit(current);
});
pusher.connection.bind("connected", () => emit("connected"));
pusher.connection.bind("connecting", () => emit("connecting"));
pusher.connection.bind("unavailable", () => emit("unavailable"));
pusher.connection.bind("failed", () => emit("failed"));
pusher.connection.bind("disconnected", () => emit("disconnected"));
pusher.connection.bind("error", (err) => {
  console.error("[Echo] Pusher error:", err);
  emit("error", err);
});

export function getConnectionState() {
  return pusher.connection.state;
}

export function reconnectEcho() {
  try {
    pusher.disconnect();
  } catch {
    /* noop */
  }
  pusher.connect();
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    if (pusher.connection.state !== "connected") pusher.connect();
  });
  window.addEventListener("focus", () => {
    if (pusher.connection.state !== "connected") pusher.connect();
  });
}

window.Echo = echo;

export default echo;
