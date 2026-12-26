import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Copy, Check, ArrowRight, Share2, ArrowLeft, User, Sparkles, Zap } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useLanguage } from "@/i18n/LanguageContext";
import { useSoundEffects } from "@/hooks/useSoundEffects";
import { guessGender, genderEmoji } from "@/lib/nameUtils";
import { getEffectiveGender, getDetectedGender, setGenderOverride } from "@/lib/playerProfile";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { getOrCreateInviteToken, loadSession } from "@/lib/session";

const MotionButton = motion(Button);

interface RoomLobbyProps {
  mode: "create" | "join" | "waiting-for-host";
  roomCode?: string;
  playerName: string;
  rawPlayerName?: string;
  rawPartnerName?: string;
  partnerName?: string | null;
  onBack: () => void;
  onJoin?: (code: string, name: string) => void | Promise<void>;
  onStart?: () => void;
  initialCode?: string;
  totalRounds?: number;
  onChangeRounds?: (n: 5 | 10) => void;
}

const Avatar = ({ name, lookupName, color, delay = 0, size = "md", editable = false, onChanged }: {
  name: string; lookupName?: string; color: "primary" | "secondary"; delay?: number; size?: "sm" | "md";
  editable?: boolean; onChanged?: () => void;
}) => {
  const sizeClasses = size === "sm" ? "w-10 h-10 text-sm" : "w-14 h-14 text-lg";
  const gradient = color === "primary"
    ? "from-primary/90 to-primary/60"
    : "from-secondary/90 to-secondary/60";
  const key = lookupName || name;
  const effective = getEffectiveGender(key);
  const gender = effective !== "unknown" ? effective : guessGender(key);
  const emoji = genderEmoji(gender);
  const needsGenderChoice = editable && getDetectedGender(key) === "unknown";

  const flip = (g: "male" | "female") => {
    setGenderOverride(key, g);
    onChanged?.();
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <motion.div
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94], delay }}
        className={`${sizeClasses} rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center font-bold text-primary-foreground shadow-lg relative overflow-hidden`}
      >
        <span className="relative z-10 text-3xl leading-none" aria-hidden>{emoji}</span>
      </motion.div>
      {needsGenderChoice && (
        <div className="flex items-center gap-1 bg-muted/30 border border-border/30 rounded-full p-0.5">
          <Button variant="ghost" size="icon" type="button" onClick={() => flip("male")}
            className={`w-8 h-8 min-h-[32px] rounded-full text-[11px] flex items-center justify-center transition-all ${gender === "male" ? "bg-primary/25 ring-1 ring-primary/50" : "opacity-50 hover:opacity-100"}`}
            aria-label="Male avatar" aria-pressed={gender === "male"}>👨</Button>
          <Button variant="ghost" size="icon" type="button" onClick={() => flip("female")}
            className={`w-8 h-8 min-h-[32px] rounded-full text-[11px] flex items-center justify-center transition-all ${gender === "female" ? "bg-primary/25 ring-1 ring-primary/50" : "opacity-50 hover:opacity-100"}`}
            aria-label="Female avatar" aria-pressed={gender === "female"}>👩</Button>
        </div>
      )}
    </div>
  );
};

const PulsingDots = () => (
  <div className="flex items-center gap-1.5">
    {[0, 1, 2].map(i => (
      <motion.div
        key={i}
        className="w-1.5 h-1.5 rounded-full bg-primary/60"
        animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
        transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
      />
    ))}
  </div>
);

const WaitingAvatar = ({ delay = 0 }: { delay?: number }) => (
  <motion.div
    initial={{ scale: 0 }}
    animate={{ scale: 1 }}
    transition={{ type: "spring", stiffness: 200, damping: 20, delay }}
    className="w-14 h-14 rounded-2xl border-2 border-dashed border-muted-foreground/30 flex items-center justify-center animate-[waitRing_2.4s_ease-in-out_infinite]"
  >
    <motion.div
      animate={{ opacity: [0.2, 0.5, 0.2] }}
      transition={{ duration: 2, repeat: Infinity }}
    >
      <User className="text-muted-foreground/30" size={20} />
    </motion.div>
  </motion.div>
);

