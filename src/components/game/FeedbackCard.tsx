import { useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";

interface Props { roomCode?: string; playerNumber?: 1 | 2; playerName?: string }

const EASE = [0.25, 0.46, 0.45, 0.94] as const;
const RATINGS = [
  { v: 1, emoji: "🥱" },
  { v: 2, emoji: "😐" },
  { v: 3, emoji: "😂" },
  { v: 4, emoji: "💀" },
  { v: 5, emoji: "🔥" },
];

const FeedbackCard = ({ roomCode, playerNumber, playerName }: Props) => {
  const { lang, isRTL } = useLanguage();
  const ar = lang === "ar";
  const [rating, setRating] = useState(0);
  const [idea, setIdea] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!rating || busy) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("couples-game", {
        body: { action: "dev_feedback", rating, idea: idea.trim(), roomCode, playerNumber, playerName, lang },
      });
      if (!error && data?.ok !== false) setSent(true);
    } catch { /* keep form so the player can retry */ }
    setBusy(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.5, ease: EASE }}
      className="w-full max-w-md rounded-[20px] border border-border/85 bg-card p-[18px] space-y-3 card-interactive"
      dir={isRTL ? "rtl" : "ltr"}
    >
      {sent ? (
        <p className="text-[14px] font-semibold text-foreground text-center">
          {ar ? "وصلات للفهاماطور، كيشكركم 🤫" : "The judge got it. Thanks 🤫"}
        </p>
      ) : (
        <>
          <p className="text-[14px] font-bold text-foreground text-center">
            {ar ? "💬 حكمتو على بعضياتكم.. دابا حكمو على الفهاماطور" : "💬 You judged each other.. now judge the judge"}
          </p>
          <div className="flex justify-between gap-1.5" dir="ltr">
            {RATINGS.map((r) => (
              <button
                key={r.v}
                onClick={() => setRating(r.v)}
                aria-label={`${r.v}/5`}
                className={`flex-1 min-h-[56px] rounded-[14px] border flex flex-col items-center justify-center transition-all hover:-translate-y-px ${rating === r.v ? "border-primary bg-primary/[0.08] shadow-[0_0_0_1px_hsl(var(--primary)),0_12px_26px_-14px_hsl(var(--primary)/0.45)] scale-105" : "border-border/90 bg-card hover:border-primary/40"}`}
              >
                <span className="text-xl leading-none">{r.emoji}</span>
                <span className="text-[10px] font-bold text-muted-foreground mt-1">{r.v}</span>
              </button>
            ))}
          </div>
          {rating > 0 && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="space-y-2">
              <textarea
                value={idea} onChange={(e) => setIdea(e.target.value.slice(0, 400))} rows={2}
                placeholder={ar ? "شنو الفكرة ولا السؤال لي باغي تشوف فالماتش الجاي؟ (اختياري)" : "What idea or question do you want next? (optional)"}
                className={`w-full rounded-[14px] bg-muted/20 border border-border/90 p-3.5 text-[14px] leading-[1.75] text-foreground placeholder:text-muted-foreground/60 resize-none transition-all focus:outline-none focus:bg-card focus:border-primary/55 focus:ring-[3px] focus:ring-primary/25 ${isRTL ? "text-right" : "text-left"}`}
              />
              <button onClick={send} disabled={busy}
                className="w-full min-h-[52px] rounded-[14px] bg-primary/20 border border-primary/40 text-foreground text-[14px] font-extrabold transition-all hover:bg-primary/25 disabled:opacity-45 disabled:saturate-[0.55]">
                {ar ? "صيفط" : "Send"}
              </button>
            </motion.div>
          )}
        </>
      )}
    </motion.div>
  );
};

export default FeedbackCard;
