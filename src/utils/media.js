import { API_URL } from "../services/api";

export function resolveMediaUrl(value) {
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (/^data:|^blob:/i.test(value)) return value;
  const base = (API_URL || "").replace(/\/$/, "");
  const path = value.startsWith("/") ? value : `/storage/${value}`;
  return `${base}${path}`;
}

export function avatarFromProfile(profile) {
  if (!profile) return "";
  return resolveMediaUrl(profile.avatar_url || profile.avatar || "");
}
