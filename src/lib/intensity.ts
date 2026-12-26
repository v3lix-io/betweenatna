export type Intensity = "light" | "spicy" | "savage";

const KEY = "betweenatna_intensity";

export function getIntensity(): Intensity {
  if (typeof window === "undefined") return "savage";
  let v: string | null = null;
  try { v = localStorage.getItem(KEY); } catch { /* storage unavailable */ }
  return v === "light" || v === "spicy" || v === "savage" ? v : "savage";
}

export function setIntensity(v: Intensity) {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* ignore */
  }
}

export const INTENSITY_META: Record<Intensity, { emoji: string; arLabel: string; enLabel: string }> = {
  light: { emoji: "😊", arLabel: "normal", enLabel: "Normal" },
  spicy: { emoji: "🤪", arLabel: "khfif", enLabel: "Khfif" },
  savage: { emoji: "💀", arLabel: "9ase7", enLabel: "9ase7" },
};

