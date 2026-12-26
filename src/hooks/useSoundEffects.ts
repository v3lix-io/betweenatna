let audioCtx: AudioContext | null = null;
function getAudioCtx(): AudioContext | null {
  if (audioCtx) return audioCtx;
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try { audioCtx = new Ctor(); } catch { return null; }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = "sine", volume = 0.08) {
  const audioCtx = getAudioCtx();
  if (!audioCtx) return;
  if (audioCtx.state === "suspended") void audioCtx.resume().catch(() => {});
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function vibrate(pattern: number | number[]) {
  if (navigator.vibrate) navigator.vibrate(pattern);
}

const soundEffects = {
  playTap: () => {
    playTone(800, 0.08, "sine", 0.05);
    vibrate(10);
  },
  playSubmit: () => {
    playTone(520, 0.12, "sine", 0.07);
    setTimeout(() => playTone(780, 0.15, "sine", 0.07), 80);
    vibrate(20);
  },
  playReveal: () => {
    playTone(440, 0.15, "triangle", 0.06);
    setTimeout(() => playTone(660, 0.15, "triangle", 0.06), 100);
    setTimeout(() => playTone(880, 0.2, "triangle", 0.08), 200);
    vibrate([15, 30, 15]);
  },
  playConfetti: () => {
    [523, 659, 784, 1047].forEach((f, i) =>
      setTimeout(() => playTone(f, 0.2, "triangle", 0.05), i * 60)
    );
    vibrate([10, 20, 10, 20, 30]);
  },
  playTick: () => {
    playTone(1200, 0.04, "square", 0.03);
  },
  playUrgent: () => {
    playTone(600, 0.15, "sawtooth", 0.04);
    setTimeout(() => playTone(600, 0.15, "sawtooth", 0.04), 200);
    vibrate([30, 50, 30]);
  },
};

export const useSoundEffects = () => soundEffects;
