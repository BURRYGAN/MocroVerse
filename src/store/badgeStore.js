import { create } from "zustand";

/**
 * Global activity-badge counts. Written by BadgePoller (every 30s) and by
 * pages after real actions; read by the Sidebar nav items and the Navbar bell.
 */
const useBadgeStore = create((set) => ({
  unreadMessages: 0,
  unreadNotifications: 0,
  pendingFriendRequests: 0,
  setUnreadMessages: (count) => set({ unreadMessages: Number(count) || 0 }),
  setUnreadNotifications: (count) =>
    set({ unreadNotifications: Number(count) || 0 }),
  setPendingFriendRequests: (count) =>
    set({ pendingFriendRequests: Number(count) || 0 }),
}));

export default useBadgeStore;
