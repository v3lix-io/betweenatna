import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Check, Lock, Send, SkipForward } from "lucide-react";
import { toast } from "sonner";
import CountdownTimer from "./CountdownTimer";
import Judge from "./Judge";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/i18n/LanguageContext";

type OwnConfession = {
  id: string;
  question: string;
  answer: string | null;
  status: "pending" | "answered" | "skipped";
};

type ConfessionResponse = {
  mine?: OwnConfession[];
  done?: { 1: boolean; 2: boolean };
  bothDone?: boolean;
  error?: string;
};

interface ConfessionsScreenProps {
  roomId: string;
  playerNumber: 1 | 2;
  partnerName: string;
  isHost: boolean;
  request: (body: Record<string, unknown>) => Promise<any>;
  onBothDone: () => void;
}

const EASE = [0.25, 0.46, 0.45, 0.94] as const;

const ConfessionsScreen = ({ roomId, playerNumber, partnerName, isHost, request, onBothDone }: ConfessionsScreenProps) => {
  const { lang, isRTL } = useLanguage();
  const isAr = lang === "ar";
  const [mine, setMine] = useState<OwnConfession[]>([]);
  const [done, setDone] = useState({ 1: false, 2: false });
  const [bothDone, setBothDone] = useState(false);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [waitingLine, setWaitingLine] = useState(0);
  const startedRef = useRef(false);

  const load = useCallback(async () => {
    const data = await request({ action: "get_confessions", roomId, playerNumber }) as ConfessionResponse;
    if (data?.error) throw new Error(data.error);
    setMine(Array.isArray(data?.mine) ? data.mine : []);
    setDone({ 1: data?.done?.[1] === true, 2: data?.done?.[2] === true });
    setBothDone(data?.bothDone === true);
    setLoaded(true);
    if (data?.bothDone && isHost && !startedRef.current) {
      startedRef.current = true;
      onBothDone();
    }
  }, [request, roomId, playerNumber, isHost, onBothDone]);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        await load();
      } catch (error) {
        if (!stopped) console.warn("Confessions sync failed", error);
      }
      if (!stopped) timer = setTimeout(poll, 2000);
    };
    void poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [load]);

  const current = mine.find((row) => row.status === "pending");
  const currentId = current?.id;
  useEffect(() => {
    setAnswer("");
    setBusy(false);
  }, [currentId]);

  const finish = useCallback(async (skip: boolean) => {
    if (!current || busy) return;
    if (!skip && !answer.trim()) return;
    setBusy(true);
    try {
      const data = await request({
        action: "submit_confession",
        roomId,
        playerNumber,
        confessionId: current.id,
        answer: skip ? "" : answer.trim(),
        skip,
      });
      if (data?.error) throw new Error(data.error);
      setAnswer("");
      await load();
    } catch (error: any) {
      toast.error(error?.message || (isAr ? "الجواب ما تسجلش، عاود" : "Could not save that — try again"));
    } finally {
      setBusy(false);
    }
  }, [current, busy, answer, request, roomId, playerNumber, load, isAr]);

  const skipCurrent = useCallback(() => { void finish(true); }, [finish]);

  const waitingLines = isAr
    ? [
        `${partnerName} باقي كيعصر مخو… بلاتي عليه 😏`,
        "الفهاماطور كيسجل كلشي فالكراس السري 🤫",
        "صاحبك باغي يكتب جريدة… غير تسنى نوبتك ☕",
      ]
    : [
        `${partnerName} is still thinking… give them a second 😏`,
        "Fhamateur is writing everything in the secret notebook 🤫",
        "Your partner is writing a whole novel… grab some coffee ☕",
      ];

  useEffect(() => {
    if (current || bothDone) return;
    const timer = setInterval(() => setWaitingLine((value) => (value + 1) % waitingLines.length), 4000);
    return () => clearInterval(timer);
  }, [current, bothDone, waitingLines.length]);

  const answeredCount = mine.filter((row) => row.status !== "pending").length;
  const otherPlayer = playerNumber === 1 ? 2 : 1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex min-h-screen min-h-[100dvh] flex-col items-center justify-center gap-[18px] overflow-y-auto px-5 py-20 sm:py-24"
    >
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="flex w-full max-w-md items-start gap-3 rounded-[20px] border border-primary/25 bg-card p-[18px] card-interactive"
      >
        <Judge size="sm" />
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">{isAr ? "الاعترافات السرية" : "Secret confessions"}</p>
          <p className="text-[15px] font-bold leading-[1.8] text-foreground">
            {isAr
              ? "هاد المرة غادي نسولكم على بعضياتكم، وغادي نستعمل الأجوبة ضدكم."
              : "This time I'm asking about each other — and I'll use your answers against you."}
          </p>
        </div>
      </motion.div>

      {current ? (
        <motion.div
          key={current.id}
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="w-full max-w-md space-y-4 rounded-[24px] border border-border/85 bg-card p-[22px] card-interactive sm:p-6"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="badge-pill">🤫 {answeredCount + 1}/2</span>
            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground">
              <Lock size={12} /> {isAr ? "صاحبك ما غادي يشوف والو دابا" : "Your partner can't see this yet"}
            </span>
          </div>

          <CountdownTimer key={current.id} seconds={60} onTimeUp={skipCurrent} paused={busy} />

          <p dir="auto" className="min-h-[72px] text-center text-[19px] font-bold leading-[1.8] text-foreground sm:text-[21px]">
            {current.question}
          </p>

          <Textarea
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            maxLength={300}
            disabled={busy}
            placeholder={isAr ? `شنو كتعرف على ${partnerName}؟` : `What do you know about ${partnerName}?`}
            className={`min-h-[130px] resize-none rounded-[14px] border-border/90 bg-muted/20 text-[17px] leading-[1.75] font-medium text-foreground placeholder:text-muted-foreground/60 focus-visible:bg-card focus-visible:border-primary/55 focus-visible:ring-[3px] focus-visible:ring-primary/25 ${isRTL ? "text-right" : "text-left"}`}
          />

          <div className="space-y-2">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => void finish(false)}
              disabled={busy || !answer.trim()}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-gradient-accent text-sm font-extrabold text-primary-foreground shadow-[var(--shadow-accent)] transition-all hover:brightness-105 disabled:opacity-45 disabled:saturate-[0.55] disabled:shadow-none"
            >
              <Send size={17} /> {busy ? (isAr ? "كنسجلو..." : "Saving...") : (isAr ? "سجلها فالسر" : "Seal the confession")}
            </motion.button>
            <button
              type="button"
              onClick={skipCurrent}
              disabled={busy}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[14px] text-[13px] font-semibold text-muted-foreground transition-all hover:bg-muted/40 hover:text-foreground disabled:opacity-45"
            >
              <SkipForward size={14} /> {isAr ? "دوز هاد السؤال" : "Skip this one"}
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex w-full max-w-md flex-col items-center gap-[18px] rounded-[24px] border border-border/85 bg-card p-7 text-center card-interactive"
        >
          <motion.div
            animate={bothDone ? { scale: [1, 1.08, 1] } : { rotate: [0, -5, 5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity }}
          >
            {bothDone ? <Check className="h-12 w-12 text-primary" /> : <Judge size="lg" />}
          </motion.div>
          <div className="space-y-2">
            <h2 className="text-xl font-black text-foreground">
              {bothDone
                ? (isAr ? "الكراس عامر بالفضايح!" : "The notebook is full!")
                : !loaded
                  ? (isAr ? "الفهاماطور كيحضر الأسئلة..." : "Fhamateur is preparing your questions...")
                  : (isAr ? "نتا ساليت، دابا دور صاحبك" : "You're done — your partner is still writing")}
            </h2>
            <motion.p
              key={bothDone ? "both-done" : waitingLine}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-[15px] font-medium leading-[1.75] text-muted-foreground"
            >
              {bothDone
                ? (isAr ? "الفهاماطور كيقاد أول سؤال… شد راسك 😈" : "Fhamateur is preparing round one… get ready 😈")
                : !loaded
                  ? (isAr ? "ثواني ونبداو" : "Just a moment")
                  : waitingLines[waitingLine]}
            </motion.p>
          </div>
          {loaded && !bothDone && (
            <div className="flex items-center gap-2 rounded-full bg-muted/40 shadow-[inset_0_0_0_1px_hsl(var(--border)/0.5)] px-4 py-2.5 text-[12px] font-bold text-muted-foreground">
              <span className={`h-2 w-2 rounded-full ${done[otherPlayer] ? "bg-primary" : "bg-muted-foreground/40"}`} />
              {done[otherPlayer]
                ? (isAr ? "صاحبك سالا — الجولة الأولى جاية" : "Your partner is done — round one is next")
                : (isAr ? "كنتسناو صاحبك يسالي" : "Waiting for your partner to finish")}
            </div>
          )}
        </motion.div>
      )}

      <p className="flex max-w-sm items-center justify-center gap-1.5 text-center text-[12px] font-medium text-muted-foreground">
        <Lock size={11} /> {isAr ? "الحقيقة والمؤلفين غادي يتكشفو غير فالحكم النهائي." : "Authors and truths are revealed only in the final verdict."}
      </p>
    </motion.div>
  );
};

export default ConfessionsScreen;
