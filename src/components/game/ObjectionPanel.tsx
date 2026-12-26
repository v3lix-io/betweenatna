import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";

const EASE = [0.25, 0.46, 0.45, 0.94] as const;

interface ObjectionView {
  used: { 1: boolean; 2: boolean };
  current: { id: string; player: 1 | 2; status: "writing" | "done"; startedAt: string; text: string | null; reply: string | null } | null;
  completed?: { id: string; player: 1 | 2; text: string | null; reply: string | null }[];
  seconds: number;
}

interface Props {
  roomId: string;
  playerNumber: 1 | 2;
  myName: string;
  partnerName: string;
  lastRoast: string;
  onBusyChange?: (busy: boolean) => void;
}

const ObjectionPanel = ({ roomId, playerNumber, myName, partnerName, lastRoast, onBusyChange }: Props) => {
  const { lang } = useLanguage();
  const ar = lang === "ar";
  const [view, setView] = useState<ObjectionView | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const submitted = useRef(false);

  const call = useCallback(async (action: string, extra: Record<string, unknown> = {}) => {
    const { data, error } = await supabase.functions.invoke("couples-game", { body: { action, roomId, playerNumber, language: lang, ...extra } });
    let payload = data;
    if (error && (error as { context?: unknown }).context instanceof Response) {
      payload = await ((error as { context: Response }).context.clone().json().catch(() => null));
    }
    if (payload?.used) setView(payload as ObjectionView);
    return payload;
  }, [roomId, playerNumber, lang]);

  useEffect(() => {
    void call("get_objection");
    const id = setInterval(() => void call("get_objection"), 2000);
    return () => clearInterval(id);
  }, [call]);

  const cur = view?.current || null;
  const writing = cur?.status === "writing";
  const iAmWriting = writing && cur?.player === playerNumber;
  const deadline = cur ? Date.parse(cur.startedAt) + (view?.seconds || 60) * 1000 : 0;
  const left = Math.max(0, Math.ceil((deadline - now) / 1000));

  useEffect(() => { onBusyChange?.(!!writing); }, [writing, onBusyChange]);
  useEffect(() => {
    if (!writing) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [writing]);

  const submit = useCallback(async () => {
    if (submitted.current) return;
    submitted.current = true;
    setBusy(true);
    try {
      const payload = await call("submit_objection", { text: text.trim(), lastRoast });
      if (!payload?.used || payload.error) { submitted.current = false; toast.error(ar ? "ما تسجلش الاحتجاج، عاود صيفطو" : "Appeal was not saved. Try again."); }
    } catch { submitted.current = false; toast.error(ar ? "ما تسجلش الاحتجاج، عاود صيفطو" : "Appeal was not saved. Try again."); }
    finally { setBusy(false); }
  }, [call, text, lastRoast, ar]);

  useEffect(() => {
    if (iAmWriting && left === 0) void submit();
  }, [iAmWriting, left, submit]);

  const start = async () => {
    setBusy(true);
    submitted.current = false;
    setNow(Date.now());
    try { const payload = await call("start_objection", { lastRoast }); if (!payload?.used || payload.error) toast.error(ar ? "تسنى يكمل احتجاج صاحبك" : "Wait until your partner finishes appealing."); }
    catch { toast.error(ar ? "ما قدرناش نبداو الاحتجاج، عاود جرب" : "Could not start appeal. Try again."); }
    finally { setBusy(false); setConfirming(false); }
  };

  if (!view) return null;
  const iUsed = view.used[playerNumber];
  const completed = view.completed ?? [];

  const idleCard = (
          <motion.div key="idle" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5, ease: EASE }}
            className="space-y-3 rounded-[20px] border border-dashed border-primary/40 bg-card/60 p-[18px]">
            {confirming ? (
              <>
                <p className="text-center text-[13px] font-semibold text-foreground">
                  {ar ? "كتب جملة تحتج بها على الحكم. ردّ بالك: كل مرة كتحتج، الفهاماطور كيتعصب كثر. متأكد؟" : "Write one line appealing the verdict. Careful: every appeal makes Fhamateur angrier. Sure?"}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setConfirming(false)} className="min-h-[52px] rounded-[14px] border border-border/90 text-[13px] font-bold text-muted-foreground transition-all hover:bg-muted/40 hover:text-foreground">{ar ? "خليها" : "Never mind"}</button>
                  <motion.button whileTap={{ scale: 0.97 }} disabled={busy} onClick={() => void start()}
                    className="min-h-[52px] rounded-[14px] bg-gradient-accent text-[13px] font-extrabold text-primary-foreground shadow-[var(--shadow-accent)] transition-all hover:brightness-105 disabled:opacity-45 disabled:saturate-[0.55] disabled:shadow-none">{ar ? "يالاه، قلبها!" : "Flip it!"}</motion.button>
                </div>
              </>
            ) : (
              <>
                <motion.button whileTap={{ scale: 0.97 }} onClick={() => setConfirming(true)}
                  className="min-h-[52px] w-full rounded-[14px] border border-primary/50 bg-primary/10 text-[15px] font-black text-foreground transition-all hover:bg-primary/15">
                  قلّب 6-9 🔄
                </motion.button>
                <p className="text-center text-[12px] text-muted-foreground">{ar ? "ما عجبكش الحكم؟ احتج عليه (مرة فكل جولة)" : "Don't like the verdict? Appeal it (once per round)"}</p>
              </>
            )}
          </motion.div>
  );

  return (
    <section className="w-full max-w-md" data-testid="objection-panel">
      <div className="mb-3 space-y-3">
        {completed.map((c) => {
          const name = c.player === playerNumber ? myName : partnerName;
          return (
            <motion.div key={c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ease: EASE }}
              className="space-y-3 rounded-[20px] border border-primary/40 bg-card p-[22px] card-interactive">
              <div className="text-[12px] font-black uppercase tracking-[0.14em] text-primary">
                🔄 {ar ? `${name} قلبها 6-9` : `${name} flipped it 6-9`}
              </div>
              <p className="rounded-[14px] bg-muted/35 shadow-[inset_0_0_0_1px_hsl(var(--border)/0.45)] px-4 py-3 text-[14px] italic leading-[1.75] text-muted-foreground">
                « {c.text || (ar ? "… سكت وما كتب والو" : "… went silent")} »
              </p>
              <div className="flex gap-2">
                <span aria-hidden className="text-xl">☕</span>
                <p className="text-[15px] font-bold leading-[1.8] text-foreground">{c.reply}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
      <AnimatePresence mode="wait">
        {iAmWriting ? (
          <motion.div key="writing" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ ease: EASE }}
            className="space-y-3 rounded-[20px] border-2 border-primary bg-primary/10 p-[22px] shadow-[0_0_30px_hsl(var(--primary)/0.35)]">
            <div className="flex items-center justify-between">
              <p className="text-[14px] font-black text-foreground">{ar ? "الفهاماطور كيتصنت ليك… دافع على راسك!" : "Fhamateur is listening… defend yourself!"}</p>
            </div>
            <textarea autoFocus maxLength={160} value={text} onChange={(e) => setText(e.target.value)} disabled={busy}
              aria-label={ar ? "دفاعك" : "Your defense"}
              placeholder={ar ? "جملة وحدة… قصفو ولا برر راسك" : "One line… defend or fire back"}
              className="h-20 w-full resize-none rounded-[14px] border border-border/90 bg-muted/20 p-3.5 text-[15px] leading-[1.75] text-foreground outline-none transition-all focus:bg-card focus:border-primary/55 focus:ring-[3px] focus:ring-primary/25" />
            <motion.button whileTap={{ scale: 0.97 }} disabled={busy} onClick={() => void submit()}
              className="min-h-[52px] w-full rounded-[14px] bg-gradient-accent text-sm font-extrabold text-primary-foreground shadow-[var(--shadow-accent)] transition-all hover:brightness-105 disabled:opacity-45 disabled:saturate-[0.55] disabled:shadow-none">
              {busy ? (ar ? "الفهاماطور كيوجد الرد…" : "Fhamateur is cooking a reply…") : (ar ? "صيفط ليه 🔥" : "Send it 🔥")}
            </motion.button>
          </motion.div>
        ) : writing ? (
          <motion.div key="watching" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="space-y-2 rounded-[20px] border border-secondary/40 bg-card p-[22px] text-center card-interactive">
            <motion.div animate={{ rotate: [0, -8, 8, 0] }} transition={{ duration: 1.2, repeat: Infinity }} className="text-3xl" aria-hidden>🍿</motion.div>
            <p className="text-[14px] font-bold text-foreground">
              {ar ? `${partnerName} ما رضاش بالقصف وكيعرق باش يدافع على راسو…` : `${partnerName} rejected the roast and is sweating out a defense…`}
            </p>
            <p className="text-[13px] text-muted-foreground">{ar ? `بلاتي نشوفو هاد الكذبة كي غاتكون 😏` : `Let's see what lie this turns into 😏`}</p>
          </motion.div>
        ) : !iUsed ? idleCard : null}
      </AnimatePresence>
    </section>
  );
};

export default ObjectionPanel;
