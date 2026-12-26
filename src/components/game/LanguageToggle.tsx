import { forwardRef } from "react";
import { motion } from "framer-motion";
import { Globe } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const LanguageToggle = forwardRef<HTMLButtonElement>((_, ref) => {
  const { lang, setLang, t } = useLanguage();
  const toggle = () => setLang(lang === "ar" ? "en" : "ar");

  return (
    <motion.button
      ref={ref}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.5 }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={toggle}
      className="fixed top-4 right-4 z-50 h-8 px-3 rounded-full bg-card/90 backdrop-blur-md border border-border/40 flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-all text-[11px] hover:border-border/60"
    >
      <Globe size={12} />
      <span className="font-semibold">{t("lang.switch")}</span>
    </motion.button>
  );
});

LanguageToggle.displayName = "LanguageToggle";

export default LanguageToggle;
