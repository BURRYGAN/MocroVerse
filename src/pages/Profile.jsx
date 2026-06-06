import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import api from "../services/api";
import { getUser, setCachedAvatar } from "../utils/auth";
import { avatarFromProfile } from "../utils/media";
import Avatar from "../components/Avatar";
import FollowListModal from "../components/FollowListModal";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { toast } from "../utils/toast";
import {
  IconCamera,
  IconClose,
  IconCrosshair,
  IconRefresh,
  IconSparkle,
  IconTrophy,
  IconUser,
} from "../components/Icon";

const EMPTY_PROFILE = {
  pseudo: "",
  bio: "",
  city: "",
  games: "",
  rank: "",
};

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const MAX_BANNER_BYTES = 4 * 1024 * 1024;

function Field({ label, name, value, onChange, placeholder, textarea }) {
  return (
    <label className="block">
      <span className="section-heading mb-2 block">{label}</span>
      {textarea ? (
        <textarea
          name={name}
          value={value || ""}
          onChange={onChange}
          placeholder={placeholder}
          rows={4}
          className="w-full resize-none rounded-xl border border-white/10 bg-ink-900/60 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/10"
        />
      ) : (
        <input
          type="text"
          name={name}
          value={value || ""}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full rounded-xl border border-white/10 bg-ink-900/60 px-4 py-3 text-sm outline-none transition placeholder:text-zinc-500 focus:border-cyan-500/40 focus:ring-2 focus:ring-cyan-500/10"
        />
      )}
    </label>
  );
}

