import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import AppRouter from "./routes/AppRouter";

export default function App() {
  const { i18n } = useTranslation();

  // Keep the document direction/lang in sync with the active language so
  // Arabic flips the whole UI to RTL — runs on load and on every switch.
  useEffect(() => {
    const lang = (i18n.language || "en").split("-")[0];
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [i18n.language]);

  return <AppRouter />;
}
