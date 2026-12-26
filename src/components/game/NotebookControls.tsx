import { useEffect, useState } from "react";
import { BookOpen, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { roomMemoryCredential } from "@/lib/pairNotebook";
import { useLanguage } from "@/i18n/LanguageContext";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { toast } from "sonner";

export default function NotebookControls({ roomId, playerNumber }: { roomId: string; playerNumber: 1 | 2 }) {
  const { lang } = useLanguage();
  const [status, setStatus] = useState<{ enabled: boolean; available: boolean; matchesCount: number } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let stopped = false;
    const credential = roomMemoryCredential(roomId, playerNumber);
    if (!credential) return;
    const refresh = async () => {
      const { data, error } = await supabase.functions.invoke("memory-room", { body: { action: "status", roomId, credential } });
      if (!stopped && !error && typeof data?.enabled === "boolean") setStatus(data);
    };
    void refresh();
    const timer = setInterval(refresh, 3000);
    return () => { stopped = true; clearInterval(timer); };
  }, [roomId, playerNumber]);
  const change = async (enabled: boolean, forget = false) => {
    const credential = roomMemoryCredential(roomId, playerNumber);
    if (!credential) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("memory-room", { body: { action: "settings", credential, enabled, forget } });
      if (error || !data?.ok) throw new Error();
      setStatus(s => s ? { ...s, enabled: data.enabled, available: false, matchesCount: forget ? 0 : s.matchesCount } : s);
    } catch { toast.error(lang === "ar" ? "ما تبدلش الكناش، عاود حاول" : "Notebook unchanged. Try again."); }
    finally { setBusy(false); }
  };
  if (!status) return null;
  return <div className="w-full flex flex-wrap items-center gap-3 py-3 border-t border-border text-sm" dir={lang === "ar" ? "rtl" : "ltr"}>
    <BookOpen size={16} className="text-primary" />
    <div className="flex-1 min-w-0">
      <label htmlFor={`notebook-${playerNumber}`} className="font-medium">{lang === "ar" ? "كناش الفهاماطور" : "Fhamateur’s notebook"}</label>
      <p className="text-xs text-muted-foreground">{status.available ? (lang === "ar" ? `مفعّل · ${status.matchesCount} ماتشات سابقة` : `Active · ${status.matchesCount} previous matches`) : (lang === "ar" ? "ما مفعّلش عند اللعابة بجوج" : "Not active for both players")}</p>
    </div>
    <Switch id={`notebook-${playerNumber}`} checked={status.enabled} disabled={busy} onCheckedChange={v => void change(v)} />
    <AlertDialog>
      <AlertDialogTrigger asChild><Button variant="ghost" size="icon" disabled={busy} aria-label={lang === "ar" ? "مسح الكناش" : "Clear notebook"} title={lang === "ar" ? "مسح الكناش" : "Clear notebook"}><Trash2 size={16} /></Button></AlertDialogTrigger>
      <AlertDialogContent dir={lang === "ar" ? "rtl" : "ltr"}><AlertDialogHeader>
        <AlertDialogTitle>{lang === "ar" ? "نمسحو الكناش؟" : "Clear your notebook?"}</AlertDialogTitle>
        <AlertDialogDescription>{lang === "ar" ? "غادي تتمسح ذكريات الماتشات ديالك ويتوقف الكناش. الماتش الحالي غادي يبقى." : "Your previous pair memories will be removed and memory disabled. Your current match stays."}</AlertDialogDescription>
      </AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>{lang === "ar" ? "لا" : "Cancel"}</AlertDialogCancel><AlertDialogAction onClick={() => void change(false, true)}>{lang === "ar" ? "مسح" : "Clear"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
    </AlertDialog>
  </div>;
}