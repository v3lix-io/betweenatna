import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Link2, HelpCircle, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/i18n/LanguageContext";


interface SharedFormProps {
  onCreateRoom?: (playerName: string) => void | Promise<void>;
  onJoinRoom?: () => void;
  cardClassName?: string;
  buttonClassName?: string;
}

const SharedForm = ({ onCreateRoom, onJoinRoom, cardClassName = "", buttonClassName = "" }: SharedFormProps) => {
  const [name, setName] = useState("");
  const [showHowTo, setShowHowTo] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitCreate = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    try { await onCreateRoom?.(name.trim()); } finally { setBusy(false); }
  };
  const { t, isRTL } = useLanguage();

  const steps = [
    { title: t("welcome.step1.title"), desc: t("welcome.step1.desc"), emoji: "🏠" },
    { title: t("welcome.step2.title"), desc: t("welcome.step2.desc"), emoji: "🔗" },
    { title: isRTL ? "جاوبو" : "Answer", desc: isRTL ? "كل واحد يجاوب على السؤال" : "Each player answers the same question independently", emoji: "✍️" },
    { title: t("welcome.step3.title"), desc: isRTL ? "كنحللو الأجوبة ديالكم وكنعطيوكم حكم ساخر 🔥" : "Your answers get analyzed and roasted with a savage verdict 🔥", emoji: "⚖️" },
  ];


  return (
    <>
      <div className={`bg-card rounded-[20px] border border-border/80 p-[26px] px-6 space-y-[22px] card-interactive ${cardClassName}`}>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[22px] font-extrabold leading-[1.35] text-foreground">
              {t("welcome.startTitle")}
            </h2>
            <button
              onClick={() => setShowHowTo(true)}
              className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground hover:text-primary transition-colors rounded-lg px-3 py-2 min-h-9 -me-2 hover:bg-muted/45"
            >
              <HelpCircle size={14} />
              <span className="font-semibold">{t("welcome.howToPlay")}</span>
            </button>
          </div>
          <p className="text-sm text-muted-foreground leading-[1.75] mt-1">
            {t("welcome.startDesc")}
          </p>
        </div>

        <div className="space-y-2">
          <label className={`text-xs font-semibold text-muted-foreground uppercase tracking-[0.06em] mb-0 ${isRTL ? "text-right block" : ""}`}>
            {t("welcome.nameLabel")}
          </label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={50}
            placeholder={t("welcome.namePlaceholder")}
            className={`bg-muted/20 border-border/90 text-foreground placeholder:text-muted-foreground/60 text-base h-14 sm:h-12 rounded-[14px] px-[18px] focus-visible:bg-card focus-visible:border-primary/55 focus-visible:ring-[3px] focus-visible:ring-primary/25 transition-all ${isRTL ? "text-right" : ""}`}
            onKeyDown={(e) => {
              if (e.key === "Enter") void submitCreate();
            }}
          />
        </div>


        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => void submitCreate()}
          disabled={!name.trim() || busy}
          className={`w-full h-14 text-base font-extrabold bg-gradient-accent text-primary-foreground rounded-[14px] flex items-center justify-center gap-2 disabled:opacity-45 disabled:saturate-[0.55] disabled:shadow-none hover:brightness-105 transition-all glow-accent shimmer ${buttonClassName}`}
        >
          {t("welcome.createRoom")}
          <ArrowRight size={16} className="rtl:rotate-180" />
        </motion.button>

        <div className="relative py-0.5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full h-px bg-[linear-gradient(90deg,transparent,hsl(var(--border)/0.9)_30%,hsl(var(--border)/0.9)_70%,transparent)]" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-card px-4 text-[11px] text-muted-foreground/70 uppercase tracking-[0.2em] font-medium">
              {isRTL ? "أو" : "or"}
            </span>
          </div>
        </div>

        <button
          onClick={onJoinRoom}
          className="w-full flex items-center justify-center gap-2 text-[15px] text-muted-foreground hover:text-foreground transition-all min-h-[52px] rounded-[14px] hover:bg-muted/45 font-semibold"
        >
          <Link2 size={14} />
          {t("welcome.haveCode")}
        </button>
      </div>

      {/* How to Play Modal */}
      <AnimatePresence>
        {showHowTo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4"
            onClick={() => setShowHowTo(false)}
          >
            <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="relative bg-card border border-border/80 rounded-[20px] p-6 sm:p-8 w-full max-w-md space-y-5 card-interactive"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-foreground">{t("welcome.howToPlay")}</h3>
                <button
                  onClick={() => setShowHowTo(false)}
                  className="text-muted-foreground hover:text-foreground transition-colors p-2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-muted/45"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-4">
                {steps.map((step, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: isRTL ? 20 : -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + i * 0.1 }}
                    className={`flex items-start gap-3 ${isRTL ? "flex-row-reverse text-right" : ""}`}
                  >
                    <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-lg">
                      {step.emoji}
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-foreground">{step.title}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowHowTo(false)}
                className="w-full h-[52px] text-sm font-bold bg-gradient-accent text-primary-foreground rounded-[14px]"
              >
                {isRTL ? "فهمت! 🔥" : "Got it! 🔥"}
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default SharedForm;
