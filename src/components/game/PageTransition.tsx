import { motion, useReducedMotion } from "framer-motion";
import { useEffect, type ReactNode } from "react";

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
};

const pageTransition = {
  type: "tween" as const,
  ease: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number],
  duration: 0.25,
};

const PageTransition = ({ children, className = "" }: PageTransitionProps) => {
  const reducedMotion = useReducedMotion();
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }, []);
  return (
  <motion.div
    variants={reducedMotion ? { initial: { opacity: 1 }, animate: { opacity: 1 }, exit: { opacity: 1 } } : pageVariants}
    initial="initial"
    animate="animate"
    exit="exit"
    transition={{ ...pageTransition, duration: reducedMotion ? 0 : pageTransition.duration }}
    className={`min-w-0 ${className}`}
  >
    {children}
  </motion.div>
  );
};

export default PageTransition;
