import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import logo from "../assets/logo.png";
import { setAuthToken } from "../services/api";
import { refreshEchoAuth } from "../services/echo";
import { setCachedAvatar } from "../utils/auth";
import { avatarFromProfile } from "../utils/media";

export default function AuthCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const errorParam = params.get("error");
    const token = params.get("token");
    const userRaw = params.get("user");

    const fail = (msg) => {
      setError(msg);
      return setTimeout(
        () => navigate("/auth?error=oauth", { replace: true }),
        1200
      );
    };

    let timer;
    if (errorParam || !token || !userRaw) {
      timer = setTimeout(
        () => fail(errorParam || "Missing token or user."),
        0
      );
    } else {
      try {
        const user = JSON.parse(userRaw);
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
        setAuthToken(token);

        const url = avatarFromProfile(user?.profile);
        if (url) setCachedAvatar(url);

        refreshEchoAuth();

        timer = setTimeout(() => navigate("/", { replace: true }), 200);
      } catch {
        timer = setTimeout(() => fail("Invalid login payload."), 0);
      }
    }
    return () => clearTimeout(timer);
  }, [params, navigate]);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink-950 text-white">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.5]" />
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl" />

      <div className="panel-strong relative z-10 w-full max-w-sm p-8 text-center">
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500 shadow-[0_0_45px_rgba(124,58,237,0.5)]">
          <img src={logo} alt="" className="h-10 w-10" decoding="async" />
        </div>
        {error ? (
          <>
            <h1 className="display-font text-lg font-extrabold tracking-[0.18em]">
              Sign-in failed
            </h1>
            <p className="mt-1 text-sm text-rose-300">{error}</p>
            <p className="mt-3 text-xs text-zinc-500">
              Redirecting you back to login…
            </p>
          </>
        ) : (
          <>
            <h1 className="display-font text-lg font-extrabold tracking-[0.18em]">
              Signing you in
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Connecting to MocroVerse…
            </p>
            <div className="mx-auto mt-5 h-1.5 w-40 overflow-hidden rounded-full bg-white/[0.06]">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
