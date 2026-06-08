import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import logo from "../assets/mocroverse_icon.svg";
import api, { API_URL, setAuthToken } from "../services/api";
import { refreshEchoAuth } from "../services/echo";
import { passwordStrength } from "../utils/password";
import LoginBackground from "../components/LoginBackground";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [verifiedBanner, setVerifiedBanner] = useState(false);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const navTimerRef = useRef(null);

  // If a token already exists, jump to the app. Deferred via setTimeout so
  // React 19's set-state-in-effect rule stays happy and we don't navigate
  // synchronously during the first render commit.
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    setAuthToken(token);
    const t = setTimeout(() => navigate("/", { replace: true }), 0);
    return () => clearTimeout(t);
  }, [navigate]);

  // ?error=oauth → show the social-sign-in error banner once.
  useEffect(() => {
    if (searchParams.get("error") !== "oauth") return;
    const t = setTimeout(
      () => setError("Social sign-in failed. Please try again."),
      0
    );
    return () => clearTimeout(t);
  }, [searchParams]);

  // ?verified=true → show the post-verification success banner once.
  useEffect(() => {
    if (searchParams.get("verified") !== "true") return;
    const t = setTimeout(() => {
      setVerifiedBanner(true);
      setIsLogin(true);
    }, 0);
    return () => clearTimeout(t);
  }, [searchParams]);

  // Clean up the post-success navigation timer on unmount.
  useEffect(() => {
    return () => {
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    };
  }, []);

  const resetMessages = () => {
    setError("");
    setSuccess("");
  };

  const beginOAuth = (provider) => {
    const base = (API_URL || "").replace(/\/$/, "");
    window.location.href = `${base}/api/auth/${provider}/redirect`;
  };

  const strength = useMemo(() => passwordStrength(password), [password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    resetMessages();

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError("Please fill in all required fields.");
      return;
    }
    if (!isLogin) {
      if (!name.trim()) {
        setError("Username is required.");
        return;
      }
      if (!strength.valid) {
        setError("Your password doesn't meet the security rules below.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);
    try {
      const payload = isLogin
        ? { email: cleanEmail, password }
        : { name: name.trim(), email: cleanEmail, password };
      const response = await api.post(
        isLogin ? "/api/login" : "/api/register",
        payload
      );

      if (!isLogin) {
        // Email verification flow — no token is returned; show the
        // "Check your email" card instead of logging the user in.
        setSuccess("");
        setVerifiedBanner(false);
        setEmailSent(true);
        return;
      }

      const { token, user, message } = response.data;
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
      setAuthToken(token);
      refreshEchoAuth();
      setSuccess(message || "Login successful");

      if (navTimerRef.current) clearTimeout(navTimerRef.current);
      navTimerRef.current = setTimeout(() => {
        navTimerRef.current = null;
        if (user.role === "admin" || user.role === "moderator") {
          navigate("/admin", { replace: true });
        } else {
          navigate("/", { replace: true });
        }
      }, 600);
    } catch (err) {
      if (err.response?.data?.message) setError(err.response.data.message);
      else if (err.response?.data?.errors) {
        const firstError = Object.values(err.response.data.errors)[0]?.[0];
        setError(firstError || "Something went wrong.");
      } else setError("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Clear stale errors as soon as the user edits any credential.
  const onEmailChange = (e) => {
    setEmail(e.target.value);
    if (error) setError("");
  };
  const onPasswordChange = (e) => {
    setPassword(e.target.value);
    if (error) setError("");
  };
  const onNameChange = (e) => {
    setName(e.target.value);
    if (error) setError("");
  };
  const onConfirmChange = (e) => {
    setConfirmPassword(e.target.value);
    if (error) setError("");
  };

  return (
    // data-theme="dark" — the auth experience is cinematic (3D login scene,
    // dark gradient backdrop). Force the dark theme scope so `text-white`
    // stays real white even when the global theme is light.
    <div data-theme="dark" className="relative min-h-screen overflow-hidden bg-[#02020e] text-white">
      {/* Gaming-arena 3D backdrop (lazy, prefers-reduced-motion safe, WebGL boundary) */}
      <LoginBackground />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col items-stretch justify-center gap-8 px-4 py-10 lg:flex-row lg:items-center lg:gap-12 lg:px-8">
        {/* Hero / brand side */}
        <aside className="relative hidden max-w-lg flex-col justify-center gap-10 lg:flex">
          <div className="flex items-center gap-3">
            <img
              src={logo}
              alt="MocroVerse"
              className="h-14 w-14 shrink-0 object-contain"
              decoding="async"
            />
            <div>
              <h2 className="display-font text-base font-extrabold tracking-[0.22em]">
                <span className="holo-text">MOCROVERSE</span>
              </h2>
              <p className="-mt-0.5 text-[10px] font-medium uppercase tracking-[0.22em] text-zinc-500">
                Moroccan Gaming Network
              </p>
            </div>
          </div>

          <div className="my-auto max-w-md">
            <span className="chip border-cyan-500/30 text-cyan-200">
              <SparkleGlyph className="h-3 w-3" />
              The Moroccan gaming universe
            </span>
            <h1 className="display-font glitch-hover mt-4 text-5xl font-extrabold leading-[1.05] tracking-tight">
              Squad up.{" "}
              <span className="holo-text">Game on.</span>
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">
              Realtime chat, tournaments, clips, and LFG party codes — all in one
              dark neon arena built for Moroccan gamers.
            </p>

            <ul className="mt-8 space-y-3 text-sm">
              <Feature label="Realtime chat over Pusher" />
              <Feature label="Drop party codes on the LFG board" />
              <Feature label="Upload clips, react, climb the feed" />
              <Feature label="Login with Discord or Google in one tap" />
            </ul>
          </div>

          <div className="text-[11px] uppercase tracking-[0.22em] text-zinc-600">
            © {new Date().getFullYear()} MocroVerse · Built in Morocco
          </div>
        </aside>

        {/* Form side */}
        <main className="relative flex flex-1 items-center justify-center">
          {/* Mobile compact brand row */}
          <div className="absolute left-1/2 top-6 -translate-x-1/2 lg:hidden">
            <div className="flex items-center gap-2">
              <img
                src={logo}
                alt="MocroVerse"
                className="h-10 w-10 shrink-0 object-contain"
                decoding="async"
              />
              <span className="display-font text-sm font-extrabold tracking-[0.22em]">
                MOCRO<span className="text-gradient">VERSE</span>
              </span>
            </div>
          </div>

          <div className="w-full max-w-md">
            {emailSent ? (
              <CheckEmailCard
                email={email.trim().toLowerCase()}
                onBack={() => {
                  setEmailSent(false);
                  setIsLogin(true);
                  setPassword("");
                  setConfirmPassword("");
                }}
              />
            ) : (
            <div
              className="relative overflow-hidden rounded-2xl border border-purple-500/20 p-6 sm:p-8"
              style={{
                background: "rgba(10,10,25,0.85)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                boxShadow:
                  "0 0 60px rgba(124,58,237,0.18), inset 0 0 60px rgba(124,58,237,0.04)",
              }}
            >
              <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-violet-600/20 blur-3xl" />

              <div className="relative">
                <div className="mb-2 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                  {isLogin ? "Sign in" : "Create account"}
                </div>
                <h1 className="display-font text-2xl font-extrabold tracking-wide sm:text-3xl">
                  {isLogin ? (
                    <>
                      Welcome <span className="holo-text">back</span>
                    </>
                  ) : (
                    <>
                      Join the <span className="holo-text">arena</span>
                    </>
                  )}
                </h1>
                <p className="mt-1 text-xs text-zinc-500">
                  {isLogin
                    ? "Enter your credentials to continue."
                    : "Build your player profile in a minute."}
                </p>

                {/* Tabs */}
                <div className="mt-5 inline-flex rounded-2xl border border-white/10 bg-white/[0.04] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(true);
                      resetMessages();
                    }}
                    className={`relative rounded-xl px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] transition ${
                      isLogin ? "text-white" : "text-zinc-500 hover:text-zinc-200"
                    }`}
                  >
                    {isLogin && (
                      <span className="absolute inset-0 -z-0 rounded-xl bg-gradient-to-r from-violet-600/30 to-cyan-500/20 ring-1 ring-inset ring-cyan-500/30" />
                    )}
                    <span className="relative">Login</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(false);
                      resetMessages();
                    }}
                    className={`relative rounded-xl px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] transition ${
                      !isLogin ? "text-white" : "text-zinc-500 hover:text-zinc-200"
                    }`}
                  >
                    {!isLogin && (
                      <span className="absolute inset-0 -z-0 rounded-xl bg-gradient-to-r from-violet-600/30 to-cyan-500/20 ring-1 ring-inset ring-cyan-500/30" />
                    )}
                    <span className="relative">Register</span>
                  </button>
                </div>

                <form
                  className="mt-6 space-y-3.5"
                  onSubmit={handleSubmit}
                  autoComplete="off"
                  noValidate
                >
                  {!isLogin && (
                    <Field
                      icon={<UserGlyph className="h-4 w-4" />}
                      type="text"
                      placeholder="Username"
                      value={name}
                      onChange={onNameChange}
                      autoComplete="off"
                      name="mv_username"
                      spellCheck={false}
                    />
                  )}

                  <Field
                    icon={<MailGlyph className="h-4 w-4" />}
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={onEmailChange}
                    autoComplete="off"
                    name="mv_user_email"
                    spellCheck={false}
                    inputMode="email"
                  />

                  <Field
                    icon={<LockGlyph className="h-4 w-4" />}
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    value={password}
                    onChange={onPasswordChange}
                    autoComplete="new-password"
                    name="mv_pw"
                    rightSlot={
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="text-zinc-400 transition hover:text-zinc-200"
                        tabIndex={-1}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? (
                          <EyeOffGlyph className="h-4 w-4" />
                        ) : (
                          <EyeGlyph className="h-4 w-4" />
                        )}
                      </button>
                    }
                  />

                  {!isLogin && (
                    <PasswordRequirements strength={strength} />
                  )}

                  {!isLogin && (
                    <Field
                      icon={<LockGlyph className="h-4 w-4" />}
                      type={showPassword ? "text" : "password"}
                      placeholder="Confirm password"
                      value={confirmPassword}
                      onChange={onConfirmChange}
                      autoComplete="new-password"
                      name="mv_pw_confirm"
                    />
                  )}

                  {verifiedBanner && isLogin && (
                    <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-100 shadow-[0_0_25px_rgba(16,185,129,0.25)]">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/30 text-emerald-100">
                        <CheckGlyph className="h-3 w-3" />
                      </span>
                      <span>
                        Account activated! You can now login.{" "}
                        <span aria-hidden>✅</span>
                      </span>
                    </div>
                  )}

                  {error && (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                      {error}
                    </div>
                  )}
                  {success && (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                      {success}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || (!isLogin && !strength.valid)}
                    className="btn-neon group relative mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold uppercase tracking-[0.18em] text-white transition active:translate-y-px disabled:opacity-60"
                  >
                    <span className="absolute inset-0 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500" />
                    <span className="absolute -inset-px rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400 opacity-50 blur-md transition group-hover:opacity-90" />
                    <span className="absolute inset-0 overflow-hidden rounded-2xl">
                      <span className="absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-white/20 opacity-0 transition-all duration-700 group-hover:left-full group-hover:opacity-100" />
                    </span>
                    <span className="relative">
                      {loading
                        ? "Please wait…"
                        : isLogin
                        ? "Sign in"
                        : "Create account"}
                    </span>
                  </button>
                </form>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/10" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-500">
                    or continue with
                  </span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => beginOAuth("discord")}
                    className="group inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold tracking-wide text-white shadow-[0_0_25px_rgba(88,101,242,0.35)] transition hover:opacity-95 active:translate-y-px"
                    style={{ backgroundColor: "#5865F2" }}
                  >
                    <DiscordLogo className="h-5 w-5" />
                    Discord
                  </button>

                  <button
                    type="button"
                    onClick={() => beginOAuth("google")}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm font-bold tracking-wide text-zinc-800 shadow-[0_0_25px_rgba(255,255,255,0.08)] transition hover:bg-zinc-50 active:translate-y-px"
                  >
                    <GoogleLogo className="h-5 w-5" />
                    Google
                  </button>

                  <button
                    type="button"
                    onClick={() => beginOAuth("github")}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold tracking-wide text-white shadow-[0_0_25px_rgba(36,41,46,0.35)] transition hover:opacity-95 active:translate-y-px"
                    style={{ backgroundColor: "#24292e" }}
                  >
                    <GithubLogo className="h-5 w-5" />
                    GitHub
                  </button>

                  <button
                    type="button"
                    onClick={() => beginOAuth("steam")}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold tracking-wide text-white shadow-[0_0_25px_rgba(27,40,56,0.45)] transition hover:opacity-95 active:translate-y-px"
                    style={{ backgroundColor: "#1b2838" }}
                  >
                    <SteamLogo className="h-5 w-5" />
                    Steam
                  </button>
                </div>

                <div className="mt-6 text-center text-xs text-zinc-500">
                  {isLogin ? "No account yet?" : "Already have an account?"}{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(!isLogin);
                      resetMessages();
                    }}
                    className="font-semibold text-cyan-300 transition hover:text-cyan-200"
                  >
                    {isLogin ? "Register now" : "Sign in"}
                  </button>
                </div>
              </div>
            </div>
            )}

            <p className="mt-4 text-center text-[10px] uppercase tracking-[0.22em] text-zinc-600">
              Protected by Sanctum · Tokens stored locally
            </p>
          </div>
        </main>
      </div>

      {/* HUD corner brackets — frame the arena */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 h-8 w-8 border-l-2 border-t-2 border-purple-500/40" />
      <div className="pointer-events-none absolute right-4 top-4 z-10 h-8 w-8 border-r-2 border-t-2 border-purple-500/40" />
      <div className="pointer-events-none absolute bottom-4 left-4 z-10 h-8 w-8 border-b-2 border-l-2 border-cyan-500/40" />
      <div className="pointer-events-none absolute bottom-4 right-4 z-10 h-8 w-8 border-b-2 border-r-2 border-cyan-500/40" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Small UI bits                                                              */
/* -------------------------------------------------------------------------- */

function Field({ icon, rightSlot, ...inputProps }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink-950/60 px-3 py-2 transition focus-within:border-cyan-500/40 focus-within:ring-2 focus-within:ring-cyan-500/10">
      <span className="text-zinc-500">{icon}</span>
      <input
        {...inputProps}
        className="flex-1 bg-transparent py-2 text-sm text-white outline-none placeholder:text-zinc-500"
      />
      {rightSlot}
    </div>
  );
}

function CheckEmailCard({ email, onBack }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#2E75B6]/40 bg-[#1E3A5F] p-7 text-center shadow-[0_30px_120px_rgba(0,0,0,0.55)]">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.25]" />
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#2E75B6]/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-[#2E75B6]/30 blur-3xl" />

      <div className="relative">
        <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-[#2E75B6]/25 text-3xl ring-2 ring-[#2E75B6]/50 shadow-[0_0_45px_rgba(46,117,182,0.55)]">
          <span aria-hidden>📧</span>
        </div>

        <h1 className="display-font text-2xl font-extrabold tracking-[0.08em] text-white">
          Check your email!
        </h1>

        <p className="mt-3 text-sm text-[#bfdbfe]">
          We sent an activation link to
        </p>
        <p className="mt-1 break-all font-mono text-base font-bold tracking-wider text-white">
          {email || "your inbox"}
        </p>

        <p className="mt-4 text-xs leading-relaxed text-[#9ec5f0]">
          Click the link in your email to activate your MocroVerse account.
        </p>

        <div className="mt-6 rounded-xl border border-[#2E75B6]/40 bg-[#0f223a]/80 px-3 py-2 text-[11px] text-[#9ec5f0]">
          Tip: check your spam folder if you don&rsquo;t see it within a minute.
        </div>

        <button
          type="button"
          onClick={onBack}
          className="mt-6 inline-flex items-center gap-2 rounded-xl border border-[#2E75B6]/60 bg-[#2E75B6]/20 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-[#2E75B6]/30"
        >
          Back to sign in
        </button>
      </div>
    </div>
  );
}

function PasswordRequirements({ strength }) {
  const { score, total, checks } = strength;
  const pct = Math.round((score / total) * 100);
  const tone =
    score === total
      ? "from-emerald-400 to-cyan-400"
      : score >= 2
      ? "from-amber-400 to-fuchsia-500"
      : "from-rose-500 to-amber-400";
  const label =
    score === 0
      ? "Set a password"
      : score < total
      ? `${score}/${total} rules met`
      : "Password looks strong";
  return (
    <div className="rounded-xl border border-white/10 bg-ink-950/60 px-3 py-3">
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em]">
        <span className="text-zinc-300">Password security</span>
        <span
          className={`${
            score === total ? "text-emerald-300" : "text-zinc-400"
          }`}
        >
          {label}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
        <div
          className={`h-full bg-gradient-to-r ${tone} transition-[width]`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {checks.map((c) => (
          <li
            key={c.id}
            className={`flex items-center gap-2 text-[11px] transition ${
              c.pass ? "text-emerald-300" : "text-zinc-400"
            }`}
          >
            <span
              className={`grid h-4 w-4 place-items-center rounded-full border ${
                c.pass
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                  : "border-white/10 bg-white/[0.04] text-zinc-500"
              }`}
            >
              {c.pass ? (
                <CheckGlyph className="h-2.5 w-2.5" />
              ) : (
                <span className="block h-1 w-1 rounded-full bg-current" />
              )}
            </span>
            <span>{c.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Feature({ label }) {
  return (
    <li className="flex items-center gap-3 text-zinc-300">
      <span className="grid h-7 w-7 place-items-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-200">
        <CheckGlyph className="h-3.5 w-3.5" />
      </span>
      <span>{label}</span>
    </li>
  );
}

/* -------------------------------------------------------------------------- */
/*  Inline icons                                                               */
/* -------------------------------------------------------------------------- */

const SVG = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

function MailGlyph(props) {
  return (
    <svg {...SVG} {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

function LockGlyph(props) {
  return (
    <svg {...SVG} {...props}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function UserGlyph(props) {
  return (
    <svg {...SVG} {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </svg>
  );
}

function EyeGlyph(props) {
  return (
    <svg {...SVG} {...props}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffGlyph(props) {
  return (
    <svg {...SVG} {...props}>
      <path d="M3 3l18 18" />
      <path d="M10.5 6.2A10 10 0 0 1 22 12s-1.6 3.2-5 5.3" />
      <path d="M6.4 7.6A11.8 11.8 0 0 0 2 12s3.5 7 10 7c1.6 0 3.1-.4 4.5-1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}

function CheckGlyph(props) {
  return (
    <svg {...SVG} {...props}>
      <path d="m5 13 4 4 10-10" />
    </svg>
  );
}

function SparkleGlyph(props) {
  return (
    <svg {...SVG} {...props}>
      <path d="M12 3v5M12 16v5M3 12h5M16 12h5" />
      <path d="m6 6 3 3M15 15l3 3M18 6l-3 3M9 15l-3 3" />
    </svg>
  );
}

function DiscordLogo(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M20.317 4.369A19.79 19.79 0 0 0 16.558 3a14.74 14.74 0 0 0-.65 1.34 18.27 18.27 0 0 0-5.485 0A14.4 14.4 0 0 0 9.77 3 19.74 19.74 0 0 0 6.013 4.369C2.91 8.965 2.087 13.45 2.498 17.872a19.93 19.93 0 0 0 5.997 3.034c.485-.66.916-1.36 1.287-2.094a12.94 12.94 0 0 1-2.026-.972c.17-.124.337-.253.498-.386 3.89 1.804 8.099 1.804 11.94 0 .163.133.33.262.498.386-.65.385-1.33.713-2.028.973.371.733.802 1.434 1.287 2.093a19.86 19.86 0 0 0 6.001-3.034c.482-5.177-.815-9.62-3.685-13.503ZM9.51 15.328c-1.182 0-2.157-1.085-2.157-2.418 0-1.333.953-2.42 2.157-2.42 1.21 0 2.179 1.094 2.158 2.42 0 1.333-.953 2.418-2.158 2.418Zm4.98 0c-1.182 0-2.157-1.085-2.157-2.418 0-1.333.952-2.42 2.157-2.42 1.21 0 2.18 1.094 2.158 2.42 0 1.333-.948 2.418-2.158 2.418Z" />
    </svg>
  );
}

function GoogleLogo(props) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden {...props}>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.86-.07-1.49-.22-2.15H12v3.85h6.6c-.13 1.07-.85 2.69-2.45 3.78l-.02.15 3.55 2.75.25.02c2.26-2.09 3.56-5.16 3.56-8.4Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.92l-3.78-2.92c-1.02.71-2.39 1.21-4.15 1.21-3.17 0-5.86-2.09-6.82-4.98l-.14.01-3.69 2.86-.05.13C2.97 21.45 7.13 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.18 14.39A7.4 7.4 0 0 1 4.77 12c0-.83.15-1.63.4-2.39l-.01-.16L1.42 6.55l-.12.06A11.94 11.94 0 0 0 0 12c0 1.94.47 3.78 1.3 5.39l3.88-3Z"
      />
      <path
        fill="#EB4335"
        d="M12 4.74c2.25 0 3.77.97 4.63 1.78l3.39-3.31C17.94 1.21 15.24 0 12 0 7.13 0 2.97 2.55 1.3 6.61l3.87 3c.97-2.89 3.66-4.87 6.83-4.87Z"
      />
    </svg>
  );
}

// Official GitHub mark — single-path "Octocat" silhouette. Uses currentColor
// so it inherits the button's white text colour.
function GithubLogo(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.88-1.54-3.88-1.54-.52-1.34-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.4-5.25 5.69.41.35.78 1.05.78 2.12 0 1.53-.01 2.76-.01 3.13 0 .31.21.67.8.56 4.57-1.53 7.85-5.83 7.85-10.91C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

// Official Steam logomark — circle wordmark adapted as monochrome glyph.
// `currentColor` so it picks up the button's white text colour.
function SteamLogo(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M12 0C5.61 0 .39 4.99.02 11.27l6.43 2.66a3.39 3.39 0 0 1 1.91-.59c.06 0 .12 0 .17.01l2.86-4.14V9.15c0-2.5 2.03-4.52 4.53-4.52s4.52 2.03 4.52 4.52a4.53 4.53 0 0 1-4.69 4.52l-4.07 2.9c0 .05.01.1.01.15a3.41 3.41 0 0 1-6.81.12L1.27 14.9C2.7 19.99 7.41 24 12 24c6.63 0 12-5.37 12-12S18.63 0 12 0ZM7.55 18.21l-1.47-.61a2.54 2.54 0 0 0 1.32 1.27 2.55 2.55 0 0 0 3.34-1.37 2.55 2.55 0 0 0-1.37-3.34 2.55 2.55 0 0 0-1.95.05l1.52.63a1.88 1.88 0 0 1-1.45 3.47Zm10.84-9.05a3.01 3.01 0 0 1-3.01 3.01 3.02 3.02 0 0 1-3.02-3.01 3.02 3.02 0 0 1 3.02-3.02 3.01 3.01 0 0 1 3.01 3.02Zm-5.27-.01a2.26 2.26 0 1 1 4.52 0 2.26 2.26 0 0 1-4.52 0Z" />
    </svg>
  );
}
