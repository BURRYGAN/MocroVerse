export const TOAST_EVENT = "mv:toast";

let counter = 0;
function nextId() {
  counter = (counter + 1) % 1_000_000;
  return `${Date.now()}-${counter}`;
}

export function toast({ message, tone = "info", duration = 3500 }) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(TOAST_EVENT, {
      detail: { id: nextId(), message, tone, duration },
    })
  );
}

toast.success = (message, opts = {}) =>
  toast({ message, tone: "success", ...opts });
toast.error = (message, opts = {}) =>
  toast({ message, tone: "error", ...opts });
toast.info = (message, opts = {}) =>
  toast({ message, tone: "info", ...opts });
