import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HelpCircle, LogOut } from "lucide-react";
import ParticleBackground from "./ParticleBackground";
import { guessGender, genderEmoji } from "@/lib/nameUtils";
import { getEffectiveGender, getDisplayArabic } from "@/lib/playerProfile";

interface LoadingScreenProps {
  message?: string;
  /** Raw (latin or arabic) name of the current player, if known. */
  myName?: string;
  /** Raw name of the partner; null/empty shows a ghost "waiting" avatar. */
  partnerName?: string | null;
  /** Which mini-story to show on the stage. */
  stage?: "duo" | "judge" | "wait";
  onNudge?: () => void;
  onQuit?: () => void;
}



const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];


const avatarEmoji = (rawName?: string | null): string => {
  const key = (rawName || "").trim();
  if (!key) return genderEmoji("unknown");
  const eff = getEffectiveGender(key);
  return genderEmoji(eff !== "unknown" ? eff : guessGender(key));
};

const displayNameOf = (rawName?: string | null): string => {
  const key = (rawName || "").trim();
  if (!key) return "";
  const arabic = getDisplayArabic(key);
  return arabic || key;
};

/** One player token: gradient tile with gender emoji + initial badge + name. */
const PlayerChip = ({
  rawName,
  tone = "primary",
  ghost = false,
  delay = 0,
}: {
  rawName?: string | null;
  tone?: "primary" | "secondary";
  ghost?: boolean;
  delay?: number;
}) => {
  const gradient =
    tone === "primary" ? "from-primary/90 to-primary/55" : "from-secondary/90 to-secondary/55";
  const name = displayNameOf(rawName);
  const initial = (rawName || "?").charAt(0).toUpperCase();

  if (ghost) {
    return (
      <div className="flex flex-col items-center gap-2 w-20">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 18, delay }}
          className="w-[4.5rem] h-[4.5rem] rounded-3xl border-2 border-dashed border-border/60 flex items-center justify-center"
        >
          <motion.span
            animate={{ opacity: [0.25, 0.6, 0.25] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            className="text-muted-foreground/50"
          >
            <HelpCircle size={20} strokeWidth={2} />
          </motion.span>
        </motion.div>
        <motion.span
          animate={{ opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="text-[11px] text-muted-foreground/70 font-medium whitespace-nowrap"
        >
          كيتسنّى…
        </motion.span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2 w-20">
      <motion.div
        initial={{ scale: 0, rotate: -18 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 18, delay }}
        className={`w-[4.5rem] h-[4.5rem] rounded-3xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg relative`}
      >
        <span className="relative z-10 text-3xl" aria-hidden>
          {avatarEmoji(rawName)}
        </span>
        <span className="absolute bottom-0.5 right-0.5 z-20 w-5 h-5 rounded-full bg-card border border-border/40 text-[10px] font-bold flex items-center justify-center text-foreground">
          {initial}
        </span>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.2),transparent)]" />
      </motion.div>
      <span className="text-[12px] font-semibold text-foreground/90 truncate max-w-20">
        {name || "؟"}
      </span>
    </div>
  );
};

