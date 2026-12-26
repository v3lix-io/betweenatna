import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Loader2, AlertCircle, RotateCw, Home, Pencil } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/i18n/LanguageContext";

export type RejoinStep = "room" | "results" | "answers" | "done";
export type RejoinStatus = "pending" | "active" | "done" | "error";

interface Props {
  current: RejoinStep;
  error?: string | null;
  initialCode?: string;
  initialName?: string;
  onRetry?: () => void;
  onRetryWithCredentials?: (code: string, name: string) => void;
  onCancel?: () => void;
}

const ORDER: RejoinStep[] = ["room", "results", "answers", "done"];

const RejoiningScreen = ({ current, error, initialCode = "", initialName = "", onRetry, onRetryWithCredentials, onCancel }: Props) => {
  const { isRTL } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [code, setCode] = useState(initialCode);
  const [name, setName] = useState(initialName);
  const [elapsed, setElapsed] = useState(0);

  // Smooth elapsed counter (drives ETA)
  useEffect(() => {
    if (error) return;
    const start = Date.now();
    const id = setInterval(() => setElapsed(Date.now() - start), 100);
    return () => clearInterval(id);
  }, [error]);

  const labels: Record<RejoinStep, { ar: string; en: string }> = {
    room: { ar: "كنرجعوك للغرفة...", en: "Restoring room..." },
    results: { ar: "كنحملو نتائج الجولات...", en: "Loading round results..." },
    answers: { ar: "كنحملو الأجوبة...", en: "Loading answers..." },
    done: { ar: "جاهز!", en: "Ready!" },
  };

  const indexOf = (s: RejoinStep) => ORDER.indexOf(s);
  const statusOf = (s: RejoinStep): RejoinStatus => {
    if (error) return indexOf(s) <= indexOf(current) ? (indexOf(s) === indexOf(current) ? "error" : "done") : "pending";
    if (indexOf(s) < indexOf(current)) return "done";
    if (indexOf(s) === indexOf(current)) return "active";
    return "pending";
  };

  // Smooth percentage: discrete progress (per step) + a small intra-step ramp.
  const stepIdx = indexOf(current);
  const baseProgress = error ? Math.max(stepIdx / ORDER.length, 0.1) * 100 : (stepIdx / (ORDER.length - 1)) * 100;
  const intraStep = error ? 0 : Math.min(elapsed / 2500, 0.95) * (100 / (ORDER.length - 1));
  const percent = error
    ? Math.round(baseProgress)
    : Math.min(99, Math.round((stepIdx === ORDER.length - 1 ? 100 : baseProgress + intraStep)));
  const etaSec = error ? 0 : Math.max(0, Math.round((((ORDER.length - 1) - stepIdx) * 2500 - (elapsed % 2500)) / 1000));

  return (
    <div className="min-h-[100dvh] flex items-center justify-center px-5">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-sm bg-card/80 backdrop-blur-xl border border-border/40 rounded-3xl p-6 sm:p-8 space-y-6 shadow-[var(--shadow-card)]"
      >
        <div className="text-center space-y-1.5">
          <h2 className="text-lg font-bold text-foreground">
            {error ? (isRTL ? "تعذّر استرجاع الجلسة" : "Couldn't restore your session") : (isRTL ? "كنرجعوك للعبة..." : "Reconnecting...")}
          </h2>
          <p className="text-[13px] text-muted-foreground">
            {error
              ? (isRTL ? "تأكد من كود الغرفة والإسم وعاود حاول." : "Check the room code and your name, then try again.")
              : (isRTL ? "كنحضرو الحالة ديالك..." : "Restoring your last session...")}
          </p>
        </div>

        {/* Smooth progress bar with percent + ETA */}
        {!error && (
          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-full bg-muted/40 overflow-hidden">
              <motion.div
                className="h-full bg-gradient-accent rounded-full"
                animate={{ width: `${percent}%` }}
                transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground/70">
              <span>{percent}%</span>
              <span>{etaSec > 0 ? (isRTL ? `≈ ${etaSec}s` : `~${etaSec}s left`) : (isRTL ? "تقريبا جاهز..." : "almost ready...")}</span>
            </div>
          </div>
        )}

        <ul className="space-y-3">
          {ORDER.filter(s => s !== "done").map(step => {
            const st = statusOf(step);
            return (
              <li key={step} className={`flex items-center gap-3 ${isRTL ? "flex-row-reverse text-right" : ""}`}>
                <span className={`w-7 h-7 rounded-full flex items-center justify-center border ${
                  st === "done" ? "bg-primary/15 border-primary/30 text-primary" :
                  st === "active" ? "bg-muted/40 border-border/40 text-foreground" :
                  st === "error" ? "bg-destructive/15 border-destructive/30 text-destructive" :
                  "bg-muted/20 border-border/20 text-muted-foreground/40"
                }`}>
                  {st === "done" && <Check size={14} />}
                  {st === "active" && <Loader2 size={14} className="animate-spin" />}
                  {st === "error" && <AlertCircle size={14} />}
                  {st === "pending" && <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40" />}
                </span>
                <span className={`text-sm font-medium ${
                  st === "pending" ? "text-muted-foreground/50" :
                  st === "error" ? "text-destructive" : "text-foreground/90"
                }`}>
                  {labels[step][isRTL ? "ar" : "en"]}
                </span>
              </li>
            );
          })}
        </ul>

        {error && (
          <div className="space-y-2">
            {!editing && (
              <button
                onClick={onRetry}
                className="w-full h-12 rounded-xl bg-gradient-accent text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 shadow-[var(--shadow-accent)] hover:brightness-110 active:scale-[0.98] transition-all"
              >
                <RotateCw size={15} /> {isRTL ? "عاود حاول" : "Try again"}
              </button>
            )}

            {!editing ? (
              <button
                onClick={() => setEditing(true)}
                className="w-full h-11 rounded-xl bg-muted/30 hover:bg-muted/50 text-foreground/80 font-medium text-sm flex items-center justify-center gap-2 transition-all"
              >
                <Pencil size={13} /> {isRTL ? "بدّل الإسم / الكود" : "Change name / code"}
              </button>
            ) : (
              <div className="space-y-2 p-3 rounded-xl bg-muted/20 border border-border/30">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-[0.12em]">
                    {isRTL ? "الإسم" : "Name"}
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isRTL ? "الإسم ديالك" : "Your name"}
                    className={`bg-background/60 border-border/30 h-11 rounded-lg ${isRTL ? "text-right" : "text-left"}`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-[0.12em]">
                    {isRTL ? "كود الغرفة" : "Room code"}
                  </label>
                  <Input
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="ABC123"
                    maxLength={6}
                    className="bg-background/60 border-border/30 h-11 rounded-lg text-center font-mono tracking-[0.3em] font-bold"
                  />
                </div>
                <button
                  onClick={() => {
                    if (code.trim().length >= 4 && name.trim()) {
                      onRetryWithCredentials?.(code.trim().toUpperCase(), name.trim());
                    }
                  }}
                  disabled={code.trim().length < 4 || !name.trim()}
                  className="w-full h-11 rounded-lg bg-gradient-accent text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 shadow-[var(--shadow-accent)] hover:brightness-110 disabled:opacity-30 transition-all"
                >
                  <RotateCw size={14} /> {isRTL ? "حاول بهاد المعطيات" : "Retry with these"}
                </button>
              </div>
            )}

            <button
              onClick={onCancel}
              className="w-full h-11 rounded-xl text-muted-foreground/70 hover:text-foreground font-medium text-sm flex items-center justify-center gap-2 transition-all"
            >
              <Home size={14} /> {isRTL ? "رجوع للبداية" : "Back to start"}
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default RejoiningScreen;
