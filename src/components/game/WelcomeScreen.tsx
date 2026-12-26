import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ParticleBackground from "./ParticleBackground";
import SplitLayout from "./welcome-variants/SplitLayout";

interface WelcomeScreenProps {
  onCreateRoom?: (playerName: string) => void;
  onJoinRoom?: () => void;
}

const WelcomeScreen = ({ onCreateRoom, onJoinRoom }: WelcomeScreenProps) => {
  // The logo intro plays once per browser session, not on every return to home.
  const [isLoading, setIsLoading] = useState(() => { try { return !sessionStorage.getItem("betweenatna:intro"); } catch { return false; } });

  useEffect(() => {
    if (!isLoading) return;
    try { sessionStorage.setItem("betweenatna:intro", "1"); } catch { /* ignore */ }
    const timer = setTimeout(() => setIsLoading(false), 1800);
    return () => clearTimeout(timer);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="fixed inset-0 w-full h-full"
    >
      <ParticleBackground variant="dots" />

      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div
            key="loader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95, filter: "blur(8px)" }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 flex items-center justify-center z-50"
          >
            <div className="flex flex-col items-center gap-6">
              {/* Logo reveal */}
              <motion.div className="flex items-center gap-[1px]" dir="ltr">
                {"betweenatna".split("").map((letter, i) => (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    transition={{
                      delay: 0.15 + i * 0.07,
                      duration: 0.5,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`text-4xl sm:text-5xl font-black tracking-[-0.04em] lowercase select-none ${
                      i >= 7 ? "text-gradient-accent" : "text-foreground"
                    }`}
                  >
                    {letter}
                  </motion.span>
                ))}
              </motion.div>

              {/* Pulse bar */}
              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ delay: 1, duration: 0.6, ease: "easeOut" }}
                className="w-24 h-[2px] rounded-full bg-gradient-accent origin-left"
              />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="fixed inset-0"
          >
            <SplitLayout onCreateRoom={onCreateRoom} onJoinRoom={onJoinRoom} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Made by */}
      <AnimatePresence>
        {!isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="fixed bottom-0 left-0 right-0 pb-[max(1rem,env(safe-area-inset-bottom))] text-center z-10"
          >
            <div dir="ltr" className="flex items-center justify-center gap-2 text-xs text-muted-foreground font-medium tracking-wide">
              <a href="https://www.instagram.com/arbw_13/" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors inline-block px-1.5 py-2.5 hover:underline underline-offset-[3px]">
                Made by Mohammed
              </a>
              <span className="opacity-40">•</span>
              <a href="https://ko-fi.com/arbw_13" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors inline-block px-1.5 py-2.5 hover:underline underline-offset-[3px]">
                ☕ Buy me a coffee
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default WelcomeScreen;
