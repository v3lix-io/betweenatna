import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";
import { FHAMATOR_LYRICS, activeLyricIndex } from "@/lib/maintenanceAudio/fhamatorLyrics";
import trackAsset from "@/assets/fhamator.mp3.asset.json";
import { Button } from "@/components/ui/button";
import type { Language } from "./Header";

const AUDIO_SRC = trackAsset.url.startsWith("/")
  ? `https://betweenatna.lovable.app${trackAsset.url}`
  : trackAsset.url;

export function AudioLyricsPlayer({ lang }: { lang: Language }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [failed, setFailed] = useState(false);
  const reducedMotion = useReducedMotion();
  const isAr = lang === "ar";

  const togglePlay = async () => {
    const player = audioRef.current;
    if (!player) return;
    if (!player.paused) { player.pause(); return; }
    try { setFailed(false); await player.play(); }
    catch { setFailed(true); }
  };

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      const player = audioRef.current;
      if (player) setCurrentTime(player.currentTime);
    }, 100);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const activeIndex = activeLyricIndex(currentTime);
  const activeLine = FHAMATOR_LYRICS[activeIndex];
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <audio ref={audioRef} src={AUDIO_SRC} preload="none" loop
        onTimeUpdate={e => setCurrentTime(e.currentTarget.currentTime)}
        onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)}
        onError={() => { setFailed(true); setIsPlaying(false); }} />
      <div className="flex flex-col items-center gap-2">
        <Button type="button" variant="ghost" size="icon" data-audio-toggle="true"
          onClick={() => void togglePlay()}
          aria-label={isPlaying ? (isAr ? "وقف أغنية الفهاماطور" : "Pause Fhamator Anthem") : (isAr ? "شعل أغنية الفهاماطور" : "Play Fhamator Anthem")}
          className="h-11 w-11 rounded-full border waiting-5 waiting-6 waiting-20 waiting-16 waiting-17">
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </Button>
        <span className="text-[11px] waiting-20">{isAr ? "أغنية الفهاماطور" : "Fhamator Anthem"}</span>
      </div>
      <div className="flex min-h-[52px] w-full max-w-sm items-start justify-center text-center">
        <AnimatePresence mode="wait">
          {isPlaying && activeLine && <motion.p key={activeIndex} dir="auto"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="text-sm leading-relaxed waiting-20">
            {isAr ? activeLine.ar : activeLine.en}
          </motion.p>}
        </AnimatePresence>
        {failed && <p role="status" className="text-xs waiting-20">{isAr ? "الأغنية ما شعلاتش، عاود جرّب." : "Couldn't play the song. Please try again."}</p>}
      </div>
    </div>
  );
}
