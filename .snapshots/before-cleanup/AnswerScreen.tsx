import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Send, Eye, EyeOff, Lock } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import EmojiReaction from "./EmojiReaction";
import SecretJudgeTrap from "./SecretJudgeTrap";
import { useLanguage } from "@/i18n/LanguageContext";
import { useSoundEffects } from "@/hooks/useSoundEffects";
import { QUESTION_TYPE_META, type QuestionType } from "@/types/game";

interface AnswerScreenProps {
  playerName: string;
  playerNumber: 1 | 2;
  roundNumber?: number;
  totalRounds?: number;
  question: string;
  questionMood: string;
  questionType?: QuestionType;
  difficultyLabel?: string;
  onSubmit: (answer: string) => void;
  partnerSubmitted?: boolean;
  partnerName?: string;
  roomCode?: string;
}

const AnswerScreen = ({ playerName, playerNumber, roundNumber, totalRounds, question, questionMood, questionType, difficultyLabel, onSubmit, partnerSubmitted, partnerName, roomCode }: AnswerScreenProps) => {
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(true);
  const [showQuestionEmoji, setShowQuestionEmoji] = useState(false);
  const { t, isRTL, lang } = useLanguage();
  const { playSubmit } = useSoundEffects();

  useEffect(() => {
    setShowQuestionEmoji(true);
    const timer = setTimeout(() => setShowQuestionEmoji(false), 1500);
    return () => clearTimeout(timer);
  }, [question]);

  const handleSubmit = (text: string) => {
    if (text.trim()) {
      playSubmit();
      onSubmit(text);
    }
  };

  const typeMeta = questionType ? QUESTION_TYPE_META[questionType] : null;
  const difficultyMeta = difficultyLabel
    ? { soft: { emoji: "🧈", ar: "طايب", en: "Soft" }, spicy: { emoji: "🌶️", ar: "حاد", en: "Spicy" }, nuclear: { emoji: "☢️", ar: "نووي", en: "Nuclear" } }[difficultyLabel]
    : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center min-h-screen min-h-[100dvh] px-4 sm:px-5 gap-3 sm:gap-4"
    >
      <EmojiReaction emoji={questionMood || "?"} trigger={showQuestionEmoji} />

      {/* Round + type + difficulty badges */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {roundNumber && totalRounds && (
          <span className="badge-pill">{t("answer.round")} {roundNumber}/{totalRounds}</span>
        )}
      </motion.div>

      {partnerSubmitted && (
        <motion.div initial={{ opacity: 0, y: -8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
          className="flex items-center gap-2 rounded-full px-4 py-2 bg-primary/15 border border-primary/40 text-foreground text-[14px] font-bold">
          <motion.span className="w-2 h-2 rounded-full bg-primary" animate={{ scale: [1, 1.6, 1] }} transition={{ duration: 1, repeat: Infinity }} />
          {lang === "ar" ? `${partnerName || "صاحبك"} جاوب! غير نتا لي باقي ⏳` : `${partnerName || "Your partner"} answered — waiting on you ⏳`}
        </motion.div>
      )}

      {/* Question Card */}
      <motion.div
        initial={{ opacity: 0, rotateY: -92, scale: 0.92 }}
        animate={{ opacity: 1, rotateY: 0, scale: 1 }}
        transition={{ delay: 0.1, duration: 0.65, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="bg-card border border-border/50 rounded-2xl p-5 sm:p-6 w-full max-w-md text-center card-interactive border-gradient"
        style={{ transformPerspective: 1200 }}
      >
        <div className="absolute inset-0 bg-gradient-subtle opacity-40 rounded-2xl pointer-events-none" />
        <p className="text-[18px] sm:text-[20px] font-semibold leading-relaxed text-foreground relative">
          {question}
        </p>
      </motion.div>

      <div className="w-full max-w-md"><SecretJudgeTrap playerName={playerName} roomCode={roomCode} playerNumber={playerNumber} roundNumber={roundNumber} partnerName={partnerName} /></div>

      {/* Answer Card */}
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.25, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="bg-card border border-border/50 rounded-2xl p-4 sm:p-6 w-full max-w-md space-y-3 sm:space-y-4 card-interactive"
      >
        <div className="flex items-center justify-between">
          <button onClick={() => setRevealed(!revealed)} className="text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-lg hover:bg-muted/40">
            {revealed ? <Eye size={16} /> : <EyeOff size={16} />}
          </button>
          <p className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">
            {t("answer.yourTurn", { name: playerName })}
          </p>
        </div>

        <Textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder={t("answer.placeholder")}
          inputMode="text"
          className={`bg-background/40 backdrop-blur-md border-border/50 text-foreground placeholder:text-muted-foreground/70 text-[17px] min-h-[130px] rounded-xl focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:border-primary/60 ${answer ? "border-primary/50 shadow-[0_0_18px_hsl(var(--primary)/0.25)]" : ""} transition-all resize-none font-medium ${isRTL ? "text-right" : "text-left"} ${!revealed ? "text-transparent selection:text-transparent" : ""}`}
          style={!revealed ? { caretColor: "hsl(var(--foreground))" } : {}}
        />

        <div className="flex justify-end -mt-1"><span dir="ltr" className="text-[11px] font-medium text-muted-foreground tabular-nums">{answer.length}</span></div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => handleSubmit(answer)}
          disabled={!answer.trim()}
          className="w-full h-14 text-base font-bold bg-gradient-accent text-primary-foreground rounded-xl flex items-center justify-center gap-2 disabled:opacity-30 transition-all glow-accent shimmer"
        >
          <Send size={18} />
          {t("answer.submit")}
        </motion.button>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="text-muted-foreground text-[13px] text-center max-w-sm flex items-center justify-center gap-1.5 font-medium"
      >
        <Lock size={10} />
        {t("answer.privacy")}
      </motion.p>
    </motion.div>
  );
};

export default AnswerScreen;
