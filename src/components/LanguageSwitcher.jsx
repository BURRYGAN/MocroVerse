import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";

const languages = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "ar", label: "العربية", flag: "🇲🇦" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
];

export default function LanguageSwitcher({ compact = false }) {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  // i18n.language can be a regional code like "en-US" — match on the base.
  const baseLang = (i18n.language || "en").split("-")[0];
  const current =
    languages.find((l) => l.code === baseLang) || languages[0];

  const changeLanguage = (code) => {
    // The document dir/lang (incl. RTL for Arabic) is synced by the effect
    // in App.jsx that watches i18n.language — no DOM mutation needed here.
    i18n.changeLanguage(code);
    setOpen(false);
  };

  // Close the dropdown when clicking anywhere outside it.
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={dropdownRef} className="relative">
      {/* Current language button */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-2 rounded-xl
                   bg-gray-800/80 border border-purple-500/30
                   hover:border-purple-500/60 hover:bg-gray-700/80
                   transition-all duration-200 font-medium text-white ${
                     compact ? "px-2 py-1.5 text-xs" : "px-4 py-2.5 text-sm"
                   }`}
      >
        <span className={compact ? "text-sm" : "text-lg"}>{current.flag}</span>
        <span>{compact ? current.code.toUpperCase() : current.label}</span>
        <svg
          className={`${compact ? "h-3 w-3" : "h-4 w-4"} text-gray-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className="absolute top-full mt-2 left-0 z-50 w-48
                     bg-gray-900 border border-purple-500/30
                     rounded-2xl overflow-hidden shadow-2xl
                     shadow-purple-500/10"
        >
          {languages.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => changeLanguage(lang.code)}
              className={`w-full flex items-center gap-3 px-4 py-3
                         text-sm transition-all duration-150
                         ${
                           baseLang === lang.code
                             ? "bg-purple-500/20 text-purple-300 font-semibold"
                             : "text-gray-300 hover:bg-gray-800 hover:text-white"
                         }`}
            >
              <span className="text-xl">{lang.flag}</span>
              <span>{lang.label}</span>
              {baseLang === lang.code && (
                <span className="ml-auto text-purple-400">✓</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
