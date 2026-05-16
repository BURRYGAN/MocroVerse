export const REPORT_EVENT = "mv:report";

/**
 * Open the global report modal for a user.
 *
 * @param {object} target
 * @param {number} target.userId  - the user being reported (required)
 * @param {string} [target.label] - display name shown in the modal
 * @param {string} [target.context] - optional tag prefixed into the reason,
 *                                     e.g. "Reel #42", "LFG lobby", "Chat".
 */
export function report(target) {
  if (typeof window === "undefined" || !target?.userId) return;
  window.dispatchEvent(new CustomEvent(REPORT_EVENT, { detail: target }));
}