export default function Profile() {
  const { t } = useTranslation();
  const cachedUser = getUser();
  const [me, setMe] = useState(cachedUser);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [form, setForm] = useState(EMPTY_PROFILE);

  // Social counts live in their own state so saving the profile form (which
  // returns a profile without counts) doesn't blank the stats row.
  const [counts, setCounts] = useState({
    followers: 0,
    following: 0,
    friends: 0,
  });
  const [modal, setModal] = useState(null); // "followers" | "following" | null

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [avatarUrl, setAvatarUrl] = useState("");
  const [pendingFile, setPendingFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [bannerUrl, setBannerUrl] = useState("");
  const [pendingBanner, setPendingBanner] = useState(null);
  const [bannerPreview, setBannerPreview] = useState("");
  const [bannerUploading, setBannerUploading] = useState(false);
  const [bannerProgress, setBannerProgress] = useState(0);

  const fileInputRef = useRef(null);
  const bannerInputRef = useRef(null);

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const [meRes, profileRes] = await Promise.all([
        api.get("/api/me"),
        api.get("/api/profile"),
      ]);
      setMe(meRes.data || cachedUser);
      const p = profileRes.data || null;
      const next = { ...EMPTY_PROFILE, ...(p || {}) };
      setProfile(next);
      setForm(next);
      setCounts({
        followers: p?.followers_count ?? 0,
        following: p?.following_count ?? 0,
        friends: p?.friends_count ?? 0,
      });
      const url = avatarFromProfile(p);
      setAvatarUrl(url);
      setCachedAvatar(url);
      setBannerUrl(p?.banner_url || "");
    } catch (err) {
      setError(err?.response?.data?.message || "Could not load your profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const pickFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please pick an image file (JPG, PNG, or WebP).");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("That image is too large (max 2 MB).");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);

    // Use a FileReader so the preview is a base64 data URL (no object lifetime).
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result || "");
    };
    reader.readAsDataURL(file);
    setPendingFile(file);
  };

  const cancelPending = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPendingFile(null);
    setPreviewUrl("");
    setUploadProgress(0);
  };

  const uploadAvatar = async () => {
    if (!pendingFile) return;
    setUploading(true);
    setUploadProgress(0);
    try {
      const formData = new FormData();
      formData.append("avatar", pendingFile);
      const res = await api.post("/api/profile", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (e.total) {
            setUploadProgress(Math.round((e.loaded / e.total) * 100));
          }
        },
      });
      const updated = res.data?.profile || {};
      const merged = { ...EMPTY_PROFILE, ...updated };
      setProfile(merged);
      setForm(merged);
      const url = avatarFromProfile(updated);
      setAvatarUrl(url);
      setCachedAvatar(url);
      cancelPending();
      toast.success("Avatar updated.");
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.response?.data?.errors?.avatar?.[0] ||
          "Could not upload avatar."
      );
    } finally {
      setUploading(false);
    }
  };

  const pickBanner = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please pick an image file (JPG, PNG, or WebP).");
      return;
    }
    if (file.size > MAX_BANNER_BYTES) {
      toast.error("That image is too large (max 4 MB).");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => setBannerPreview(e.target?.result || "");
    reader.readAsDataURL(file);
    setPendingBanner(file);
  };

  const cancelBanner = () => {
    setPendingBanner(null);
    setBannerPreview("");
    setBannerProgress(0);
  };

  const uploadBanner = async () => {
    if (!pendingBanner) return;
    setBannerUploading(true);
    setBannerProgress(0);
    try {
      const formData = new FormData();
      formData.append("banner", pendingBanner);
      const res = await api.post("/api/profile", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (e.total) {
            setBannerProgress(Math.round((e.loaded / e.total) * 100));
          }
        },
      });
      const updated = res.data?.profile || {};
      const merged = { ...EMPTY_PROFILE, ...updated };
      setProfile(merged);
      setForm(merged);
      setBannerUrl(updated.banner_url || "");
      cancelBanner();
      toast.success("Banner updated.");
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.response?.data?.errors?.banner?.[0] ||
          "Could not upload banner."
      );
    } finally {
      setBannerUploading(false);
    }
  };

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post("/api/profile", form);
      const updated = res.data?.profile || form;
      const merged = { ...EMPTY_PROFILE, ...updated };
      setProfile(merged);
      setForm(merged);
      const url = avatarFromProfile(updated);
      setAvatarUrl(url);
      setCachedAvatar(url);
      toast.success(t("profile.profileUpdated"));
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Could not save your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const displayName = profile.pseudo || me?.name || "Player";
  const roleLabel = (me?.role || "player").toUpperCase();
  const shownAvatar = previewUrl || avatarUrl;
  const shownBanner = bannerPreview || bannerUrl;

  return (
    <div className="w-full space-y-6">
      {/* Banner */}
      <section className="panel-strong relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.4]" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-cyan-500/20 blur-3xl" />
        {shownBanner && (
          <>
            <img
              src={shownBanner}
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/70 to-ink-950/40" />
          </>
        )}
        <div className="relative flex flex-col items-start gap-6 p-6 md:flex-row md:items-center md:p-8">
          {/* Avatar zone */}
          <motion.div
            className="relative"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
          >
            <div className="absolute -inset-1 rounded-full bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500 opacity-50 blur" />
            <div className="relative h-28 w-28 overflow-hidden rounded-full bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500 shadow-inner shadow-black/40 ring-2 ring-white/10">
              {shownAvatar ? (
                <img
                  src={shownAvatar}
                  alt={displayName}
                  className="h-full w-full object-cover"
                  draggable={false}
                  decoding="async"
                  fetchPriority="high"
                />
              ) : (
                <div className="grid h-full w-full place-items-center text-3xl font-extrabold text-white">
                  {(displayName || "U").slice(0, 1).toUpperCase()}
                </div>
              )}
              {uploading && (
                <div className="absolute inset-0 grid place-items-center bg-black/60 text-[10px] font-bold uppercase tracking-[0.18em] text-white">
                  {uploadProgress}%
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-ink-900/90 text-white shadow-[0_0_25px_rgba(124,58,237,0.45)] transition hover:border-cyan-400/40 disabled:opacity-50"
              title="Change profile picture"
            >
              <IconCamera className="h-4 w-4" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
          </motion.div>

          <div className="min-w-0 flex-1">
            <span className="chip border-cyan-500/30 text-cyan-200">
              <IconSparkle className="h-3 w-3" />
              {roleLabel}
            </span>
            <h1 className="display-font mt-2 truncate text-3xl font-extrabold tracking-wide">
              <span className="holo-text">{displayName}</span>
            </h1>
            <p className="text-sm text-zinc-400">{me?.email || "—"}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {profile.city && (
                <span className="chip">
                  <IconUser className="h-3 w-3" />
                  {profile.city}
                </span>
              )}
              {profile.rank && (
                <span className="chip border-amber-400/30 text-amber-300">
                  <IconTrophy className="h-3 w-3" />
                  {profile.rank}
                </span>
              )}
              {profile.games && (
                <span className="chip border-violet-400/30 text-violet-200">
                  <IconCrosshair className="h-3 w-3" />
                  {profile.games}
                </span>
              )}
            </div>
            {profile.bio && (
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-zinc-300">
                {profile.bio}
              </p>
            )}

            {/* Social stats */}
            <div className="mt-4 flex gap-6">
              <button
                type="button"
                onClick={() => setModal("followers")}
                className="text-center transition hover:opacity-80"
              >
                <div className="text-xl font-black text-white">
                  {counts.followers}
                </div>
                <div className="text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                  Followers
                </div>
              </button>
              <button
                type="button"
                onClick={() => setModal("following")}
                className="text-center transition hover:opacity-80"
              >
                <div className="text-xl font-black text-white">
                  {counts.following}
                </div>
                <div className="text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                  Following
                </div>
              </button>
              <div className="text-center">
                <div className="text-xl font-black text-white">
                  {counts.friends}
                </div>
                <div className="text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                  Friends
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={loadAll}
              className="btn-ghost text-xs"
              title="Refresh"
            >
              <IconRefresh
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => bannerInputRef.current?.click()}
              disabled={bannerUploading}
              className="btn-ghost text-xs disabled:opacity-50"
              title="Change banner image"
            >
              <IconCamera className="h-4 w-4" />
              Banner
            </button>
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => pickBanner(e.target.files?.[0])}
            />
          </div>
        </div>

        {/* Pending avatar bar */}
        {pendingFile && (
          <div className="relative border-t border-white/5 bg-ink-950/50 px-6 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <Avatar src={previewUrl} name={displayName} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {pendingFile.name}
                </p>
                <p className="text-[11px] text-zinc-500">
                  {(pendingFile.size / 1024).toFixed(0)} KB &middot; ready to upload
                </p>
                {uploading && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                    <div
                      className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-[width]"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={cancelPending}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.08] disabled:opacity-50"
              >
                <IconClose className="h-3.5 w-3.5" />
                Discard
              </button>
              <button
                type="button"
                onClick={uploadAvatar}
                disabled={uploading}
                className="btn-primary text-xs"
              >
                <IconCamera className="h-3.5 w-3.5" />
                {uploading ? `Uploading ${uploadProgress}%` : "Upload"}
              </button>
            </div>
          </div>
        )}

        {/* Pending banner bar */}
        {pendingBanner && (
          <div className="relative border-t border-white/5 bg-ink-950/50 px-6 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <img
                src={bannerPreview}
                alt=""
                className="h-12 w-24 rounded-lg object-cover ring-1 ring-white/10"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">
                  {pendingBanner.name}
                </p>
                <p className="text-[11px] text-zinc-500">
                  {(pendingBanner.size / 1024).toFixed(0)} KB &middot; new banner
                </p>
                {bannerUploading && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                    <div
                      className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-[width]"
                      style={{ width: `${bannerProgress}%` }}
                    />
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={cancelBanner}
                disabled={bannerUploading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.08] disabled:opacity-50"
              >
                <IconClose className="h-3.5 w-3.5" />
                Discard
              </button>
              <button
                type="button"
                onClick={uploadBanner}
                disabled={bannerUploading}
                className="btn-primary text-xs"
              >
                <IconCamera className="h-3.5 w-3.5" />
                {bannerUploading ? `Uploading ${bannerProgress}%` : "Upload"}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Edit form */}
      <section className="panel p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="display-font text-lg font-bold tracking-wide">
              {t("profile.editProfile")}
            </h2>
            <p className="text-xs text-zinc-500">
              These details are visible to other players on MocroVerse.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-3 md:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-xl border border-white/5 bg-white/[0.03]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field
                label="Pseudo / Gamertag"
                name="pseudo"
                value={form.pseudo}
                onChange={onChange}
                placeholder="e.g. BURRYGAN"
              />
              <Field
                label="City"
                name="city"
                value={form.city}
                onChange={onChange}
                placeholder="Casablanca"
              />
              <Field
                label="Main rank"
                name="rank"
                value={form.rank}
                onChange={onChange}
                placeholder="Immortal 2"
              />
              <Field
                label="Games (comma separated)"
                name="games"
                value={form.games}
                onChange={onChange}
                placeholder="Valorant, EA FC, Fortnite"
              />
              <div className="md:col-span-2">
                <Field
                  label="Bio"
                  name="bio"
                  value={form.bio}
                  onChange={onChange}
                  textarea
                  placeholder="Tell other players about yourself…"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setForm(profile)}
                className="btn-ghost text-xs"
                disabled={saving}
              >
                Reset
              </button>
              <button type="submit" className="btn-primary text-xs" disabled={saving}>
                {saving ? "Saving…" : t("profile.saveChanges")}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Preferences */}
      <section className="panel p-6">
        <div className="mb-4">
          <h2 className="display-font text-lg font-bold tracking-wide">
            {t("profile.language")}
          </h2>
          <p className="text-xs text-zinc-500">
            Pick the language used across MocroVerse.
          </p>
        </div>
        <div
          className="flex items-center justify-between p-4
                     bg-gray-800/50 rounded-xl border border-gray-700/50"
        >
          <div>
            <p className="text-white font-semibold text-sm">
              {t("profile.language")}
            </p>
            <p className="text-gray-400 text-xs mt-0.5">
              Choose your preferred language
            </p>
          </div>
          <LanguageSwitcher />
        </div>
      </section>

      {modal && me?.id && (
        <FollowListModal
          userId={me.id}
          mode={modal}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
