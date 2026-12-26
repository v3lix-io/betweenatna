import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import confetti from "canvas-confetti";
import CourtCertificate from "./CourtCertificate";
import AnimatedCounter from "./AnimatedCounter";
import Judge from "./Judge";
import FeedbackCard from "./FeedbackCard";
import { ArrowRight, RotateCw, ChevronDown, ChevronUp, Quote } from "lucide-react";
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
  const [momentsTab, setMomentsTab] = useState<"best" | "awkward">("best");
  const { t, lang } = useLanguage();
  const isAr = lang === "ar";
  const reducedMotion = useReducedMotion();
  const { playConfetti: playConfettiSound, playReveal } = useSoundEffects();

  useEffect(() => {
    playConfettiSound();
    const duration = 3000;
    const end = Date.now() + duration;
    const theme = getComputedStyle(document.documentElement);
    const colors = ["primary", "secondary"].map(role => `hsl(${theme.getPropertyValue(`--${role}`)})`);
    const interval = setInterval(() => {
      if (Date.now() > end) return clearInterval(interval);
      if (!reducedMotion) confetti({ particleCount: 12, angle: 60 + Math.random() * 60, spread: 55, origin: { x: Math.random(), y: 0.45 }, colors, gravity: 0.6, scalar: 0.85, disableForReducedMotion: true });
    }, 200);
    const reveal = setTimeout(() => playReveal(), 500);
    return () => { clearInterval(interval); clearTimeout(reveal); };
  }, [playConfettiSound, playReveal, reducedMotion]);

  const safeHighlights = (Array.isArray(result.highlights) ? result.highlights : []).filter(Boolean);
  const best = safeHighlights.length
    ? safeHighlights.slice(0, 2)
    : [...allRoundResults.map((r, i) => ({ r, round: i + 1 }))]
        .sort((a, b) => b.r.compatibilityScore - a.r.compatibilityScore)
        .slice(0, 2)
        .map(({ r, round }) => {
          const p1Long = (r.player1Answer?.length || 0) >= (r.player2Answer?.length || 0);
          return { round, player: p1Long ? player1Name : player2Name, answer: p1Long ? r.player1Answer : r.player2Answer, reason: r.coupleVerdict?.slice(0, 100) || "" };
        });
  const awkward = [...allRoundResults.map((r, i) => ({ r, round: i + 1 }))]
    .sort((a, b) => a.r.compatibilityScore - b.r.compatibilityScore)
    .filter((x) => !best.some((b) => b.round === x.round))
    .slice(0, 2)
    .map(({ r, round }) => {
      const p1Short = (r.player1Answer?.length || 0) <= (r.player2Answer?.length || 0);
      return { round, player: p1Short ? player1Name : player2Name, answer: p1Short ? r.player1Answer : r.player2Answer, reason: r.coupleVerdict?.slice(0, 100) || "" };
    });

  const Moment = ({ m, tone, i }: { m: { round: number; player: string; answer: string; reason: string }; tone: "primary" | "destructive"; i: number }) => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08 }}
      className={`bg-card border rounded-[18px] p-4 shadow-[0_1px_2px_hsl(220_25%_8%/0.04),0_12px_28px_-18px_hsl(220_25%_8%/0.2)] ${tone === "primary" ? "border-primary/25" : "border-destructive/25"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="badge-pill text-[10px]">{t("result.roundTitle", { n: m.round })}</span>
        <span className={`text-[12px] font-bold ${tone === "primary" ? "text-primary" : "text-destructive"}`}>{m.player}</span>
      </div>
      <p className="game-copy text-base text-foreground leading-[1.75] font-semibold">"{m.answer}"</p>
      {m.reason && <p className="mt-2 text-[12px] text-muted-foreground italic leading-[1.75]">{m.reason}</p>}
    </motion.div>
  );


  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="game-screen flex flex-col items-center px-5 gap-[18px]"
    >
      <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1, duration: 0.5 }}
        className="flex items-center gap-2">
        <Judge size="sm" />
        <h1 className="text-[22px] md:text-2xl font-black text-foreground text-center tracking-tight">{t("final.title")}</h1>
      </motion.div>

      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="bg-card border border-border/85 rounded-[28px] px-6 py-7 sm:p-8 text-center w-full max-w-md relative overflow-hidden card-interactive"
      >
        <div className="relative z-10 flex flex-col items-center gap-[18px]">
          <div className="flex items-center gap-2 text-sm font-bold">
            <span className="px-3.5 py-1.5 rounded-full bg-primary/15 text-primary font-extrabold shadow-[inset_0_0_0_1px_hsl(var(--border)/0.35)] truncate max-w-[8rem]">{player1Name}</span>
            <span className="text-muted-foreground">×</span>
            <span className="px-3.5 py-1.5 rounded-full bg-secondary/15 text-secondary font-extrabold shadow-[inset_0_0_0_1px_hsl(var(--border)/0.35)] truncate max-w-[8rem]">{player2Name}</span>
          </div>
          <div className="relative w-40 h-40">
            <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden>
              <circle cx="60" cy="60" r="52" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
              <motion.circle cx="60" cy="60" r="52" fill="none" stroke="hsl(var(--primary))" strokeWidth="8" strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 52}
                initial={{ strokeDashoffset: 2 * Math.PI * 52 }}
                animate={{ strokeDashoffset: 2 * Math.PI * 52 * (1 - Math.min(100, Math.max(0, result.finalScore)) / 100) }}
                transition={{ delay: 0.5, duration: 2, ease: [0.25, 0.46, 0.45, 0.94] }} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[54px] font-black text-gradient-accent tracking-[-0.03em] score-display"><AnimatedCounter value={result.finalScore} delay={0.5} duration={2} /></span>
              <span className="text-[11px] font-semibold text-muted-foreground mt-1.5 tracking-[0.08em]">/ 100</span>
            </div>
          </div>
          <p className="text-lg font-black text-foreground leading-[1.5]">{result.title}</p>
          <div className="w-full rounded-[18px] bg-muted/50 shadow-[inset_0_0_0_1px_hsl(var(--border)/0.4)] p-[18px] flex gap-2.5 text-start">
            <Quote size={14} className="text-primary shrink-0 mt-1" />
            <p className="game-copy text-foreground leading-[1.85] text-[16px] font-bold">
              {result.final_roast || result.court_sentence || result.summary}
            </p>
          </div>
          {result.winner && (
            <motion.p initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 2.4, type: "spring", stiffness: 260, damping: 16 }}
              className="px-5 py-2.5 rounded-full bg-gradient-accent text-primary-foreground text-sm font-black shadow-[var(--shadow-accent)]">
              🏆 {isAr ? "الفائز بالخبث" : "Most savage"}: {result.winner}
            </motion.p>
          )}
        </div>
      </motion.div>

      {(best.length > 0 || awkward.length > 0) && (
        <div className="w-full max-w-md space-y-2">
          <div className="grid grid-cols-2 gap-[5px] p-[5px] rounded-[14px] bg-muted/60" role="tablist">
            {(["best", "awkward"] as const).map((k) => (
              <button key={k} type="button" role="tab" aria-selected={momentsTab === k} onClick={() => setMomentsTab(k)}
                className={`min-h-[44px] rounded-[10px] text-[13px] font-bold transition-all ${momentsTab === k ? "bg-card text-foreground shadow-[0_2px_8px_hsl(220_25%_8%/0.1),0_0_0_1px_hsl(var(--border)/0.6)]" : "text-muted-foreground hover:text-foreground"}`}>
                {k === "best" ? `🔥 ${isAr ? "أحسن اللحظات" : "Best moments"}` : `😬 ${isAr ? "أجوبة محرجة" : "Awkward answers"}`}
              </button>
            ))}
          </div>
          {(momentsTab === "best" ? best : awkward).map((m, i) => (
            <Moment key={`${momentsTab}${i}`} m={m} tone={momentsTab === "best" ? "primary" : "destructive"} i={i} />
          ))}
          {(momentsTab === "best" ? best : awkward).length === 0 && (
            <p className="text-center text-[13px] text-muted-foreground py-3">—</p>
          )}
        </div>
      )}

      {(result.relationship_analysis || result.red_flags_p1?.length || result.red_flags_p2?.length || result.awards?.length || result.advice) && (
        <section className="w-full max-w-md space-y-2.5">
          {result.relationship_analysis && (
            <div className="bg-card border border-border/85 rounded-[18px] p-[18px] text-start card-interactive">
              <p className="mb-1 text-[12px] font-black text-primary">🧠 {isAr ? "التحليل ديال العلاقة" : "Relationship analysis"}</p>
              <p className="game-copy text-[14px] leading-relaxed text-foreground">{result.relationship_analysis}</p>
            </div>
          )}
          {([[player1Name, result.red_flags_p1], [player2Name, result.red_flags_p2]] as const).filter(([, f]) => Array.isArray(f) && f.length > 0).map(([name, flags]) => (
            <div key={name} className="bg-card border border-destructive/25 rounded-[18px] p-[18px] text-start card-interactive">
              <p className="mb-1.5 text-[12px] font-black text-destructive">🚩 {isAr ? `ريد فلاغز ديال ${name}` : `${name}'s red flags`}</p>
              <ul className="space-y-1 text-[14px] text-foreground leading-relaxed">
                {flags!.slice(0, 4).map((f, i) => <li key={i}>• {f}</li>)}
              </ul>
            </div>
          ))}
          {(Array.isArray(result.awards) ? result.awards.filter(a => a?.name).length : 0) > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {result.awards.filter(a => a?.name).slice(0, 4).map((a, i) => (
                <div key={i} className="bg-card border border-border/85 rounded-[18px] p-3.5 text-center card-interactive">
                  <p className="text-2xl">{a.emoji || "🏅"}</p>
                  <p className="text-[12px] font-bold text-foreground">{a.name}</p>
                  <p className="text-[12px] text-primary font-semibold truncate">{a.winner}</p>
                </div>
              ))}
            </div>
          )}
          {result.advice && (
            <div className="rounded-[18px] bg-muted/50 shadow-[inset_0_0_0_1px_hsl(var(--border)/0.4)] p-[18px] text-start">
              <p className="mb-1 text-[12px] font-black text-foreground">💡 {isAr ? "نصيحة الفهاماطور" : "Fhamateur's advice"}</p>
              <p className="game-copy text-[14px] leading-relaxed text-foreground">{result.advice}</p>
            </div>
          )}
        </section>
      )}

      {(Array.isArray(result.callbacks) ? result.callbacks.filter(Boolean).length : 0) > 0 && (
        <div className="w-full max-w-md">
          <Button variant="ghost" aria-expanded={showDetails} onClick={() => setShowDetails(!showDetails)}
            className="w-full min-h-[44px] text-sm text-muted-foreground hover:text-foreground font-semibold rounded-[14px] hover:bg-muted/35 transition-all">
            {showDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {showDetails ? (isAr ? "خبي الفضايح" : "Hide") : (isAr ? "وريني الفضايح 😏" : "Show the receipts 😏")}
          </Button>
          <AnimatePresence>
            {showDetails && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-2 mt-2 overflow-hidden">
                {(Array.isArray(result.callbacks) ? result.callbacks.filter(Boolean) : []).slice(0, 3).map((c, i) => (
                  <div key={i} className="bg-card border border-border/85 rounded-[14px] p-4 flex items-start gap-2 card-interactive">
                    <Quote size={12} className="text-primary/70 mt-1 shrink-0" />
                    <p className="text-[13px] text-foreground/90 leading-relaxed font-medium">{c.text}</p>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {(result.dossier_cheapest || result.dossier_biggest_lie || result.dossier_verdict) && (
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }} className="w-full max-w-md rounded-[20px] border border-primary/35 bg-card p-[22px] space-y-3 text-start card-interactive">
          <h3 className="text-center text-[13px] font-black text-foreground">📁 {isAr ? "محضر الفساد" : "Corruption dossier"}</h3>
          {result.dossier_cheapest && (<div><p className="text-[11px] font-black text-primary">💸 {isAr ? "أرخص بيّاع" : "Cheapest sellout"}</p><p className="text-[14px] font-semibold leading-relaxed text-foreground">{result.dossier_cheapest}</p></div>)}
          {result.dossier_biggest_lie && (<div><p className="text-[11px] font-black text-primary">🤥 {isAr ? "أكبر كذبة" : "Biggest lie"}</p><p className="text-[14px] font-semibold leading-relaxed text-foreground">{result.dossier_biggest_lie}</p></div>)}
          {result.dossier_verdict && (<p className="border-t border-border/50 pt-3 text-center text-[15px] font-black leading-relaxed text-foreground">☕ {result.dossier_verdict}</p>)}
        </motion.section>
      )}
      {(result.confessions_reveal?.length || 0) > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1 }}
          className="w-full max-w-md space-y-2.5"
        >
          <h3 className="text-center text-[13px] font-black text-foreground">🚨 {isAr ? "الاعترافات اللي تفضحو" : "Confessions exposed"}</h3>
          {result.biggest_leak && (
            <div className="rounded-[18px] border border-primary/35 bg-primary/10 p-[18px] text-center">
              <p className="mb-1 text-[11px] font-black uppercase tracking-[0.14em] text-primary">{isAr ? "أكبر فرشة فالماتش" : "Biggest leak of the match"} 🚨</p>
              <p className="text-[15px] font-bold leading-relaxed text-foreground">{result.biggest_leak}</p>
            </div>
          )}
          {(Array.isArray(result.confessions_reveal) ? result.confessions_reveal.filter(Boolean) : []).map((confession, index) => (
            <div key={`${confession.text}-${index}`} className="rounded-2xl border border-border/50 bg-card p-4 text-start">
              <p className="text-[15px] font-bold leading-[1.8] text-foreground">“{confession.text}”</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-semibold text-muted-foreground">
                <span>{isAr ? `على ${confession.about}` : `About ${confession.about}`}</span>
                <span aria-hidden>•</span>
                <span className={confession.fake ? "text-secondary" : "text-primary"}>
                  {confession.fake
                    ? (isAr ? "الفهاماطور اخترعها" : "Fhamateur invented it")
                    : (isAr ? `كتبها ${confession.author}` : `Leaked by ${confession.author}`)}
                </span>
                {confession.guess_correct != null && (
                  <>
                    <span aria-hidden>•</span>
                    <span>{confession.guess_correct ? (isAr ? "التخمين كان صحيح 🎯" : "Correct guess 🎯") : (isAr ? "التخمين طاح فالفخ 😏" : "Fell for the bluff 😏")}</span>
                  </>
                )}
              </div>
            </div>
          ))}
        </motion.section>
      )}

      <FeedbackCard roomCode={roomCode} playerNumber={playerNumber} playerName={playerName} />

      {showShareCard && (
        <motion.div className="w-full max-w-md" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <CourtCertificate player1Name={player1Name} player2Name={player2Name} result={result} />
        </motion.div>
      )}

      <div className="w-full max-w-md space-y-3 pt-2 pb-8">
        {!showShareCard && (
          <Button variant="outline" onClick={() => setShowShareCard(true)}
            className="w-full h-auto min-h-[52px] whitespace-normal text-sm font-bold rounded-[14px] text-muted-foreground hover:text-foreground hover:bg-muted/35">
            📜 {isAr ? "طبع الشهادة الرسمية للستوري" : "Print the official certificate"}
          </Button>
        )}
        {canRematch && onRematch && (
          <Button onClick={onRematch} disabled={rematchLoading}
            className="w-full h-[52px] text-sm font-extrabold bg-gradient-accent rounded-[14px] shadow-[var(--shadow-accent)] hover:brightness-105">
            <RotateCw size={16} className={rematchLoading ? "animate-spin" : ""} />
            {rematchLoading ? "..." : t("final.rematch")}
          </Button>
        )}
        <Button variant="ghost" onClick={onRestart}
          className="w-full min-h-[52px] text-sm font-bold rounded-[14px] text-muted-foreground hover:text-foreground hover:bg-muted/40">
          {t("final.playAgain")} <ArrowRight size={14} className={isAr ? "rotate-180" : ""} />
        </Button>
        <a href="https://ko-fi.com/arbw_13" target="_blank" rel="noopener noreferrer"
          className="w-full min-h-[52px] text-[13px] font-semibold rounded-[14px] border border-primary/40 text-foreground hover:bg-primary/[0.08] transition-all flex items-center justify-center gap-2">
          ☕ Buy me a coffee
        </a>
      </div>
    </motion.div>
  );
};

export default FinalResultScreen;
