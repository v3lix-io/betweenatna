import { motion } from "framer-motion";
import SharedForm from "./SharedForm";

const logoLetters = "betweenatna".split("");
const ease = [0.25, 0.46, 0.45, 0.94] as [number, number, number, number];

interface Props {
  onCreateRoom?: (name: string) => void;
  onJoinRoom?: () => void;
}

const SplitLayout = ({ onCreateRoom, onJoinRoom }: Props) => {
  return (
    <div className="fixed inset-0 overflow-y-auto">
      {/* Soft ambient glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] md:w-[560px] md:h-[560px] rounded-full bg-primary/[0.05] blur-[130px]" />

      <div className="relative min-h-full flex items-center justify-center px-5 pt-20 pb-24 md:py-16">
        <div className="w-full max-w-[880px] lg:max-w-[960px] flex flex-col md:flex-row md:items-center md:justify-between gap-10 md:gap-12 lg:gap-20">
          {/* Brand */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease }}
            className="flex-1 text-center md:text-left"
          >
            <h1
              dir="ltr"
              className="text-[48px] sm:text-[54px] lg:text-[66px] font-black tracking-[-0.045em] lowercase select-none leading-none"
              style={{ unicodeBidi: "isolate" }}
            >
              {logoLetters.map((letter, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + i * 0.04, duration: 0.5, ease }}
                  className={i >= 7 ? "text-gradient-accent" : "text-foreground"}
                >
                  {letter}
                </motion.span>
              ))}
            </h1>
            <motion.p
              dir="ltr"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7, duration: 0.5 }}
              className="mt-3.5 text-xs sm:text-sm tracking-[0.26em] indent-[0.26em] md:pl-1 lowercase text-muted-foreground"
            >
              answer • compare • get roasted.
            </motion.p>
          </motion.div>

          {/* Form */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.6, ease }}
            className="w-full max-w-sm mx-auto md:mx-0"
          >
            <SharedForm
              onCreateRoom={onCreateRoom}
              onJoinRoom={onJoinRoom}
              cardClassName="bg-card/70 backdrop-blur-xl border-border/40 shadow-2xl"
            />
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default SplitLayout;
