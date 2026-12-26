import { useState, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Sun, Moon } from "lucide-react";

const ThemeSelector = () => {
  const [isDark, setIsDark] = useState(() => {
    let stored: string | null = null;
    try { stored = localStorage.getItem("theme-mode"); } catch { /* storage unavailable */ }
    if (stored) return stored === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const [showFlash, setShowFlash] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.removeAttribute("data-theme");
    try { localStorage.setItem("theme-mode", isDark ? "dark" : "light"); } catch { /* storage unavailable */ }
  }, [isDark]);

  const toggle = () => {
    if (reducedMotion) { setIsDark(!isDark); return; }
    setShowFlash(true);
    setTimeout(() => {
      setIsDark(!isDark);
    }, 80);
    setTimeout(() => setShowFlash(false), 600);
  };

  return (
    <>
      {/* Full-screen flash overlay for smooth theme transition */}
      <AnimatePresence>
        {showFlash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="fixed inset-0 z-[100] pointer-events-none bg-background/10"
          />
        )}
      </AnimatePresence>

      <Button variant="outline" size="icon"
        onClick={toggle}
        className="game-theme-control fixed z-50 h-11 w-11 rounded-full bg-card/90 backdrop-blur-md border-border/40 hover:border-border/60"
        aria-label="Toggle theme"
        title="Toggle theme"
      >
        <AnimatePresence mode="wait">
          {isDark ? (
            <motion.div
              key="sun"
              initial={{ rotate: -120, opacity: 0, scale: 0 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: 120, opacity: 0, scale: 0 }}
              transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
            >
              <Sun size={14} className="text-muted-foreground" />
            </motion.div>
          ) : (
            <motion.div
              key="moon"
              initial={{ rotate: 120, opacity: 0, scale: 0 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: -120, opacity: 0, scale: 0 }}
              transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
            >
              <Moon size={14} className="text-muted-foreground" />
            </motion.div>
          )}
        </AnimatePresence>
      </Button>
    </>
  );
};

export default ThemeSelector;
