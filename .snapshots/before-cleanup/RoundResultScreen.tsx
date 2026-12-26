import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ThumbsDown, Flame, Skull } from "lucide-react";
import confetti from "canvas-confetti";
import AnimatedCounter from "./AnimatedCounter";
import Judge from "./Judge";
import { useLanguage } from "@/i18n/LanguageContext";
import { useSoundEffects } from "@/hooks/useSoundEffects";
import { QUESTION_TYPE_META, type PlayerScores, type QuestionType } from "@/types/game";

const EASE = [0.25, 0.46, 0.45, 0.94] as const;

const INTENSITY_LABELS = {
  ar: ["", "تقشاب خفيف", "روست ذكي", "روست قاسح", "إعدام"],
  en: ["", "Light tease", "Smart roast", "Brutal roast", "Savage execution"],
};

const IntensityMeter = ({ level, lang }: { level?: number; lang: string }) => {
  if (!level) return null;
  const l = Math.min(4, Math.max(1, level));
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground" title={INTENSITY_LABELS[lang === "ar" ? "ar" : "en"][l]}>
      <span className="flex gap-0.5" aria-hidden>
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={`h-1.5 w-3 rounded-full ${n <= l ? "bg-primary" : "bg-muted"}`} />
        ))}
      </span>
      {INTENSITY_LABELS[lang === "ar" ? "ar" : "en"][l]}
    </span>
  );
};

interface RoundResultScreenProps {
  roundNumber: number;
  player1Name: string;
  player2Name: string;
  player1Scores: PlayerScores;
  player2Scores: PlayerScores;
  coupleVerdict: string;
  compatibilityScore: number;
  onNext: () => void;
  isLastRound: boolean;
  question?: string;
  player1Answer?: string;
  player2Answer?: string;
  onRateRound?: (rating: "soft" | "perfect" | "hard") => void;
  questionType?: string;
  canAdvance?: boolean;
}

