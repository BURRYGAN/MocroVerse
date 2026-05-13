export function getToken() {
  return localStorage.getItem("token");
}

export function getUser() {
  const user = localStorage.getItem("user");
  return user ? JSON.parse(user) : null;
}

export function isAuthenticated() {
  return !!getToken();
}

export function logoutUser() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("avatar");
}

export function hasRole(...roles) {
  const user = getUser();
  if (!user) return false;
  return roles.includes(user.role);
}

export function getCachedAvatar() {
  return localStorage.getItem("avatar") || "";
}

export function setCachedAvatar(url) {
  if (url) localStorage.setItem("avatar", url);
  else localStorage.removeItem("avatar");
  // Notify listeners (Navbar, Sidebar) so they re-render without polling.
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("mv:avatar", { detail: url || null }));
  }
}