const CodeDigit = ({ char, index }: { char: string; index: number }) => (
  <motion.span
    initial={{ opacity: 0, y: 12, rotateX: -90 }}
    animate={{ opacity: 1, y: 0, rotateX: 0 }}
    transition={{ delay: 0.1 + index * 0.06, type: "spring", stiffness: 300, damping: 20 }}
    className="inline-flex w-9 sm:w-10 h-11 sm:h-12 rounded-[10px] bg-card border border-border/95 shadow-[0_1px_2px_hsl(220_25%_8%/0.06),inset_0_-2px_0_hsl(var(--muted)/0.8)] items-center justify-center text-xl font-mono font-black text-foreground tabular-nums"
  >
    {char}
  </motion.span>
);

const RoundsPicker = ({ value, onChange }: { value: number; onChange?: (n: 5 | 10) => void }) => {
  const { lang } = useLanguage();
  const en = lang === "en";
  const opts: { n: 5 | 10; title: string; desc: string; icon: string }[] = [
    { n: 5, title: en ? "Quick match" : "خفيفة ظريفة", desc: en ? "5 rounds" : "5 جولات · ماتش سريع", icon: "⚡" },
    { n: 10, title: en ? "Full match" : "ماتش كامل", desc: en ? "10 rounds" : "10 جولات · التجربة الكاملة", icon: "🔥" },
  ];
  return (
    <div className="grid grid-cols-2 gap-2.5" dir={en ? "ltr" : "rtl"}>
      {opts.map((o) => {
        const active = value === o.n;
        return (
          <Button variant="outline" key={o.n} type="button" aria-pressed={active} disabled={!onChange} onClick={() => onChange?.(o.n)}
            className={`h-auto min-h-[84px] min-w-0 block whitespace-normal rounded-[14px] border p-3.5 text-start transition-all hover:-translate-y-px hover:border-primary/40 hover:shadow-[0_10px_24px_-14px_hsl(220_25%_8%/0.25)] ${active ? "border-primary bg-primary/[0.08] shadow-[0_0_0_1px_hsl(var(--primary)),0_12px_26px_-14px_hsl(var(--primary)/0.45)]" : "border-border/90 bg-card shadow-[0_1px_2px_hsl(220_25%_8%/0.04)]"}`}>
            <div className="text-[15px] font-extrabold text-foreground">{o.icon} {o.title}</div>
            <div className="text-[12px] text-muted-foreground mt-1 leading-[1.6]">{o.desc}</div>
          </Button>
        );
      })}
    </div>
  );
};

