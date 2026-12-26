export const AUTOPLAY_DELAY_MS = 5000;
// Connect only a user-supplied, permitted audio asset; never extract YouTube audio.
export const SOUNDTRACK_SOURCE: string | undefined = undefined;
export const soundtrackLyrics = [
  { start: 13, end: 18, text: "من كوكب قريب في رأس الدرب... أتى بطل القهوة" },
  { start: 19, end: 22.5, text: "يطير يطير، في الهضرة يطير... عبقري الفهامة" },
  { start: 22.5, end: 28, text: "بدون أذنين، كله فم... لا يغلق أبدا" },
  { start: 28, end: 32, text: "يحلل، يهلل، يفلسف، يخربق... فهاماطور" },
  { start: 32, end: 37, text: "واسع الجبهة قاصح الوجه... لا يمرڭ أبدا" },
  { start: 79, end: 88.5, text: "له دپلوم في العلم الكامل... في السياسة والدين والكرة والكرعين" },
  { start: 89, end: 92, text: "شعاره: أنا عندي الحق ولو طارت معزة!" },
  { start: 98, end: 105, text: "لسانه سلاح الكلاخ الشامل... والدخلان في الصحة" },
] as const;
// Draft cues from the uploaded prototype; calibrate against the supplied recording.
export function lyricAt(time: number) {
  return soundtrackLyrics.find(line => time >= line.start && time < line.end);
}
export function elapsedClock(since: string | null | undefined, now: number): string {
  if (!since || !Number.isFinite(Date.parse(since))) return "—";
  const seconds = Math.max(0, Math.floor((now - Date.parse(since)) / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
}