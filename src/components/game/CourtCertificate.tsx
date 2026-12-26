import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import html2canvas from "html2canvas";
import { QRCodeSVG } from "qrcode.react";
import { Download, Share2 } from "lucide-react";
import type { FinalResult } from "@/types/game";
import template from "@/assets/case-archive-template.jpg";

interface Props { player1Name: string; player2Name: string; result: FinalResult; }

const W = 1072, H = 1920;
const box = (x: number, y: number, w: number, h: number): CSSProperties => ({
  position: "absolute", left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%`,
});
const cut = (s: string | undefined, n: number) => { const t = (s || "").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };

const Field = ({ style, className = "", children }: { style: CSSProperties; className?: string; children: ReactNode }) => (
  <div dir="rtl" style={style} className={`flex flex-col items-center justify-center text-center overflow-hidden leading-snug font-bold ${className}`}>{children}</div>
);

const CourtCertificate = ({ player1Name, player2Name, result }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const caseNo = `${new Date().getFullYear()}/#${String(Math.abs((player1Name + player2Name).split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) % 99999).padStart(5, "0")}`;
  const d = new Date();
  const date = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  const badge = (name: string) => (Array.isArray(result.personality_badges) ? result.personality_badges : []).find((b) => b?.player === name);
  const b1 = badge(player1Name), b2 = badge(player2Name);
  const funny = result.highlights?.[0];
  const biggestL = result.loser ? `${result.loser}: ${result.loser_reason || ""}` : result.awards?.[0]?.winner ? `${result.awards[0].winner}: ${result.awards[0].name || ""}` : "";
  const biggestLeak = result.biggest_leak || (result.confessions_reveal?.[0]
    ? `${result.confessions_reveal[0].text} — ${result.confessions_reveal[0].fake ? "الفهاماطور" : result.confessions_reveal[0].author}`
    : "");
  const callback = biggestLeak ? `🚨 ${biggestLeak}` : result.callbacks?.[0]?.text;
  const comment = result.troll_advice || result.advice || result.final_roast || result.summary;
  const dark = "text-certificate-foreground";

  const render = async () => {
    if (!ref.current) return null;
    const canvas = await html2canvas(ref.current, { backgroundColor: null, scale: 1072 / ref.current.offsetWidth, useCORS: true });
    return new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  };
  const download = async () => {
    setBusy(true);
    let blob: Blob | null = null;
    try { blob = await render(); } catch { /* render failed */ } finally { setBusy(false); }
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "betweenatna-case-archive.png"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const share = async () => {
    setBusy(true);
    let blob: Blob | null = null;
    try { blob = await render(); } catch { /* render failed */ } finally { setBusy(false); }
    if (!blob) return;
    const file = new File([blob], "betweenatna-case-archive.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
    else download();
  };

  return (
    <div className="w-full max-w-md space-y-3">
      <div ref={ref} className="relative mx-auto overflow-hidden rounded-md" style={{ width: 340, height: 340 * H / W }}>
        <img src={template} alt="" className="absolute inset-0 w-full h-full" />
        <Field style={box(505, 345, 190, 40)} className="text-certificate text-[9px]"><span dir="ltr">{caseNo}</span></Field>
        <Field style={box(118, 492, 375, 200)} className={dark}>
          <span className="text-[15px] font-black">{cut(player1Name, 18)}</span>
          {b1 && <span className="text-[9px] font-semibold opacity-75 mt-1">{b1.emoji} {cut(b1.badge, 40)}</span>}
        </Field>
        <Field style={box(583, 492, 375, 200)} className={dark}>
          <span className="text-[15px] font-black">{cut(player2Name, 18)}</span>
          {b2 && <span className="text-[9px] font-semibold opacity-75 mt-1">{b2.emoji} {cut(b2.badge, 40)}</span>}
        </Field>
        <Field style={box(437, 797, 206, 46)} className={`${dark} text-[13px] font-black`}><span dir="ltr">{result.finalScore}%</span></Field>
        <Field style={box(100, 932, 552, 62)} className="text-certificate text-[12px] font-black">{cut(result.winner || "—", 30)}</Field>
        <Field style={box(695, 838, 278, 152)} className={`${dark} text-[10px] font-black px-1`}>{cut(result.title, 60)}</Field>
        <Field style={box(110, 1162, 268, 82)} className={`${dark} text-[7.5px] px-1`}>{cut(funny ? `${funny.player}: ${funny.answer}` : "", 55)}</Field>
        <Field style={box(408, 1172, 275, 145)} className={`${dark} text-[8px] px-1`}>{cut(biggestL, 85)}</Field>
        <Field style={box(705, 1192, 268, 125)} className={`${dark} text-[8px] px-1`}>{cut(callback, 80)}</Field>
        <Field style={box(618, 1468, 365, 185)} className={`${dark} text-[8.5px] px-1`}>{cut(comment, 140)}</Field>
        <Field style={box(690, 1800, 160, 40)} className="text-certificate text-[8px]"><span dir="ltr">{date}</span></Field>
        <div style={box(878, 1722, 125, 125 * W / W)} className="flex items-center justify-center bg-certificate rounded-sm p-[3px]">
          <QRCodeSVG value="https://betweenatna.vercel.app" size={34} className="w-full h-full" />
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={share} disabled={busy} className="flex-1 h-11 rounded-xl bg-gradient-accent text-primary-foreground text-[13px] font-bold flex items-center justify-center gap-2 disabled:opacity-60">
          <Share2 size={15} /> شارك فالستوري
        </button>
        <button onClick={download} disabled={busy} aria-label="Download" className="h-11 w-12 rounded-xl border border-border/40 text-foreground flex items-center justify-center">
          <Download size={15} />
        </button>
      </div>
    </div>
  );
};

export default CourtCertificate;
