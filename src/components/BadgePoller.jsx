import { useEffect } from "react";
import api from "../services/api";
import { getToken } from "../utils/auth";
import useBadgeStore from "../store/badgeStore";

/**
 * Headless component — polls the activity-count endpoints every 30s (and on
 * window focus) and pushes the results into the badge store. Mounted once in
 * MainLayout so it runs on every authenticated page.
 */
export default function BadgePoller() {
  const setUnreadMessages = useBadgeStore((s) => s.setUnreadMessages);
  const setUnreadNotifications = useBadgeStore((s) => s.setUnreadNotifications);
  const setPendingFriendRequests = useBadgeStore(
    (s) => s.setPendingFriendRequests
  );

  useEffect(() => {
    if (!getToken()) return undefined;

    let cancelled = false;

    const poll = async () => {
      const [notif, msg, friends] = await Promise.allSettled([
        api.get("/api/notifications/unread-count", { cache: false }),
        api.get("/api/messages/unread-count", { cache: false }),
        api.get("/api/friends/pending-count", { cache: false }),
      ]);
      if (cancelled) return;
      if (notif.status === "fulfilled") {
        setUnreadNotifications(notif.value.data?.count);
      }
      if (msg.status === "fulfilled") {
        setUnreadMessages(msg.value.data?.count);
      }
      if (friends.status === "fulfilled") {
        setPendingFriendRequests(friends.value.data?.count);
      }
    };

    // Deferred so React 19's set-state-in-effect rule stays satisfied —
    // poll() only setState's inside async callbacks, never synchronously.
    const initial = setTimeout(poll, 0);
    const id = setInterval(poll, 30_000);
    const onFocus = () => poll();
    window.addEventListener("focus", onFocus);

    return () => {
      cancelled = true;
      clearTimeout(initial);
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [setUnreadMessages, setUnreadNotifications, setPendingFriendRequests]);

  return null;
}