const RoundResultScreen = ({
  roundNumber, player1Name, player2Name,
  player1Scores, player2Scores,
  coupleVerdict,
  compatibilityScore, onNext, isLastRound,
  question, player1Answer, player2Answer,
  onRateRound, questionType, canAdvance = true,
}: RoundResultScreenProps) => {
  const [showVerdict, setShowVerdict] = useState(false);
  const [rated, setRated] = useState(false);
  const { t, lang } = useLanguage();
  const { playReveal, playConfetti: playConfettiSound } = useSoundEffects();

  useEffect(() => {
    playConfettiSound();
    confetti({ particleCount: 40, spread: 70, origin: { x: 0.5, y: 0.5 }, colors: ["#E03367", "#7C3AED", "#A855F7"], gravity: 0.7, scalar: 0.8 });
    const timer = setTimeout(() => { setShowVerdict(true); playReveal(); }, 1300);
    return () => clearTimeout(timer);
  }, [playConfettiSound, playReveal]);

  const handleRate = (rating: "soft" | "perfect" | "hard") => {
    if (rated) return;
    setRated(true);
    onRateRound?.(rating);
  };

  const typeMeta = questionType ? QUESTION_TYPE_META[questionType as QuestionType] : null;
  const headline = player1Scores?.joint_headline || "";
  const cmp = player1Scores?.comparison || null;
  const comparisonItems = [
    ...(cmp?.similarities || []).slice(0, 2).map((text) => ({ icon: "🤝", text })),
    ...(cmp?.differences || []).slice(0, 2).map((text) => ({ icon: "↔️", text })),
    ...(cmp?.contradictions || []).slice(0, 1).map((text) => ({ icon: "🧩", text })),
  ].filter((c) => typeof c.text === "string" && c.text.trim());

  const scoreEmoji = compatibilityScore >= 70 ? "🔥" : compatibilityScore >= 40 ? "⚡" : "🌶️";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center min-h-screen min-h-[100dvh] px-4 sm:px-5 py-6 sm:py-8 gap-4 sm:gap-5 overflow-y-auto"
    >
      {/* Round badge */}
      <motion.div initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="badge-pill">
        {t("result.roundTitle", { n: roundNumber })}
      </motion.div>

      {/* Instant stamp */}
      <motion.div
        initial={{ scale: 2.4, rotate: -14, opacity: 0 }}
        animate={{ scale: 1, rotate: -6, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 14 }}
        className={`px-5 py-2 rounded-xl border-4 font-black text-xl tracking-tight ${compatibilityScore >= 60 ? "border-emerald-500 text-emerald-500" : compatibilityScore >= 35 ? "border-amber-500 text-amber-500" : "border-destructive text-destructive"}`}
      >
        {compatibilityScore >= 60 ? "توافق تام 🤝" : compatibilityScore >= 35 ? "نص نص 😬" : "قصف متبادل 💥"}
      </motion.div>

      {/* Score Card */}
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, type: "spring", stiffness: 150, damping: 15 }}
        className="bg-card border border-border/50 rounded-2xl p-6 sm:p-8 text-center w-full max-w-md card-interactive relative overflow-hidden border-gradient"
      >
        <div className="absolute inset-0 bg-gradient-subtle opacity-40" />
        <div className="relative z-10">
          <p className="text-[11px] text-muted-foreground mb-2 uppercase tracking-[0.2em] font-bold">{t("result.compatibility")}</p>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.15, 1] }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="text-6xl sm:text-7xl font-black text-gradient-accent tracking-tighter score-display flex items-center justify-center gap-2"
          >
            <AnimatedCounter value={compatibilityScore} delay={0.4} duration={1.5} />
            <span className="text-3xl">{scoreEmoji}</span>
          </motion.div>
        </div>
      </motion.div>

      {/* Question recap */}
      {question && (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, ease: EASE }}
          className="w-full max-w-md text-center space-y-2 px-1">
          {typeMeta && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
              <span>{typeMeta.emoji}</span>{lang === "ar" ? typeMeta.ar : typeMeta.en}
            </span>
          )}
          <p className="text-[17px] font-semibold text-foreground leading-relaxed">{question}</p>
        </motion.div>
      )}

      {/* Individual analyses */}
      {[
        { name: player1Name, answer: player1Answer, s: player1Scores, tone: "primary", delay: 0.5 },
        { name: player2Name, answer: player2Answer, s: player2Scores, tone: "secondary", delay: 0.9 },
      ].map((p, i) => (
        <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: p.delay, duration: 0.5, ease: EASE }}
          className="bg-card border border-border/50 rounded-2xl p-4 w-full max-w-md space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className={`text-[12px] font-bold uppercase tracking-[0.12em] ${p.tone === "primary" ? "text-primary" : "text-secondary"}`}>{p.name}</p>
            <IntensityMeter level={p.s?.roast_intensity} lang={lang} />
          </div>
          <p className="text-[16px] text-foreground leading-relaxed font-medium bg-muted/40 rounded-xl px-3.5 py-2.5">“{p.answer || "—"}”</p>
          {showVerdict && p.s?.Verdict && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.35, ease: EASE }}
              className="text-[15px] text-foreground leading-relaxed">
              <span aria-hidden>🧑‍⚖️ </span>{p.s.Verdict}
            </motion.p>
          )}
          {showVerdict && p.s?.observation && (
            <p className="text-[13px] text-muted-foreground leading-relaxed">🔎 {p.s.observation}</p>
          )}
        </motion.div>
      ))}

      {/* Comparison */}
      {showVerdict && comparisonItems.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, ease: EASE }}
          className="w-full max-w-md space-y-1.5 px-1">
          {comparisonItems.map((c, i) => (
            <p key={i} className="text-[14px] text-foreground leading-relaxed flex gap-2"><span aria-hidden>{c.icon}</span><span>{c.text}</span></p>
          ))}
        </motion.div>
      )}

      {/* Joint verdict */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, ease: EASE }}
        className="bg-card border border-border/50 rounded-2xl p-5 w-full max-w-md border-gradient"
      >
        {showVerdict ? (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.5, ease: EASE }}
            className="flex items-start gap-3">
            <Judge size="sm" />
            <div className="flex-1 min-w-0 space-y-1.5">
              <p className="text-[11px] text-muted-foreground uppercase tracking-[0.2em] font-bold">{t("result.judge")}</p>
              {headline && <p className="text-lg font-black text-foreground leading-snug">{headline}</p>}
              <p className="judge-speak text-foreground">{coupleVerdict}</p>
            </div>
          </motion.div>
        ) : (
          <div className="flex items-center justify-center gap-3 py-4">
            <Judge size="sm" />
            <div className="flex gap-1">
              {[0, 0.15, 0.3].map((d) => (
                <motion.div key={d} className="w-2 h-2 rounded-full bg-primary/60" animate={{ y: [0, -6, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: d }} />
              ))}
            </div>
          </div>
        )}
      </motion.div>

      {!canAdvance && !isLastRound ? (
        <motion.div
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 1.8, repeat: Infinity }}
          className="w-full max-w-md h-14 text-base font-bold bg-card border border-border/60 text-foreground rounded-xl flex items-center justify-center gap-2"
        >
          {lang === "ar" ? "في انتظار المضيف يدوز للسؤال الجاي ⏳" : "Waiting for host to continue ⏳"}
        </motion.div>
      ) : (
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        onClick={onNext}
        className="w-full max-w-md h-12 text-sm font-bold bg-gradient-accent text-primary-foreground rounded-xl flex items-center justify-center gap-2 glow-accent shimmer"
      >
        {isLastRound ? t("result.showFinal") : t("result.nextQuestion")}
        <ArrowRight size={16} className="ml-2" />
      </motion.button>
      )}
    </motion.div>
  );
};

export default RoundResultScreen;
