import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Send, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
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

  const [submitting, setSubmitting] = useState(false);
  const handleSubmit = (text: string) => {
    if (text.trim() && !submitting) {
      setSubmitting(true);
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
      className="game-screen flex flex-col items-center justify-center px-5 gap-[18px]"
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
          className="flex items-center gap-2 max-w-md rounded-[14px] px-4 py-2.5 bg-primary/10 shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.18)] text-foreground text-sm font-semibold">
          <motion.span className="w-2 h-2 rounded-full bg-primary" animate={{ scale: [1, 1.6, 1] }} transition={{ duration: 1, repeat: Infinity }} />
          {lang === "ar" ? `${partnerName || "صاحبك"} جاوب! غير نتا لي باقي ⏳` : `${partnerName || "Your partner"} answered — waiting on you ⏳`}
        </motion.div>
      )}

      {/* Question Card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="w-full max-w-md text-center py-2"
      >
        <p className="game-copy text-xl sm:text-2xl font-bold leading-[1.8] text-foreground">
          {question}
        </p>
      </motion.div>

      <div className="w-full max-w-md"><SecretJudgeTrap playerName={playerName} roomCode={roomCode} playerNumber={playerNumber} roundNumber={roundNumber} totalRounds={totalRounds} partnerName={partnerName} /></div>

      {/* Answer Card */}
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.15, duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="w-full max-w-md space-y-3 sm:space-y-4"
      >
        <div className="flex items-center justify-center">
          <p className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">
            {t("answer.yourTurn", { name: playerName })}
          </p>
        </div>

        <Textarea
          aria-label={t("answer.yourTurn", { name: playerName })}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder={t("answer.placeholder")}
          inputMode="text"
          maxLength={500}
          className={`bg-muted/20 border-border/90 text-foreground placeholder:text-muted-foreground/60 text-base leading-[1.75] min-h-[150px] rounded-[14px] p-4 focus-visible:bg-card focus-visible:ring-[3px] focus-visible:ring-primary/25 focus-visible:border-primary/55 ${answer ? "border-primary/50" : ""} transition-colors resize-y font-medium ${isRTL ? "text-right" : "text-left"} ${!revealed ? "text-transparent selection:text-transparent" : ""}`}
        />


        <Button
          onClick={() => handleSubmit(answer)}
          disabled={!answer.trim() || submitting}
          className="w-full h-14 text-[15px] font-extrabold bg-gradient-accent rounded-[14px] shadow-[var(--shadow-accent)] hover:brightness-105 disabled:opacity-45 disabled:saturate-[0.55] disabled:shadow-none"
        >
          <Send size={18} />
          {t("answer.submit")}
        </Button>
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
