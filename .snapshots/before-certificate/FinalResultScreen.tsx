import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import ShareableCard from "./ShareableCard";
import AnimatedCounter from "./AnimatedCounter";
import Judge from "./Judge";
import FeedbackCard from "./FeedbackCard";
import { ArrowRight, RotateCw, Sparkles, ChevronDown, ChevronUp, Quote } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { useSoundEffects } from "@/hooks/useSoundEffects";
import type { FinalResult, RoundResult } from "@/types/game";

interface FinalResultScreenProps {
  player1Name: string;
  player2Name: string;
  result: FinalResult;
  allRoundResults?: RoundResult[];
  onRestart: () => void;
  onRematch?: () => void;
  rematchLoading?: boolean;
  canRematch?: boolean;
  roomCode?: string;
  playerNumber?: 1 | 2;
  playerName?: string;
}

const FinalResultScreen = ({ player1Name, player2Name, result, allRoundResults = [], onRestart, onRematch, rematchLoading, canRematch, roomCode, playerNumber, playerName }: FinalResultScreenProps) => {
  const [showShareCard, setShowShareCard] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const { t, lang } = useLanguage();
  const isAr = lang === "ar";
  const { playConfetti: playConfettiSound, playReveal } = useSoundEffects();

  useEffect(() => {
    playConfettiSound();
    const duration = 3000;
    const end = Date.now() + duration;
    const colors = ["#E03367", "#7C3AED", "#A855F7", "#EC4899"];
    const interval = setInterval(() => {
      if (Date.now() > end) return clearInterval(interval);
      confetti({ particleCount: 20, angle: 60 + Math.random() * 60, spread: 55, origin: { x: Math.random(), y: 0.45 }, colors, gravity: 0.6, scalar: 0.85 });
    }, 200);
    setTimeout(() => playReveal(), 500);
    return () => clearInterval(interval);
  }, [playConfettiSound, playReveal]);

  const highlights = result.highlights?.length
    ? result.highlights
    : (allRoundResults
        .map((r, i) => ({ round: i + 1, score: r.compatibilityScore, r }))
        .sort((a, b) => Math.abs(50 - a.score) - Math.abs(50 - b.score) === 0 ? b.score - a.score : Math.abs(50 - b.score) - Math.abs(50 - a.score))
        .slice(0, 3)
        .map(({ round, r }) => ({
          round,
          player: r.compatibilityScore >= 50 ? player1Name : player2Name,
          answer: (r.player1Answer?.length || 0) > (r.player2Answer?.length || 0) ? r.player1Answer : r.player2Answer,
          reason: r.coupleVerdict?.slice(0, 90) || "",
        })));

  const topAward = result.awards?.[0];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center min-h-screen min-h-[100dvh] px-4 sm:px-5 py-6 sm:py-8 gap-4 sm:gap-5 overflow-y-auto"
    >
      <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1, duration: 0.5 }}
        className="flex items-center gap-2">
        <Judge size="sm" />
        <h1 className="text-xl md:text-2xl font-black text-foreground text-center tracking-tight">{t("final.title")}</h1>
      </motion.div>

      {(result.winner || result.court_sentence) && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="w-full max-w-md bg-card border border-border/50 rounded-3xl p-5 space-y-3 card-interactive">
          {result.winner && (
            <div className="rounded-2xl bg-primary/10 border border-primary/30 p-4">
              <p className="text-[13px] font-black text-primary">👑 {isAr ? "الرابح" : "Winner"}: {result.winner}</p>
              {result.winner_reason && <p className="text-[15px] font-medium text-foreground mt-1 leading-relaxed">{result.winner_reason}</p>}
            </div>
          )}
          {result.loser && (
            <div className="rounded-2xl bg-destructive/10 border border-destructive/20 p-3">
              <p className="text-[13px] font-black text-destructive">{result.loser_type === "naive" ? "😇" : "🤥"} {isAr ? "الخاسر" : "Loser"}: {result.loser}</p>
              {result.loser_reason && <p className="text-[15px] font-medium text-foreground mt-1 leading-relaxed">{result.loser_reason}</p>}
            </div>
          )}
          {result.court_sentence && (
            <div className="rounded-2xl bg-destructive/15 border-2 border-destructive/50 p-4">
              <p className="text-[13px] font-black text-destructive">⚖️ {isAr ? "حكم المحكمة" : "Court sentence"}</p>
              <p className="text-[16px] font-bold text-foreground mt-1 leading-relaxed">{result.court_sentence}</p>
            </div>
          )}
          {result.troll_advice && (
            <p className="text-[15px] font-medium text-foreground leading-relaxed">💡 {result.troll_advice}</p>
          )}
        </motion.div>
      )}

      {/* Certificate Card */}
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.2, type: "spring", stiffness: 150, damping: 15 }}
        className="bg-card border border-border/50 rounded-3xl p-6 sm:p-8 text-center w-full max-w-md card-interactive relative overflow-hidden border-gradient"
      >
        <div className="absolute inset-0 bg-gradient-subtle opacity-40" />
        <div className="relative z-10 space-y-4">
          <div className="space-y-1">
            <p className="text-[10px] text-muted-foreground uppercase tracking-[0.2em] font-bold">betweenatna</p>
            <p className="text-sm font-bold text-foreground">
              {player1Name} <span className="text-primary mx-1">×</span> {player2Name}
            </p>
          </div>

          <div className="py-2">
            <p className="text-[11px] text-muted-foreground mb-1 uppercase tracking-[0.2em] font-bold">{t("final.overallScore")}</p>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.15, 1] }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="text-6xl sm:text-7xl font-black text-gradient-accent tracking-tighter score-display"
            >
              <AnimatedCounter value={result.finalScore} delay={0.5} duration={2} />
            </motion.div>
          </div>

          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
            className="text-base font-bold text-foreground">
            {result.title}
          </motion.p>

          <p className="text-foreground leading-relaxed text-[16px] font-medium">{result.summary}</p>

          {topAward && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-subtle border border-border/40">
              <span className="text-lg">{topAward.emoji}</span>
              <div className="text-left">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">{t("final.winner")} {topAward.winner}</p>
                <p className="text-[12px] font-bold text-foreground">{topAward.name}</p>
              </div>
            </motion.div>
          )}

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.0 }}
            className="pt-2 border-t border-border/30">
            <p className="text-[11px] text-muted-foreground mb-1 uppercase tracking-[0.2em] font-bold">{t("final.advice")}</p>
            <p className="text-foreground leading-relaxed text-[15px] font-medium">{result.advice}</p>
            {result.relationship_analysis && <p className="text-muted-foreground leading-relaxed text-[14px] mt-3">🔍 {result.relationship_analysis}</p>}
            {result.final_roast && <p className="text-foreground leading-relaxed text-[16px] font-bold mt-3">🔥 {result.final_roast}</p>}
            {result.final_mystery && <p className="text-muted-foreground italic leading-relaxed text-[14px] mt-3">🕵️ {result.final_mystery}</p>}
          </motion.div>
        </div>
      </motion.div>

      {/* Highlights */}
      {highlights.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }}
          className="w-full max-w-md space-y-2">
          <h3 className="text-[11px] font-bold text-center text-muted-foreground uppercase tracking-[0.2em] flex items-center justify-center gap-1.5">
            <Sparkles size={12} /> {t("final.highlights")}
          </h3>
          <div className="space-y-2">
            {highlights.slice(0, 3).map((h, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.15 + i * 0.08 }}
                className="bg-card border border-border/50 rounded-xl p-3.5 card-interactive">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="badge-pill text-[10px]">{t("result.roundTitle", { n: h.round })}</span>
                  <span className="text-[11px] font-bold text-primary">{h.player}</span>
                </div>
                <p className="text-[14px] text-foreground leading-relaxed font-medium">"{h.answer}"</p>
                {h.reason && <p className="mt-1.5 text-[11px] text-muted-foreground italic leading-relaxed">{h.reason}</p>}
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Callbacks (collapsed) */}
      {(result.callbacks?.length || 0) > 0 && (
        <div className="w-full max-w-md">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="w-full flex items-center justify-center gap-2 text-[13px] text-muted-foreground hover:text-foreground transition-all py-2 font-semibold"
          >
            {showDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {showDetails ? "خبي التفاصيل" : "بقي شي تفاصيل 😏"}
          </button>
          <AnimatePresence>
            {showDetails && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                className="space-y-2 mt-2">
                {result.callbacks!.slice(0, 3).map((c, i) => (
                  <div key={i} className="bg-gradient-subtle border border-border/40 rounded-xl p-3.5">
                    {c.round && <span className="badge-pill text-[10px] mb-1.5 inline-block">{t("result.roundTitle", { n: c.round })}</span>}
                    <div className="flex items-start gap-2">
                      <Quote size={12} className="text-primary/70 mt-1 shrink-0" />
                      <p className="text-[13px] text-foreground/90 leading-relaxed font-medium">{c.text}</p>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <FeedbackCard roomCode={roomCode} playerNumber={playerNumber} playerName={playerName} />

      {showShareCard && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <ShareableCard player1Name={player1Name} player2Name={player2Name} result={result} />
        </motion.div>
      )}

      <div className="w-full max-w-md space-y-2.5 pt-2 pb-8">
        {!showShareCard && (
          <motion.button whileTap={{ scale: 0.97 }} onClick={() => setShowShareCard(true)}
            className="w-full h-11 text-[13px] font-semibold rounded-xl border border-border/40 text-muted-foreground hover:text-foreground hover:bg-muted/20 transition-all flex items-center justify-center gap-2">
            {t("final.shareImage")}
          </motion.button>
        )}
        {canRematch && onRematch && (
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={onRematch} disabled={rematchLoading}
            className="w-full h-12 text-sm font-bold bg-gradient-accent text-primary-foreground rounded-xl flex items-center justify-center gap-2 glow-accent shimmer disabled:opacity-60">
            <RotateCw size={16} className={rematchLoading ? "animate-spin" : ""} />
            {rematchLoading ? "..." : t("final.rematch")}
          </motion.button>
        )}
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={onRestart}
          className="w-full h-11 text-[13px] font-semibold rounded-xl border border-border/40 text-muted-foreground hover:text-foreground hover:bg-muted/20 transition-all flex items-center justify-center gap-2">
          {t("final.playAgain")} <ArrowRight size={14} />
        </motion.button>
        <a href="https://ko-fi.com/arbw_13" target="_blank" rel="noopener noreferrer"
          className="w-full h-11 text-[13px] font-semibold rounded-xl border border-primary/40 text-foreground hover:bg-primary/10 transition-all flex items-center justify-center gap-2">
          ☕ Buy me a coffee
        </a>
      </div>
    </motion.div>
  );
};

export default FinalResultScreen;