/** Animated connector between the two players (and toward the judge). */
const LinkBeam = ({ delay = 0 }: { delay?: number }) => (
  <div className="relative w-10 sm:w-14 flex items-center justify-center self-start mt-7">
    <motion.div
      className="h-px w-full bg-gradient-to-r from-primary/40 via-secondary/50 to-primary/40"
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={{ delay, duration: 0.7, ease: EASE }}
      style={{ transformOrigin: "center" }}
    />
    {/* traveling pulse */}
    <motion.div
      className="absolute top-1/2 -mt-[3px] w-1.5 h-1.5 rounded-full bg-gradient-accent shadow-sm"
      animate={{ x: [-22, 22], opacity: [0, 1, 1, 0], scale: [0.6, 1, 1, 0.6] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut", delay: delay + 0.4 }}
    />
  </div>
);

type Ripple = { id: number; x: number; y: number };

const LoadingScreen = ({
  message,
  myName,
  partnerName,
  stage = "duo",
  onNudge,
  onQuit,
}: LoadingScreenProps) => {
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const tap = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    if (navigator.vibrate) navigator.vibrate(8);
    const id = Date.now() + Math.random();
    setRipples((r) => [...r, { id, x: e.clientX, y: e.clientY }]);
    setTimeout(() => setRipples((r) => r.filter((x) => x.id !== id)), 900);
  };

  const hasPartner = !!partnerName;
  const stageKey = stage === "wait" || (!hasPartner && stage === "duo") ? "wait" : stage;
  const partner = displayNameOf(partnerName) || "صاحبك";

  const complaints = stageKey === "judge"
    ? ["الحكم كيفكر… ماتزربوش 🧐", "كنقلب فالدوسي ديالكم 📂", "هاد الأجوبة بغات وقتها 😮‍💨", "شوية صبر، الحكم ماشي روبو… ولا؟ 🤖"]
    : [
        `${partner} كيكتب رواية ولا شنو؟ 📚`,
        `واش ${partner} ناعس؟ 😴`,
        `${partner} كيفكر فالكذبة المناسبة 🤥`,
        `يا ${partner}، السؤال ماشي امتحان باك 📝`,
        `${partner} مشا يشاور مع ماماه 👵`,
        `كنظن ${partner} نسا راسو 💀`,
      ];
  const base = stageKey === "judge" ? "الفهاماطور كيحلل…" : message || "كنتسناو…";
  const text = seconds < 12 ? base : complaints[Math.floor((seconds - 12) / 7) % complaints.length];

  return (
    <div onPointerDown={tap} className="fixed inset-0 flex items-center justify-center px-6 text-center overflow-hidden" aria-label={message}>
      <ParticleBackground variant="dots" />
      <motion.div
        aria-hidden
        className="absolute w-[420px] h-[420px] rounded-full bg-primary/10 blur-3xl pointer-events-none"
        animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.85, 0.5] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="fixed inset-0 z-30 pointer-events-none">
        {ripples.map((r) => (
          <motion.span key={r.id}
            initial={{ scale: 0, opacity: 0.6 }} animate={{ scale: 4, opacity: 0 }} transition={{ duration: 0.85, ease: EASE }}
            className="absolute w-12 h-12 -ml-6 -mt-6 rounded-full border border-primary/60 bg-primary/10"
            style={{ left: r.x, top: r.y }} />
        ))}
      </div>

      {onQuit && (
        <div className="absolute top-4 inset-x-0 z-40 flex justify-center px-4">
          {confirmQuit ? (
            <div dir="rtl" className="glass-card rounded-full flex items-center gap-2 px-3 py-2 text-sm">
              <span className="font-semibold">نخرجو؟</span>
              <button type="button" onClick={onQuit} className="h-10 px-4 rounded-full bg-destructive text-destructive-foreground font-bold">خرج</button>
              <button type="button" onClick={() => setConfirmQuit(false)} className="h-10 px-4 rounded-full bg-muted text-foreground font-semibold">بقى</button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmQuit(true)} dir="rtl"
              className={`glass-card rounded-full h-11 px-4 flex items-center gap-2 text-sm font-semibold transition-colors hover:text-destructive ${seconds >= 30 ? "text-destructive border-destructive/50" : "text-muted-foreground"}`}>
              <LogOut size={16} />
              {seconds >= 30 ? "تبلوكات؟ خرج للرئيسية" : "خرج من اللعبة"}
            </button>
          )}
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="relative w-full max-w-xs rounded-[2.5rem] bg-card shadow-2xl overflow-hidden"
      >
        <div className="relative h-36 bg-gradient-accent flex items-end justify-center">
          <motion.div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,hsl(var(--card)/0.35),transparent_60%)]"
            animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} />
          <span className="absolute top-4 inset-x-0 text-center text-[11px] font-bold text-primary-foreground/90 tabular-nums" dir="ltr">
            {stageKey === "judge" ? "Fhamateur" : "Live"} · {String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")}
          </span>
          {stageKey === "judge" ? (
            <motion.div className="relative translate-y-1/2 w-24 h-24 rounded-full bg-card border-4 border-card shadow-xl flex items-center justify-center text-5xl"
              animate={{ rotate: [-6, 6, -6] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}>🧑‍⚖️</motion.div>
          ) : (
            <div className="relative translate-y-1/2 flex items-center" dir="ltr">
              {[{ n: myName, tone: "bg-primary/20" }, { n: hasPartner ? partnerName : null, tone: "bg-secondary/20" }].map((p, i) => (
                <motion.div key={i}
                  initial={{ scale: 0, x: i ? -20 : 20 }} animate={{ scale: 1, x: 0 }}
                  transition={{ type: "spring", stiffness: 240, damping: 16, delay: 0.1 + i * 0.12 }}
                  className={`w-20 h-20 rounded-full border-4 border-card shadow-xl flex items-center justify-center text-4xl bg-card ${i ? "-ml-4" : ""}`}>
                  <span className={`w-full h-full rounded-full flex items-center justify-center ${p.tone}`}>
                    {p.n ? avatarEmoji(p.n) : (
                      <motion.span animate={{ opacity: [0.3, 0.8, 0.3] }} transition={{ duration: 1.6, repeat: Infinity }} className="text-muted-foreground">
                        <HelpCircle size={26} />
                      </motion.span>
                    )}
                  </span>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-16 pb-7 px-6 space-y-5">
          {stageKey !== "judge" && (
            <p className="text-[13px] font-semibold text-muted-foreground" dir="rtl">
              {displayNameOf(myName) || "؟"} <span className="text-primary">×</span> {hasPartner ? partner : "كيتسنّى…"}
            </p>
          )}
          <AnimatePresence mode="wait">
            <motion.p key={text}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: EASE }} dir="rtl"
              className="text-xl font-black text-foreground leading-relaxed min-h-[4rem] flex items-center justify-center">
              {text}
            </motion.p>
          </AnimatePresence>
          <div className="flex justify-center gap-2" dir="ltr" aria-hidden>
            {[0, 1, 2].map((i) => (
              <motion.span key={i} className="w-2.5 h-2.5 rounded-full bg-primary"
                animate={{ y: [0, -8, 0], opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }} />
            ))}
          </div>
          {onNudge && stageKey === "wait" && (
            <button type="button" onClick={onNudge} dir="rtl"
              className="h-11 px-5 rounded-full bg-primary/15 text-primary font-bold text-sm active:scale-95 transition-transform">
              نغزو 👉
            </button>
          )}
          <p className="text-[11px] text-muted-foreground/70">ورك على الشاشة يلا تقلقتي 👆</p>
        </div>
      </motion.div>
    </div>
  );
};

export default LoadingScreen;
