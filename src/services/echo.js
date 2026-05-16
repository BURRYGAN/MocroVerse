import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { API_URL } from "./api";

window.Pusher = Pusher;

/* -------------------------------------------------------------------------- */
/*  Reverb (Pusher protocol-compatible WebSocket server)                       */
/*                                                                             */
/*  Reverb speaks the Pusher protocol so we still use pusher-js + the          */
/*  'reverb' broadcaster wrapper from laravel-echo. The connection just        */
/*  points at our local Reverb server instead of the Pusher cloud.             */
/* -------------------------------------------------------------------------- */

const REVERB_KEY = import.meta.env.VITE_REVERB_APP_KEY || "mocroverse-key";
const REVERB_HOST = import.meta.env.VITE_REVERB_HOST || "localhost";
const REVERB_PORT = Number(import.meta.env.VITE_REVERB_PORT || 8080);
const REVERB_SCHEME = import.meta.env.VITE_REVERB_SCHEME || "http";
const FORCE_TLS = REVERB_SCHEME === "https";

const broadcastingAuthEndpoint = `${API_URL.replace(/\/$/, "")}/broadcasting/auth`;

function authHeaders() {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token
    ? { Authorization: `Bearer ${token}`, Accept: "application/json" }
    : { Accept: "application/json" };
}

// DEBUG — confirms which Reverb config the bundle actually resolved.
// If key is "mocroverse-key" here, the frontend .env was NOT picked up.
console.log("[Echo] Reverb config →", {
  broadcaster: "reverb",
  key: REVERB_KEY,
  wsHost: REVERB_HOST,
  wsPort: REVERB_PORT,
  scheme: REVERB_SCHEME,
  forceTLS: FORCE_TLS,
  authEndpoint: broadcastingAuthEndpoint,
});

const echo = new Echo({
  broadcaster: "reverb",
  key: REVERB_KEY,
  wsHost: REVERB_HOST,
  wsPort: REVERB_PORT,
  wssPort: REVERB_PORT,
  forceTLS: FORCE_TLS,
  enabledTransports: ["ws", "wss"],
  authEndpoint: broadcastingAuthEndpoint,
  auth: { headers: authHeaders() },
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
      /* ignore listener errors */
    }
  });
}

const pusher = echo.connector.pusher;

// DEBUG — confirms the underlying pusher-js socket is alive and which URL it
// is dialling. If you never see "[Echo] state →" lines, echo.js isn't running.
console.log(
  "[Echo] pusher-js socket created. initial state:",
  pusher.connection.state
);

pusher.connection.bind("state_change", ({ previous, current }) => {
  console.log(`[Echo] state → ${previous} ⇒ ${current}`);
  emit(current);
});
pusher.connection.bind("connected", () => {
  console.log("[Echo] ✅ connected to Reverb");
  emit("connected");
});
pusher.connection.bind("connecting", () => emit("connecting"));
pusher.connection.bind("unavailable", () => emit("unavailable"));
pusher.connection.bind("failed", () => emit("failed"));
pusher.connection.bind("disconnected", () => emit("disconnected"));
pusher.connection.bind("error", (err) => {
  console.error("[Echo] ❌ Reverb/Pusher error:", err);
  emit("error", err);
});

// Force an eager connection attempt — so a WebSocket is dialled the moment
// echo.js is imported, independent of any component subscribing.
try {
  pusher.connect();
} catch (e) {
  console.error("[Echo] pusher.connect() threw:", e);
}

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
