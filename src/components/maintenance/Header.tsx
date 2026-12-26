import { Button } from "@/components/ui/button";
import { Globe } from "lucide-react";

export type Language = "ar" | "en";

interface HeaderProps {
  lang: Language;
  onToggleLang: () => void;
}

export function Header({ lang, onToggleLang }: HeaderProps) {
  return (
    <header
      dir="ltr"
      className="relative z-30 flex w-full shrink-0 items-center justify-between px-5 py-3 sm:px-8 sm:py-4"
    >
      {/* Always top-left regardless of RTL/LTR page language */}
      <a
        href="/"
        className="font-display-en text-xl font-extrabold tracking-normal whitespace-nowrap shrink-0 bg-gradient-to-r waiting-1 waiting-2 waiting-3 bg-clip-text text-transparent transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 waiting-4 rounded-md px-1"
      >
        betweenatna
      </a>

      {/* Always top-right regardless of RTL/LTR page language */}
      <Button variant="ghost"
        type="button"
        onClick={onToggleLang}
        aria-label={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
        className="inline-flex h-9 items-center gap-2 rounded-full border waiting-5 waiting-6 px-3.5 text-xs font-semibold waiting-7 backdrop-blur-md transition-all duration-150 waiting-8 waiting-9 waiting-10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 waiting-4 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Globe className="h-3.5 w-3.5 waiting-11" />
        <span>{lang === "ar" ? "EN" : "العربية"}</span>
      </Button>
    </header>
  );
}
