import { forwardRef, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { WifiOff, Wifi, Loader2 } from "lucide-react";

type Visual = "offline" | "reconnecting" | "back" | null;

interface Props {
  /** Realtime/data sync state coming from the game room hook */
  syncStatus?: "connected" | "reconnecting";
}

const ConnectionIndicator = forwardRef<HTMLDivElement, Props>(({ syncStatus = "connected" }, ref) => {
  const [online, setOnline] = useState<boolean>(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [showBack, setShowBack] = useState(false);
  const wasDownRef = useRef(false);
  const backTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  const down = !online || syncStatus === "reconnecting";

  useEffect(() => {
    if (down) {
      wasDownRef.current = true;
      setShowBack(false);
      if (backTimer.current) clearTimeout(backTimer.current);
    } else if (wasDownRef.current) {
      wasDownRef.current = false;
      setShowBack(true);
      backTimer.current = setTimeout(() => setShowBack(false), 3000);
    }
    return () => {
      if (backTimer.current) clearTimeout(backTimer.current);
    };
  }, [down]);

  const visual: Visual = !online ? "offline" : syncStatus === "reconnecting" ? "reconnecting" : showBack ? "back" : null;

  const config = {
    offline: {
      icon: <WifiOff size={13} />,
      label: "Reconnecting…",
      sub: "ما كاينش الأنترنيت",
      className: "bg-destructive/90 text-destructive-foreground",
    },
    reconnecting: {
      icon: <Loader2 size={13} className="animate-spin" />,
      label: "Reconnecting…",
      sub: "كنرجعو نربطو",
      className: "bg-amber-500/90 text-white",
    },
    back: {
      icon: <Wifi size={13} />,
      label: "Back in game",
      sub: "رجعتي 🔥",
      className: "bg-emerald-500/90 text-white",
    },
  } as const;

  return (
    <AnimatePresence mode="wait">
      {visual && (
        <motion.div
          ref={ref}
          key={visual}
          initial={{ opacity: 0, y: -10, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.94 }}
          transition={{ duration: 0.28, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="fixed top-3 sm:top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
        >
          <div className={`${config[visual].className} backdrop-blur-xl rounded-full pl-3 pr-4 py-2 flex items-center gap-2 shadow-xl`}>
            {config[visual].icon}
            <span className="text-[12px] font-bold leading-none">{config[visual].label}</span>
            <span className="text-[11px] font-medium leading-none opacity-80">· {config[visual].sub}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});

ConnectionIndicator.displayName = "ConnectionIndicator";

export default ConnectionIndicator;
