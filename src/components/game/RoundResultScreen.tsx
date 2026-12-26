import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ThumbsDown, Flame, Skull } from "lucide-react";
import confetti from "canvas-confetti";
import AnimatedCounter from "./AnimatedCounter";
import Judge from "./Judge";
import ObjectionPanel from "./ObjectionPanel";
import { useLanguage } from "@/i18n/LanguageContext";
import { useSoundEffects } from "@/hooks/useSoundEffects";
import { QUESTION_TYPE_META, type ConfessionCallback, type PlayerScores, type QuestionType } from "@/types/game";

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
  playerNumber?: 1 | 2;
  confessionCallback?: ConfessionCallback;
  confessionGuessed?: boolean;
  onGuessConfession?: (guess: "friend" | "fake") => Promise<void>;
  roomId?: string;
}

const RoundResultScreen = ({
  roundNumber, player1Name, player2Name,
  player1Scores, player2Scores,
  coupleVerdict,
  compatibilityScore, onNext, isLastRound,
  question, player1Answer, player2Answer,
  onRateRound, questionType, canAdvance = true,
  playerNumber = 1, confessionCallback, confessionGuessed = false, onGuessConfession, roomId,
}: RoundResultScreenProps) => {
  const [showVerdict, setShowVerdict] = useState(false);
  const [rated, setRated] = useState(false);
  const [guessBusy, setGuessBusy] = useState(false);
  const [objectionBusy, setObjectionBusy] = useState(false);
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

  const handleConfessionGuess = async (guess: "friend" | "fake") => {
    if (!onGuessConfession || guessBusy || confessionGuessed) return;
    setGuessBusy(true);
    try { await onGuessConfession(guess); } finally { setGuessBusy(false); }
  };

  const typeMeta = questionType ? QUESTION_TYPE_META[questionType as QuestionType] : null;
  const headline = player1Scores?.joint_headline || "";
  const cmp = player1Scores?.comparison || null;
  const comparisonItems = [
    ...(Array.isArray(cmp?.similarities) ? cmp.similarities : []).slice(0, 2).map((text) => ({ icon: "🤝", text })),
    ...(Array.isArray(cmp?.differences) ? cmp.differences : []).slice(0, 2).map((text) => ({ icon: "↔️", text })),
    ...(Array.isArray(cmp?.contradictions) ? cmp.contradictions : []).slice(0, 1).map((text) => ({ icon: "🧩", text })),
  ].filter((c) => typeof c.text === "string" && c.text.trim());

  const scoreEmoji = compatibilityScore >= 70 ? "🔥" : compatibilityScore >= 40 ? "⚡" : "🌶️";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center min-h-screen min-h-[100dvh] px-5 py-6 sm:py-8 gap-[18px] overflow-y-auto"
    >
      {/* Round badge */}
      <motion.div initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="badge-pill">
        {t("result.roundTitle", { n: roundNumber })}
      </motion.div>

      {/* Score Card */}
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, type: "spring", stiffness: 150, damping: 15 }}
        className="bg-card border border-border/85 rounded-[20px] px-5 py-6 text-center w-full max-w-md relative overflow-hidden border-gradient card-interactive"
      >
        <div className="relative z-10">
          <p className="text-[11px] text-muted-foreground mb-2.5 uppercase tracking-[0.16em] font-bold">{t("result.compatibility")}</p>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.15, 1] }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="text-[56px] sm:text-6xl font-black text-gradient-accent tracking-[-0.03em] score-display flex items-center justify-center gap-2.5"
          >
            <AnimatedCounter value={compatibilityScore} delay={0.4} duration={1.5} />
            <span className="text-[32px] -translate-y-0.5">{scoreEmoji}</span>
          </motion.div>
        </div>
      </motion.div>

      {/* Question recap */}
      {question && (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, ease: EASE }}
          className="w-full max-w-md text-center space-y-2 px-1">
          <p className="text-[17px] font-bold text-foreground leading-[1.8] max-w-[30ch] mx-auto">{question}</p>
        </motion.div>
      )}

      {/* Individual analyses */}
      {[
        { name: player1Name, answer: player1Answer, s: player1Scores, tone: "primary", delay: 0.5 },
        { name: player2Name, answer: player2Answer, s: player2Scores, tone: "secondary", delay: 0.9 },
      ].map((p, i) => (
        <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: p.delay, duration: 0.5, ease: EASE }}
          className="bg-card border border-border/85 rounded-[20px] p-[18px] w-full max-w-md space-y-3 card-interactive">
          <div className="flex items-center justify-between gap-2">
            <p className={`text-[12.5px] font-extrabold uppercase tracking-[0.06em] ${p.tone === "primary" ? "text-primary" : "text-secondary"}`}>{p.name}</p>
          </div>
          <p className="text-[16px] text-foreground leading-[1.75] font-medium bg-muted/35 shadow-[inset_0_0_0_1px_hsl(var(--border)/0.45)] rounded-[14px] px-4 py-3">“{p.answer || "—"}”</p>
          {showVerdict && p.s?.Verdict && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.35, ease: EASE }}
              className="text-[15px] text-foreground leading-relaxed">
              <span aria-hidden>🧑‍⚖️ </span>{p.s.Verdict}
            </motion.p>
          )}
        </motion.div>
      ))}

      {/* Joint verdict */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, ease: EASE }}
        className="bg-card border border-border/85 rounded-[20px] p-[22px] w-full max-w-md border-gradient card-interactive"
      >
        {showVerdict ? (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.5, ease: EASE }}
            className="flex items-start gap-3">
            <Judge size="sm" />
            <div className="flex-1 min-w-0 space-y-2">
              <p className="text-[11px] text-muted-foreground uppercase tracking-[0.16em] font-bold">{t("result.judge")}</p>
              {headline && <p className="text-lg font-black text-foreground leading-[1.5]">{headline}</p>}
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

      {confessionCallback && (
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.35, ease: EASE }}
          className="w-full max-w-md space-y-3 rounded-[20px] border border-secondary/35 bg-card p-[22px] card-interactive"
        >
          <div className="flex items-center gap-2 text-[12px] font-black uppercase tracking-[0.14em] text-secondary">
            <span aria-hidden>🤫</span> {lang === "ar" ? "اعتراف من عند واحد فيكم" : "A confession from one of you"}
          </div>
          <p className="text-[16px] font-bold leading-[1.8] text-foreground">{confessionCallback.text}</p>
          {playerNumber === confessionCallback.about ? (
            confessionGuessed ? (
              <p className="rounded-[14px] bg-muted/35 shadow-[inset_0_0_0_1px_hsl(var(--border)/0.45)] px-3 py-3 text-center text-[13px] font-semibold text-muted-foreground leading-[1.7]">
                {lang === "ar" ? "تخمينك تسجل 🤫 الحقيقة غادي تبان فالحكم النهائي." : "Your guess is sealed 🤫 The truth comes out in the final verdict."}
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-center text-[13px] font-semibold text-muted-foreground">
                  {lang === "ar" ? "واش صاحبك قالها، ولا الفهاماطور كيخترع؟" : "Did your friend say it, or is Fhamateur bluffing?"}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <motion.button whileTap={{ scale: 0.97 }} disabled={guessBusy} onClick={() => void handleConfessionGuess("friend")}
                    className="min-h-[52px] rounded-[14px] border border-primary/40 bg-primary/10 px-3 py-2 text-[13px] font-bold text-foreground transition-all hover:bg-primary/15 disabled:opacity-45">
                    {lang === "ar" ? "صاحبي قالها" : "My friend said it"}
                  </motion.button>
                  <motion.button whileTap={{ scale: 0.97 }} disabled={guessBusy} onClick={() => void handleConfessionGuess("fake")}
                    className="min-h-[52px] rounded-[14px] border border-secondary/40 bg-secondary/10 px-3 py-2 text-[13px] font-bold text-foreground transition-all hover:bg-secondary/15 disabled:opacity-45">
                    {lang === "ar" ? "الفهاماطور اخترعها" : "Fhamateur invented it"}
                  </motion.button>
                </div>
              </div>
            )
          ) : (
            <p className="text-center text-[13px] font-medium text-muted-foreground">
              {confessionGuessed
                ? (lang === "ar" ? "صاحبك دار تخمينو… الحقيقة فالنهاية 😏" : "Your partner made their guess… the truth comes later 😏")
                : (lang === "ar" ? "صاحبك دابا كيخمن منين جا هاد الاعتراف…" : "Your partner is guessing where this confession came from…")}
            </p>
          )}
        </motion.section>
      )}

      {roomId && (
        <ObjectionPanel
          roomId={roomId}
          playerNumber={playerNumber}
          myName={playerNumber === 1 ? player1Name : player2Name}
          partnerName={playerNumber === 1 ? player2Name : player1Name}
          lastRoast={[coupleVerdict, (playerNumber === 1 ? player1Scores : player2Scores)?.joint_headline].filter(Boolean).join(" — ")}
          onBusyChange={setObjectionBusy}
        />
      )}

      {!canAdvance && !isLastRound ? (
        <motion.div
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 1.8, repeat: Infinity }}
          className="w-full max-w-md min-h-[52px] text-base font-bold bg-card border border-border/85 text-foreground rounded-[14px] flex items-center justify-center gap-2 transition-all hover:bg-muted/35"
        >
          {lang === "ar" ? "في انتظار المضيف يدوز للسؤال الجاي ⏳" : "Waiting for host to continue ⏳"}
        </motion.div>
      ) : (
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        onClick={onNext}
        disabled={objectionBusy}
        className="w-full max-w-md h-14 disabled:opacity-45 disabled:saturate-[0.55] disabled:shadow-none text-[15px] font-extrabold bg-gradient-accent text-primary-foreground rounded-[14px] shadow-[var(--shadow-accent)] hover:brightness-105 hover:-translate-y-px transition-all flex items-center justify-center gap-2 "
      >
        {isLastRound ? t("result.showFinal") : t("result.nextQuestion")}
        <ArrowRight size={16} className="ms-2 rtl:rotate-180" />
      </motion.button>
      )}
    </motion.div>
  );
};

export default RoundResultScreen;
