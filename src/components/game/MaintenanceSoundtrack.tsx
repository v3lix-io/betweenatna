import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ExternalLink, Music2, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/i18n/LanguageContext";
import { AUTOPLAY_DELAY_MS, SOUNDTRACK_SOURCE, lyricAt } from "@/lib/soundtrack";

export default function MaintenanceSoundtrack({ source = SOUNDTRACK_SOURCE }: { source?: string }) {
  const { lang } = useLanguage();
  const en = lang === "en";
  const reduced = useReducedMotion();
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [countdown, setCountdown] = useState(5);
  const [blocked, setBlocked] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!source) return;
    const started = Date.now();
    const ticker = window.setInterval(() => setCountdown(Math.max(0, Math.ceil((AUTOPLAY_DELAY_MS - (Date.now() - started)) / 1000))), 200);
    const timer = window.setTimeout(() => {
      const player = audio.current;
      if (player && player.paused) void player.play().catch(() => setBlocked(true));
    }, AUTOPLAY_DELAY_MS);
    return () => { clearInterval(ticker); clearTimeout(timer); };
  }, [source]);
  const toggle = async () => {
    const player = audio.current;
    if (!player || !source) return;
    if (!player.paused) player.pause();
    else try { await player.play(); setBlocked(false); } catch { setBlocked(true); }
  };
  const line = lyricAt(time);
  return <div className="w-full max-w-md mx-auto text-center space-y-4">
    {source && <audio ref={audio} src={source} loop preload="metadata" onTimeUpdate={e => setTime(e.currentTarget.currentTime)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => { setFailed(true); setPlaying(false); }} />}
    <Button variant="outline" onClick={() => void toggle()} disabled={!source || failed} aria-label={playing ? (en ? "Pause soundtrack" : "وقف الأغنية") : (en ? "Play soundtrack" : "شعل الأغنية")} className={`soundtrack-control h-16 w-full rounded-full border-primary/40 bg-card/70 gap-4 ${playing ? "glow-accent" : ""}`}>
      <span className="flex h-9 w-9 rounded-full bg-primary/15 items-center justify-center text-primary">{playing ? <Pause /> : <Play />}</span>
      <span className="flex flex-col items-start text-start"><span className="font-bold">Fhamator</span><span className="text-xs text-muted-foreground">Hoba Hoba Spirit</span></span>
      <span aria-hidden className="ml-auto flex h-6 items-center gap-1">{[0, 1, 2, 3, 4].map(i => <motion.span key={i} className="w-1 h-4 rounded-full bg-primary" animate={playing && !reduced ? { scaleY: [0.3, 1, 0.4, 0.8] } : { scaleY: 0.3 }} transition={{ duration: 0.85, repeat: Infinity, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] }} />)}</span>
    </Button>
    <p className="text-xs text-muted-foreground" role="status">{!source ? (en ? "Soundtrack awaiting audio" : "الأغنية باقي ما تزادتش") : failed ? (en ? "Audio unavailable" : "ما قدرناش نشعلو الأغنية") : blocked ? (en ? "Tap play to start" : "برك باش تشعل الأغنية") : !playing && countdown > 0 ? (en ? `Starting in ${countdown}s` : `كتبدأ من بعد ${countdown} ثواني`) : playing ? (en ? "Now playing" : "الأغنية شاعلة") : (en ? "Paused" : "الأغنية واقفة")}</p>
    {!source && <Button asChild variant="link"><a href="https://youtu.be/QuZ5y_hfhL4" target="_blank" rel="noreferrer"><ExternalLink />{en ? "Listen on YouTube" : "سمعها فـ يوتيوب"}</a></Button>}
    <div className="min-h-20 flex items-center justify-center px-2" aria-live="off">
      <AnimatePresence mode="wait"><motion.p key={line?.start ?? "instrumental"} dir="rtl" initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }} className="text-lg font-bold leading-relaxed text-primary">{source && line ? line.text : <Music2 className="text-muted-foreground/40" size={24} />}</motion.p></AnimatePresence>
    </div>
  </div>;
}