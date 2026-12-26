import { motion } from "framer-motion";
import { useLanguage } from "@/i18n/LanguageContext";

interface ScoreBarProps {
  label: string;
  score: number;
  color: "primary" | "secondary";
  delay?: number;
}

const ScoreBar = ({ label, score, color, delay = 0 }: ScoreBarProps) => {
  const { t } = useLanguage();
  const labelKey = `score.${label}` as any;
  const displayLabel = t(labelKey) || label;

  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center text-[10px]">
        <span className="text-muted-foreground/40 font-mono tabular-nums font-bold">{score}%</span>
        <span className="font-semibold text-foreground/45 tracking-tight uppercase">{displayLabel}</span>
      </div>
      <div className="h-1.5 bg-muted/25 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
          className={`h-full rounded-full ${color === "primary" ? "bg-gradient-accent" : "bg-secondary/60"}`}
        />
      </div>
    </div>
  );
};

export default ScoreBar;