const RoomLobby = ({ mode, roomCode, playerName, rawPlayerName, rawPartnerName, partnerName, onBack, onJoin, onStart, initialCode, totalRounds = 10, onChangeRounds }: RoomLobbyProps) => {
  // Show the host's pick immediately; the room update catches up on the next sync.
  const [localRounds, setLocalRounds] = useState<5 | 10>(totalRounds === 5 ? 5 : 10);
  useEffect(() => { setLocalRounds(totalRounds === 5 ? 5 : 10); }, [totalRounds]);
  const [joinCode, setJoinCode] = useState(initialCode || "");
  const [joinName, setJoinName] = useState("");
  const [, force] = useState(0);
  const refresh = () => force(x => x + 1);
  const { t, isRTL } = useLanguage();
  const { playReveal } = useSoundEffects();
  const prevPartnerRef = useRef(partnerName);
  const taps = useRef({ count: 0, at: 0 });
  const [unlocking, setUnlocking] = useState(false);
  const [pin, setPin] = useState("");
  const [buying, setBuying] = useState(false);
  const [bought, setBought] = useState(false);
  const [winking, setWinking] = useState(false);
  const [cheatError, setCheatError] = useState("");
  const tapFhamateur = () => {
    const now = Date.now();
    taps.current.count = now - taps.current.at < 1800 ? taps.current.count + 1 : 1;
    taps.current.at = now;
    if (taps.current.count === 5) { taps.current.count = 0; if (!bought) setUnlocking(true); }
  };
  const buyBasha = async () => {
    const session = loadSession();
    if (!session || session.roomCode !== roomCode) { setCheatError(isRTL ? "الغرفة ماشي متاحة" : "Room unavailable"); return; }
    setBuying(true); setCheatError("");
    try {
      const { data, error } = await supabase.functions.invoke("maintenance-control", { body: { action: "bribe", pin, roomId: session.roomId, playerNumber: session.playerNumber } });
      if (error || !data?.ok) throw new Error("Activation failed");
      setPin(""); setUnlocking(false); setBought(true); setWinking(true);
      try { navigator.vibrate?.(35); } catch { /* unsupported haptics */ }
    } catch { setPin(""); setCheatError(isRTL ? "الكود ماشي صحيح ولا التفعيل ما متاحش، عاود جرب" : "Invalid code or activation unavailable. Try again."); }
    finally { setBuying(false); }
  };
  const secretAvatar = <>
    <div className="flex justify-center">
      <Button variant="ghost" size="icon" aria-label="Fhamateur" onClick={tapFhamateur} className="h-12 w-12 rounded-2xl text-3xl">{winking ? "😉" : "😏"}</Button>
    </div>
    <Dialog open={unlocking} onOpenChange={open => { if (!buying) { setUnlocking(open); setPin(""); setCheatError(""); } }}>
      <DialogContent className="max-w-sm rounded-2xl" dir={isRTL ? "rtl" : "ltr"}>
        <DialogTitle>{isRTL ? "ميكة الباشا 🤫" : "Basha's envelope 🤫"}</DialogTitle>
        <DialogDescription>{isRTL ? "دخل كود التحكم ديالك. التفعيل غير لهاد الماتش." : "Enter your control PIN. Only for this match."}</DialogDescription>
        <form onSubmit={e => { e.preventDefault(); void buyBasha(); }} className="space-y-3">
          <Input type="password" inputMode="numeric" autoComplete="off" maxLength={8} value={pin} disabled={buying} aria-label={isRTL ? "كود التحكم" : "Control PIN"} onChange={e => setPin(e.target.value.replace(/\D/g, ""))} />
          {cheatError && <p role="alert" className="text-sm text-destructive">{cheatError}</p>}
          <Button type="submit" className="w-full" disabled={pin.length !== 8 || buying}>{isRTL ? "شريه" : "Buy him"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  </>;
  useEffect(() => {
    setBought(false);
    setWinking(false);
  }, [roomCode]);

  useEffect(() => {
    if (!winking) return;
    const timer = setTimeout(() => setWinking(false), 3500);
    return () => clearTimeout(timer);
  }, [winking]);

  useEffect(() => {
    if (partnerName && !prevPartnerRef.current) {
      playReveal();
    }
    prevPartnerRef.current = partnerName;
  }, [partnerName, playReveal]);

  const getRoomLink = () => `${window.location.origin}/?join=${roomCode}&t=${getOrCreateInviteToken(roomCode || "")}`;
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [joining, setJoining] = useState(false);
  const flashCopied = (k: "code" | "link") => { setCopied(k); setTimeout(() => setCopied(null), 1600); };
  const copyCode = async () => {
    if (!roomCode) return;
    try { await navigator.clipboard.writeText(roomCode); flashCopied("code"); toast.success(t("lobby.codeCopied")); } catch { /* clipboard unavailable */ }
  };

  const shareRoom = async () => {
    if (!roomCode) return;
    const link = getRoomLink();
    try { await navigator.clipboard.writeText(link); flashCopied("link"); toast.success(t("lobby.linkCopied")); } catch { /* ignore */ }
    const shareData = { title: "betweenatna", text: t("lobby.shareText"), url: link };
    if (typeof navigator.share === "function") {
      try { await navigator.share(shareData); return; } catch (e) { if ((e as Error)?.name === "AbortError") return; }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${t("lobby.shareText")} ${link}`)}`, "_blank", "noopener");
  };

  const card = "w-full max-w-md min-w-0 py-3 sm:py-5";
  const backBtn = "w-full text-[15px] text-muted-foreground hover:text-foreground transition-all min-h-[52px] flex items-center justify-center gap-2 rounded-[14px] hover:bg-muted/45 font-semibold";
  const ctaBtn = "w-full h-14 text-base font-extrabold bg-gradient-accent text-primary-foreground rounded-[14px] flex items-center justify-center gap-2.5 disabled:opacity-45 disabled:saturate-[0.55] disabled:shadow-none transition-all shadow-[var(--shadow-accent)] hover:shadow-[0_10px_32px_-6px_hsl(var(--primary)/0.42)] hover:brightness-105 hover:-translate-y-px active:scale-[0.98]";

  // ─── Waiting for Host ───
  if (mode === "waiting-for-host") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
        className={card + " space-y-[22px]"}
      >
        {secretAvatar}
        <RoundsPicker value={totalRounds} />
        {/* Players */}
        <div className="flex items-center justify-center gap-5">
          <div className="flex flex-col items-center gap-2">
            <Avatar name={playerName} lookupName={rawPlayerName} color="secondary" delay={0.1} editable onChanged={refresh} />
            <span className="text-sm font-bold text-foreground max-w-[120px] text-center leading-tight">{playerName}</span>
          </div>
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.3, duration: 0.4 }}
            className="flex flex-col items-center gap-1"
          >
            <div className="w-11 h-[2px] bg-gradient-to-r from-secondary/40 via-primary/40 to-primary/40 rounded-full" />
            <PulsingDots />
          </motion.div>
          <div className="flex flex-col items-center gap-2">
            {partnerName ? (
              <Avatar name={partnerName} lookupName={rawPartnerName} color="primary" delay={0.2} />
            ) : (
              <WaitingAvatar delay={0.2} />
            )}
            <span className="text-sm font-bold text-foreground/80 max-w-[120px] text-center leading-tight">
              {partnerName || "Host"}
            </span>
          </div>
        </div>

        <div className="text-center space-y-2">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted/30 border border-border/20"
          >
            <span className="font-mono text-xs font-bold text-foreground/70 tracking-[0.2em]">{roomCode}</span>
          </motion.div>
          <motion.p
            animate={{ opacity: [0.4, 0.8, 0.4] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
            className="text-[15px] text-foreground/75 font-semibold"
          >
            {t("lobby.waitingHost", { name: partnerName || "Host" })}
          </motion.p>
        </div>

        <Button variant="ghost" onClick={onBack} className={backBtn}>
          <ArrowLeft size={14} className="rtl:rotate-180" />{t("lobby.leaveRoom")}
        </Button>
      </motion.div>
    );
  }

  // ─── Join Room ───
  if (mode === "join") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
        className={card + " space-y-[22px]"}
      >
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="space-y-1.5"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary/15 to-secondary/15 shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.14)] flex items-center justify-center">
              <Zap className="text-primary" size={16} />
            </div>
            <h3 className="text-[17px] font-extrabold text-foreground">{t("lobby.joinRoom")}</h3>
          </div>
          <p className="text-[13px] text-muted-foreground leading-[1.7] mt-1 ps-10">{t("welcome.startDesc")}</p>
        </motion.div>

        <div className="space-y-3.5">
          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="space-y-1.5">
            <label htmlFor="join-name" className={`text-xs font-semibold text-muted-foreground ${isRTL ? "text-right block" : ""}`}>
              {t("welcome.nameLabel")}
            </label>
            <Input
              id="join-name"
              value={joinName}
              onChange={(e) => setJoinName(e.target.value)}
              maxLength={50}
              placeholder={t("lobby.yourName")}
              className={`bg-muted/20 border-border/90 text-foreground placeholder:text-muted-foreground/60 text-base h-12 rounded-[14px] px-[18px] focus:bg-card focus:border-primary/55 focus:ring-[3px] focus:ring-primary/25 transition-all ${isRTL ? "text-right" : "text-left"}`}
            />
          </motion.div>
          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="space-y-1.5">
            <label htmlFor="join-code" className="text-xs font-semibold text-muted-foreground">
              {isRTL ? "كود الغرفة" : "Room Code"}
            </label>
            <Input
              id="join-code"
              dir="ltr"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
              placeholder={t("lobby.roomCode")}
              maxLength={6}
              className="bg-muted/20 border-border/90 text-foreground placeholder:text-muted-foreground/40 text-center text-2xl font-mono h-14 tracking-[0.4em] rounded-[14px] font-bold tabular-nums focus:bg-card focus:border-primary/55 focus:ring-[3px] focus:ring-primary/25 transition-all"
            />
          </motion.div>
        </div>

        <MotionButton
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={async () => { if (joining) return; setJoining(true); try { await onJoin?.(joinCode, joinName.trim()); } finally { setJoining(false); } }}
          disabled={joinCode.length < 6 || !joinName.trim() || joining}
          className={ctaBtn}
        >
          {t("lobby.join")} <ArrowRight size={16} className="rtl:rotate-180" />
        </MotionButton>

        <Button variant="ghost" onClick={onBack} className={backBtn}>
          <ArrowLeft size={14} className="rtl:rotate-180" />{t("lobby.back")}
        </Button>
      </motion.div>
    );
  }

  // ─── Create Room (Host Lobby) ───
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={card + " space-y-[22px]"}
    >
      {secretAvatar}
      {/* Header with icon */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-1.5"
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary/15 to-secondary/15 shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.14)] flex items-center justify-center">
            <Sparkles className="text-primary" size={16} />
          </div>
          <h3 className="text-[17px] font-extrabold text-foreground">{t("lobby.roomReady")}</h3>
        </div>
        <p className="text-[13px] text-muted-foreground leading-[1.7] mt-1 ps-10">{t("lobby.shareCode")}</p>
      </motion.div>

      {/* Room Code Display */}
      <MotionButton variant="outline" aria-label={t("lobby.tapCopy")}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        className="w-full h-auto block rounded-2xl px-5 pt-[22px] pb-[18px] text-center border-border/90 bg-muted/20 hover:bg-muted/35 hover:border-primary/35 shadow-[inset_0_1px_0_hsl(0_0%_100%/0.8)] relative overflow-hidden group"
        onClick={copyCode}
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.04),transparent_70%)] group-hover:opacity-100 opacity-0 transition-opacity" />
        <div dir="ltr" className="flex items-center justify-center gap-1.5 relative z-10">
          {roomCode?.split("").map((char, i) => (
            <CodeDigit key={i} char={char} index={i} />
          ))}
        </div>
        <p className="text-muted-foreground text-[12.5px] mt-3.5 flex items-center justify-center gap-1.5 font-semibold relative z-10">
          {copied === "code" ? <><Check size={12} className="text-primary" /> <span className="text-primary">{t("lobby.codeCopied")}</span></> : <><Copy size={10} /> {t("lobby.tapCopy")}</>}
        </p>
      </MotionButton>

      {/* Share Button: copies + opens apps */}
      <MotionButton
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        whileTap={{ scale: 0.97 }}
        onClick={shareRoom}
        className="w-full h-[52px] text-sm font-extrabold rounded-[14px] flex items-center justify-center gap-2 bg-gradient-accent text-primary-foreground shadow-[var(--shadow-accent)] hover:brightness-105 hover:-translate-y-px hover:shadow-[0_10px_32px_-6px_hsl(var(--primary)/0.42)] transition-all"
      >
        {copied === "link" ? <><Check size={14} />{t("lobby.linkCopied")}</> : <><Share2 size={14} />{t("lobby.share")}</>}
      </MotionButton>

      {/* Players Area */}
      <div className="border-y border-border/75 py-5">
        <div className="flex items-center justify-center gap-5">
          <div className="flex flex-col items-center gap-2">
            <Avatar name={playerName} lookupName={rawPlayerName} color="primary" delay={0.2} editable onChanged={refresh} />
            <span className="text-sm font-bold text-foreground max-w-[120px] text-center leading-tight">{playerName}</span>
          </div>

          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.4, duration: 0.4 }}
            className="flex flex-col items-center gap-1.5"
          >
            <div className="w-11 h-[2px] bg-gradient-to-r from-primary/30 to-secondary/30 rounded-full" />
            {!partnerName && <PulsingDots />}
            {partnerName && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <Sparkles className="text-primary/50" size={14} />
              </motion.div>
            )}
          </motion.div>

          <div className="flex flex-col items-center gap-2">
            <AnimatePresence mode="wait">
              {partnerName ? (
                <motion.div key="partner" initial={{ scale: 0, rotate: 15 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}>
                  <Avatar name={partnerName} lookupName={rawPartnerName} color="secondary" />
                </motion.div>
              ) : (
                <WaitingAvatar key="waiting" delay={0.3} />
              )}
            </AnimatePresence>
            <span className="text-sm font-bold text-foreground/80 max-w-[120px] text-center leading-tight">
              {partnerName || t("lobby.waitingPartner")}
            </span>
          </div>
        </div>
      </div>

      <RoundsPicker value={localRounds} onChange={onChangeRounds ? (n) => { setLocalRounds(n); onChangeRounds(n); } : undefined} />

      {/* Start / Waiting */}
      <AnimatePresence mode="wait">
        {partnerName ? (
          <motion.div
            key="start"
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
          >
            <MotionButton
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={onStart}
              className={ctaBtn}
            >
              {t("lobby.letsStart")} <ArrowRight size={16} className="rtl:rotate-180" />
            </MotionButton>
          </motion.div>
        ) : (
          null
        )}
      </AnimatePresence>

      <Button variant="ghost" onClick={onBack} className={backBtn}>
        <ArrowLeft size={14} className="rtl:rotate-180" />{t("lobby.cancel")}
      </Button>
    </motion.div>
  );
};

export default RoomLobby;
