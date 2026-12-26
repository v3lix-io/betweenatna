import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Coffee, Instagram, RefreshCw } from "lucide-react";
import { AudioLyricsPlayer } from "@/components/maintenance/AudioLyricsPlayer";
import { Header } from "@/components/maintenance/Header";
import { useLanguage } from "@/i18n/LanguageContext";
import { maintenanceRequest } from "@/lib/maintenance";
import { Button } from "@/components/ui/button";

export default function Maintenance() {
  const { lang, setLang } = useLanguage();
  const [isChecking, setIsChecking] = useState(false);
  const [feedback, setFeedback] = useState<"down" | "error" | null>(null);
  const reducedMotion = useReducedMotion();
  const isAr = lang === "ar";

  useEffect(() => {
    document.documentElement.lang = lang;
    if (!document.querySelector('[data-waiting-fonts]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.dataset.waitingFonts = "true";
      link.href = "https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=Outfit:wght@500;600;700;800&display=swap";
      document.head.appendChild(link);
    }
  }, [lang]);

  const checkMaintenanceStatus = useCallback(async (manual = false) => {
    if (manual) { setIsChecking(true); setFeedback(null); }
    try {
      const data = await maintenanceRequest({ action: "status" });
      if (!data.active && (manual || window.location.pathname !== "/maintenance")) {
        window.location.assign("/");
        return;
      }
      if (manual && data.active) setFeedback("down");
    } catch {
      if (manual) setFeedback("error");
    } finally {
      if (manual) setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    void checkMaintenanceStatus();
    const interval = window.setInterval(() => void checkMaintenanceStatus(), 3000);
    return () => window.clearInterval(interval);
  }, [checkMaintenanceStatus]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  return (
    <div className="waiting-page waiting-calm relative flex min-h-dvh w-full flex-col waiting-12 waiting-29">
      <Header lang={lang} onToggleLang={() => setLang(isAr ? "en" : "ar")} />
      <main className="relative mx-auto flex w-full max-w-lg flex-1 items-center justify-center px-6 py-8">
        <motion.section
          dir={isAr ? "rtl" : "ltr"}
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
          className={`flex w-full flex-col items-center text-center ${isAr ? "font-display-ar" : "font-display-en"}`}
        >
          <motion.div aria-hidden="true"
            animate={reducedMotion ? {} : { opacity: [0.65, 1, 0.65] }}
            transition={{ duration: 6, repeat: Infinity, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="mb-6 waiting-coffee"
          ><Coffee className="h-12 w-12" strokeWidth={1.25} /></motion.div>
          <p className="mb-3 text-xs font-medium waiting-20">{isAr ? "استراحة صيانة" : "Maintenance break"}</p>
          <h1 className="text-2xl font-semibold leading-snug waiting-18 sm:text-3xl text-balance">
            {isAr ? "الفهاماطور مشى يتقهوى." : "Fhamateur is on a coffee break."}
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed waiting-20 text-balance">
            {isAr ? "ريح شوية، خود شي قهوة، غير نصلحو شي حوايج ونرجعو." : "Take a break, grab a coffee. Just tuning a few things and we'll be right back."}
          </p>
          <div className="mt-7 flex w-full flex-col items-center">
            <Button variant="ghost" disabled={isChecking} onClick={() => void checkMaintenanceStatus(true)}
              className="h-10 max-w-full gap-2 rounded-lg border waiting-5 waiting-20 waiting-16 waiting-17 px-4 text-xs font-medium whitespace-normal">
              <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${isChecking ? "animate-spin" : ""}`} />
              {isChecking ? (isAr ? "كنشوفو…" : "Checking…") : (isAr ? "شوف واش رجع الفهاماطور" : "Is Fhamateur back?")}
            </Button>
            <div className="mt-3 min-h-[48px] w-full" role="status" aria-live="polite">
              <AnimatePresence mode="wait">
                {feedback && <motion.p key={feedback}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.25, ease: [0.25, 0.46, 0.45, 0.94] }}
                  className="text-xs leading-relaxed waiting-20">
                  {feedback === "down"
                    ? (isAr ? "مزال كيشرب فـ القهوة، صبّر شوية وراجعين ☕" : "Still on coffee break! Hang tight, back shortly ☕")
                    : (isAr ? "ما قدرناش نشوفو دابا، عاود جرّب من بعد شوية." : "Couldn't check right now. Please try again shortly.")}
                </motion.p>}
              </AnimatePresence>
            </div>
          </div>
          <div className="mt-4 w-full"><AudioLyricsPlayer lang={lang} /></div>
        </motion.section>
      </main>
      <footer dir="ltr" className="flex shrink-0 justify-center px-4 py-4">
        <a href="https://www.instagram.com/arbw_13/" target="_blank" rel="noopener noreferrer"
          className="font-display-en inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs waiting-20 waiting-10">
          Made by Mohammed <Instagram className="h-3.5 w-3.5" />
        </a>
      </footer>
    </div>
  );
}
