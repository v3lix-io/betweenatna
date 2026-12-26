import { motion } from "framer-motion";

interface JudgeProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "w-9 h-9 text-lg",
  md: "w-12 h-12 text-2xl",
  lg: "w-16 h-16 text-3xl",
};

const Judge = ({ size = "md", className = "" }: JudgeProps) => {
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={`relative rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center shrink-0 ${SIZE_CLASSES[size]} ${className}`}
      aria-label="Fhamateur"
    >
      <span className="relative z-10">🧐</span>
      <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.15),transparent)]" />
      <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-card border border-border/40 flex items-center justify-center text-[10px] shadow-sm">
        🌶️
      </div>
    </motion.div>
  );
};

export default Judge;
