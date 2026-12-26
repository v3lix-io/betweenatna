import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/i18n/LanguageContext";
import { trapRoundFor } from "@/lib/trapSchedule";

interface Props { playerName?: string; roomCode?: string; playerNumber: 1 | 2; roundNumber?: number; totalRounds?: number; partnerName?: string }

const EASE = [0.25, 0.46, 0.45, 0.94] as const;

/** Rare, one-time-per-player private box. Timing: see trapRoundFor (5 rounds: 2–3, 10 rounds: 3–7). */
const SecretJudgeTrap = ({ playerName, roomCode, playerNumber, roundNumber, totalRounds = 10, partnerName }: Props) => {
  const { isRTL, lang } = useLanguage();
  const [visible, setVisible] = useState(false);
  const [tip, setTip] = useState("");
  const [sent, setSent] = useState(false);
  // Each player gets ONE random round (3–7) per match, different from the partner's.
  const trapRound = trapRoundFor(roomCode, playerNumber, totalRounds);

  useEffect(() => {
    setSent(false);
    setTip("");
    setVisible(!!trapRound && roundNumber === trapRound);
  }, [trapRound, roundNumber]);

  const send = async () => {
    if (tip.trim().length < 2 || !roomCode || sent) return;
    const { data, error } = await supabase.functions.invoke("couples-game", { body: { action: "submit_secret_tip", roomCode, playerNumber, playerName, partnerName, tip: tip.trim() } });
    if (error || data?.ok === false) return;
    setSent(true);
    setTimeout(() => setVisible(false), 2800);
  };

  const ar = lang === "ar";
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.5, ease: EASE, delay: 0 }}
          className="relative w-full max-w-md rounded-2xl border border-primary/40 bg-card/60 backdrop-blur-md p-4 space-y-3 shadow-[var(--shadow-accent)]"
          dir={isRTL ? "rtl" : "ltr"}
        >
          <motion.span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-primary/50"
            animate={{ opacity: [0.2, 0.8, 0.2] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }} />
          {sent ? (
            <p className="text-[14px] font-semibold text-foreground text-center">
              {ar ? "صافي، التبركيكة وصلات 🤫 الفهاماطور غادي يتكلف بالباقي..." : "Got it 🤫 stays between us... the next question will handle it."}
            </p>
          ) : (
            <>
              <p className="text-[14px] font-bold text-foreground">
                {ar ? `🤫 تبركيكة سرية للفهاماطور على ${partnerName || "صاحبك"}` : `🤫 Secret tip for Fhamateur about ${partnerName || "your partner"}`}
              </p>
              <p className="text-[12px] text-muted-foreground">
                {ar ? "عندك ما تفرش؟ الفهاماطور كيتصنت... بركك عليه بشي سر ولا شك، والفهاماطور غادي يفرشو فالسؤال الجاي... ولكن رد بالك، حتى البركاك ما كيسلمش 😈" : "Drop a secret or suspicion — the next question will corner them. Only you see this box... but careful, even snitches get sold out 😈"}
              </p>
              <textarea
                value={tip} onChange={(e) => setTip(e.target.value.slice(0, 300))} rows={2}
                placeholder={ar ? "مثلا: كيقول ما كيغارش ولكن..." : "e.g. claims he's never jealous, but..."}
                className={`w-full rounded-xl bg-background/50 border border-border/50 p-3 text-[15px] text-foreground placeholder:text-muted-foreground/60 resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 ${isRTL ? "text-right" : "text-left"}`}
              />
              <div className="flex gap-2">
                <button onClick={send} disabled={tip.trim().length < 2} className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-[14px] font-bold transition-transform active:scale-[0.98] disabled:opacity-30">
                  {ar ? "سيفط التبركيكة" : "Send the tip"}
                </button>
                <button onClick={() => setVisible(false)} className="px-4 h-10 rounded-xl text-muted-foreground text-[13px]">
                  {ar ? "لا" : "Skip"}
                </button>
              </div>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SecretJudgeTrap;
