import type { ReactNode } from "react";
import { Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/i18n/LanguageContext";

export default function MaintenanceShell({ children, controls }: { children: ReactNode; controls?: ReactNode }) {
  const { lang, setLang } = useLanguage();
  return <div className="dark maintenance-shell min-h-dvh bg-background text-foreground flex flex-col" dir={lang === "en" ? "ltr" : "rtl"}>
    <header className="relative z-10 border-b border-border/60">
      <div className="max-w-6xl mx-auto px-5 sm:px-10 min-h-20 flex items-center justify-between gap-4">
        <p dir="ltr" className="text-2xl font-extrabold text-gradient-accent">betweenatna</p>
        <div className="flex items-center gap-2">{controls}<Button size="icon" variant="ghost" title={lang === "en" ? "الدارجة" : "English"} aria-label={lang === "en" ? "Switch to Darija" : "Switch to English"} onClick={() => setLang(lang === "en" ? "ar" : "en")}><Globe /></Button></div>
      </div>
    </header>
    {children}
    <footer className="relative z-10 px-5 py-6 mt-auto text-center text-xs text-muted-foreground"><a dir="ltr" href="https://instagram.com/arbw_13" target="_blank" rel="noreferrer" className="hover:text-primary">Made by Mohammed</a></footer>
  </div>;
}