import { useMemo } from "react";
import { motion } from "framer-motion";

interface ParticleBackgroundProps {
  variant?: "dots" | "orbs" | "sand" | "frost" | "mixed";
}

const ParticleBackground = ({ variant = "dots" }: ParticleBackgroundProps) => {
  const particles = useMemo(() => {
    if (variant === "frost") {
      return Array.from({ length: 25 }, (_, i) => ({
        id: i,
        x: `${Math.random() * 100}%`,
        y: `${-10 - Math.random() * 20}%`,
        size: 3 + Math.random() * 6,
        duration: 8 + Math.random() * 12,
        delay: Math.random() * 8,
        drift: 15 + Math.random() * 40,
      }));
    }
    if (variant === "sand") {
      return Array.from({ length: 30 }, (_, i) => ({
        id: i,
        x: `${Math.random() * 100}%`,
        y: `${Math.random() * 100}%`,
        size: 1.5 + Math.random() * 3,
        duration: 6 + Math.random() * 8,
        delay: Math.random() * 5,
        drift: 30 + Math.random() * 60,
      }));
    }
    if (variant === "orbs") {
      return Array.from({ length: 4 }, (_, i) => ({
        id: i,
        x: `${15 + i * 22}%`,
        y: `${20 + (i * 23) % 60}%`,
        size: 80 + i * 40,
        duration: 10 + i * 3,
        delay: i * 1.5,
        drift: 0,
      }));
    }
    return Array.from({ length: 20 }, (_, i) => ({
      id: i,
      x: `${5 + (i * 4.7) % 90}%`,
      y: `${8 + (i * 7.3) % 84}%`,
      size: 2 + (i % 3),
      duration: 4 + (i % 5) * 1.2,
      delay: i * 0.3,
      drift: 0,
    }));
  }, [variant]);

  if (variant === "frost") {
    const snowflakes = ["❄", "✦", "·", "✧", "❅"];
    return (
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {particles.map((p) => (
          <motion.div
            key={p.id}
            className="absolute select-none"
            style={{
              left: p.x,
              top: p.y,
              fontSize: p.size * 2.5,
              opacity: 0,
              color: `hsl(260 40% ${70 + Math.random() * 20}% / ${0.2 + Math.random() * 0.3})`,
            }}
            animate={{
              y: [0, window.innerHeight * 1.2],
              x: [0, p.drift, -p.drift * 0.5, p.drift * 0.3],
              opacity: [0, 0.7, 0.5, 0],
              rotate: [0, 180, 360],
            }}
            transition={{
              duration: p.duration,
              repeat: Infinity,
              delay: p.delay,
              ease: "linear",
            }}
          >
            {snowflakes[p.id % snowflakes.length]}
          </motion.div>
        ))}
      </div>
    );
  }

  if (variant === "sand") {
    return (
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {particles.map((p) => (
          <motion.div
            key={p.id}
            className="absolute rounded-full"
            style={{
              left: p.x,
              top: p.y,
              width: p.size,
              height: p.size,
              background: `hsl(42 70% ${50 + Math.random() * 20}% / ${0.15 + Math.random() * 0.25})`,
            }}
            animate={{
              x: [0, p.drift, -p.drift * 0.5, 0],
              y: [0, -p.drift * 0.7, p.drift * 0.3, 0],
              opacity: [0, 0.8, 0.5, 0],
            }}
            transition={{
              duration: p.duration,
              repeat: Infinity,
              delay: p.delay,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
    );
  }

  if (variant === "orbs" || variant === "mixed") {
    const orbs = [
      { id: 0, x: "12%", y: "18%", size: 160, duration: 12, delay: 0 },
      { id: 1, x: "65%", y: "25%", size: 200, duration: 15, delay: 1.5 },
      { id: 2, x: "35%", y: "60%", size: 140, duration: 11, delay: 3 },
      { id: 3, x: "80%", y: "70%", size: 180, duration: 14, delay: 2 },
      { id: 4, x: "50%", y: "40%", size: 120, duration: 13, delay: 4 },
    ];
    const dots = Array.from({ length: 24 }, (_, i) => ({
      id: i + 100,
      x: `${5 + (i * 4.2) % 90}%`,
      y: `${6 + (i * 7.8) % 88}%`,
      size: 2 + (i % 3),
      duration: 3.5 + (i % 6) * 1.1,
      delay: i * 0.4,
    }));

    return (
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {/* Large glowing orbs */}
        {orbs.map((p) => (
          <motion.div
            key={p.id}
            className="absolute rounded-full"
            style={{
              left: p.x,
              top: p.y,
              width: p.size,
              height: p.size,
              background: p.id % 2 === 0
                ? "radial-gradient(circle, hsl(345 82% 55% / 0.06), hsl(345 82% 55% / 0.02) 50%, transparent 70%)"
                : "radial-gradient(circle, hsl(270 65% 52% / 0.05), hsl(270 65% 52% / 0.015) 50%, transparent 70%)",
              filter: "blur(1px)",
            }}
            animate={{
              x: [0, 25, -20, 0],
              y: [0, -20, 15, 0],
              scale: [1, 1.15, 0.9, 1],
              opacity: [0.6, 1, 0.7, 0.6],
            }}
            transition={{
              duration: p.duration,
              repeat: Infinity,
              delay: p.delay,
              ease: "easeInOut",
            }}
          />
        ))}
        {/* Tiny floating shimmer dots */}
        {dots.map((p) => (
          <motion.div
            key={p.id}
            className="absolute rounded-full"
            style={{
              left: p.x,
              top: p.y,
              width: p.size,
              height: p.size,
              background: p.id % 3 === 0
                ? "hsl(345 82% 60% / 0.12)"
                : p.id % 3 === 1
                ? "hsl(270 65% 58% / 0.1)"
                : "hsl(0 0% 80% / 0.08)",
            }}
            animate={{
              opacity: [0, 0.8, 0.3, 0.9, 0],
              scale: [0.5, 1.3, 0.8, 1.2, 0.5],
              y: [0, -8, 4, -6, 0],
            }}
            transition={{
              duration: p.duration,
              repeat: Infinity,
              delay: p.delay,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-foreground/[0.03]"
          style={{
            left: p.x,
            top: p.y,
            width: p.size,
            height: p.size,
          }}
          animate={{
            opacity: [0, 0.6, 0],
            scale: [0.5, 1.2, 0.5],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
};

export default ParticleBackground;
