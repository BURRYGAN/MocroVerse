import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import api from "../services/api";

const QUICK_QUESTIONS = [
  "Best Valorant agents? 🎯",
  "How to rank up? 📈",
  "CS2 tips for beginners 💣",
  "Build a team for FIFA ⚽",
];

function nowTime() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MocroBot() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [messages, setMessages] = useState(() => [
    { role: "bot", text: t("mocrobot.welcome"), time: nowTime() },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const endRef = useRef(null);
  const inputRef = useRef(null);

  // Keep the latest message in view.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isLoading]);

  // Focus the composer whenever the window opens.
  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  const open = () => {
    setIsOpen(true);
    setHasOpened(true);
  };

  const send = async (raw) => {
    const text = raw.trim();
    if (!text || isLoading) return;

    setMessages((prev) => [
      ...prev,
      { role: "user", text, time: nowTime() },
    ]);
    setInputValue("");
    setIsLoading(true);

    try {
      const res = await api.post("/api/mocrobot/chat", { message: text });
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: res.data?.reply || "I could not process that. Try again! 🎮",
          time: nowTime(),
        },
      ]);
    } catch (err) {
      const reply =
        err?.response?.status === 429
          ? t("mocrobot.rateLimit")
          : err?.response?.data?.reply || t("mocrobot.offline");
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: reply, time: nowTime() },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    send(inputValue);
  };

  const pickQuestion = (q) => {
    setInputValue(q);
    inputRef.current?.focus();
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={open}
        aria-label="Open MocroBot gaming assistant"
        className="fixed bottom-6 right-6 z-50 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-500 text-2xl shadow-2xl shadow-violet-900/40 transition hover:scale-105"
      >
        {!hasOpened && (
          <span className="absolute inset-0 animate-ping rounded-full bg-fuchsia-500/40" />
        )}
        <span className="relative">🤖</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex max-h-[calc(100vh-3rem)] w-[calc(100vw-3rem)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-app shadow-2xl sm:w-96">
      {/* Header */}
      <div className="flex items-center gap-3 bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 px-4 py-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15 text-lg">
          🤖
        </span>
        <div className="min-w-0 flex-1">
          <p className="display-font text-sm font-extrabold tracking-wide text-white">
            {t("mocrobot.title")}
          </p>
          <p className="truncate text-[11px] text-white/80">
            {t("mocrobot.subtitle")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Close MocroBot"
          className="grid h-8 w-8 place-items-center rounded-lg text-white/90 transition hover:bg-white/15"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {/* Messages */}
      <div className="h-96 max-h-[60vh] space-y-3 overflow-y-auto bg-white/[0.02] p-4">
        {messages.map((m, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className={`flex items-end gap-2 ${
              m.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {m.role === "bot" && (
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-cyan-500 text-sm">
                🤖
              </span>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                m.role === "user"
                  ? "rounded-br-md bg-violet-600 text-white"
                  : "rounded-bl-md border border-white/10 bg-white/[0.05] text-zinc-100"
              }`}
            >
              <p className="whitespace-pre-wrap break-words">{m.text}</p>
              <p
                className={`mt-1 text-[10px] ${
                  m.role === "user" ? "text-white/60" : "text-zinc-500"
                }`}
              >
                {m.time}
              </p>
            </div>
          </motion.div>
        ))}

        {messages.length <= 1 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => pickQuestion(q)}
                className="rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-200 transition hover:border-violet-500/50 hover:bg-violet-500/20"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {isLoading && (
          <div className="flex items-end gap-2">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-cyan-500 text-sm">
              🤖
            </span>
            <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.05] px-3 py-2.5">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-400" />
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-400 [animation-delay:150ms]" />
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-400 [animation-delay:300ms]" />
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={onSubmit}
        className="flex items-center gap-2 border-t border-white/10 bg-app p-3"
      >
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          maxLength={500}
          autoComplete="off"
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={t("mocrobot.placeholder")}
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/10"
        />
        <button
          type="submit"
          disabled={isLoading || !inputValue.trim()}
          aria-label="Send message"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-600 text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
          </svg>
        </button>
      </form>
    </div>
  );
}
