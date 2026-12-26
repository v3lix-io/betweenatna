import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LockKeyhole, LogOut, LoaderCircle, Eye, RefreshCw, Power, Radio, Trash2, Activity, Route, Zap, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import MaintenanceShell from "@/components/game/MaintenanceShell";
import { maintenanceRequest, maintenanceQueryKey, type AIProviderMode, type MaintenanceStatus } from "@/lib/maintenance";
import { useLanguage } from "@/i18n/LanguageContext";

export default function Control() {
  const { lang } = useLanguage();
  const en = lang === "en";
  const [pin, setPin] = useState("");
  const [credential, setCredential] = useState("");
  const [status, setStatus] = useState<MaintenanceStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const client = useQueryClient();
  const { data: currentStatus, isError, isFetching, refetch } = useQuery({ queryKey: maintenanceQueryKey, queryFn: () => maintenanceRequest({ action: "status" }), refetchInterval: 3000, retry: 1 });
  useEffect(() => { if (credential && currentStatus) setStatus(currentStatus); }, [credential, currentStatus]);
  const request = async (enabled?: boolean) => {
    setBusy(true); setError("");
    try {
      await client.cancelQueries({ queryKey: maintenanceQueryKey });
      const result = await maintenanceRequest(enabled === undefined ? { action: "unlock", pin } : { action: "set", pin: credential, enabled });
      setStatus(result); client.setQueryData(maintenanceQueryKey, result);
      if (enabled === undefined) { setCredential(pin); setPin(""); }
    } catch (e) { setError(e instanceof Error ? e.message : (en ? "Try again" : "عاود جرب")); }
    finally { setBusy(false); }
  };
  const [toolNote, setToolNote] = useState("");
  const tool = async (action: "cleanup" | "ping") => {
    setBusy(true); setError(""); setToolNote("");
    try {
      const r = await maintenanceRequest({ action, pin: credential });
      setStatus(r);
      setToolNote(action === "cleanup" ? (en ? `Cleaned ${r.cleaned ?? 0} old rooms.` : `تمسحو ${r.cleaned ?? 0} ديال الماتشات القدام.`)
        : (r.ping ?? []).map(p => `${p.provider === "gemini" ? "Gemini" : "Lovable"}: ${p.ok ? "OK" : p.status || "timeout"} · ${p.ms}ms`).join("  |  "));
    } catch (e) { setError(e instanceof Error ? e.message : (en ? "Try again" : "عاود جرب")); }
    finally { setBusy(false); }
  };
  const changeAIMode = async (mode: AIProviderMode) => {
    setBusy(true); setError(""); setToolNote("");
    try {
      const result = await maintenanceRequest({ action: "ai_mode", pin: credential, mode });
      setStatus(result); client.setQueryData(maintenanceQueryKey, result);
    } catch (e) { setError(e instanceof Error ? e.message : (en ? "Try again" : "عاود جرب")); }
    finally { setBusy(false); }
  };
  const logout = () => { setCredential(""); setPin(""); setStatus(null); setError(""); setToolNote(""); };
  const cause = status?.manual && status?.automatic ? (en ? "Manual + AI credits" : "يدوي + رصيد الفهاماطور") : status?.automatic ? (en ? "AI credits exhausted · 402" : "رصيد الفهاماطور سالا · 402") : status?.manual ? (en ? "Manual override" : "توقف يدوي") : (en ? "No active outage" : "ما كاين حتى توقف");
  return <MaintenanceShell controls={credential ? <Button variant="outline" size="sm" onClick={logout} disabled={busy}><LogOut />{en ? "Lock" : "خرج"}</Button> : undefined}>
    {!status ? <main className="flex-1 flex items-center justify-center px-6 py-12">
      <section className="w-full max-w-sm space-y-8">
        <div className="w-14 h-14 rounded-lg border border-primary/30 bg-primary/10 text-primary flex items-center justify-center"><LockKeyhole size={25} /></div>
        <div className="space-y-3"><p dir="ltr" className="text-primary text-xs font-semibold">COMMAND DECK / PRIVATE ACCESS</p><h1 className="text-3xl font-bold">{en ? "Behind the counter." : "مور الكونطوار."}</h1><p className="text-muted-foreground text-sm">{en ? "Fhamateur's private control room." : "هاد البلاصة غير لمول القهوة."}</p></div>
        <form className="space-y-4" onSubmit={e => { e.preventDefault(); void request(); }}>
          <label htmlFor="control-pin" className="block text-sm font-medium">{en ? "Access code" : "الكود السري"}</label>
          <Input id="control-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={8} dir="ltr" value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ""))} className="h-14 text-center text-xl bg-card" />
          <Button className="w-full h-12 bg-gradient-accent rounded-full" disabled={busy || pin.length !== 8}>{busy ? <LoaderCircle className="animate-spin" /> : <LockKeyhole />}{en ? "Unlock the deck" : "دخل للكونطوار"}</Button>
        </form>
        {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
      </section>
    </main> : <main className="relative w-full max-w-2xl mx-auto flex-1 px-5 sm:px-8 py-6 sm:py-8 space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3"><h1 className="text-2xl font-bold">{en ? "Game controls" : "التحكم فاللعبة"}</h1><p className="inline-flex items-center gap-2 text-xs text-muted-foreground" role="status"><Radio size={14} className={isError ? "text-destructive" : "text-primary"} />{isError ? (en ? "Connection interrupted" : "الاتصال تقطع") : (en ? "Live" : "مباشر")}</p></div>
      <section className="border-y border-border/70 py-5 flex items-center justify-between gap-4">
        <div className="min-w-0 space-y-1"><h2 className="text-lg font-semibold">{status.active ? (en ? "Maintenance is on" : "الصيانة شاعلة") : (en ? "The game is open" : "اللعبة خدامة")}</h2><p className="text-xs text-muted-foreground">{cause}</p></div>
        <Button role="switch" aria-checked={status.active} aria-label={en ? "Maintenance mode" : "وضع الصيانة"} disabled={busy || isError} onClick={() => void request(!status.active)} variant="ghost" className={`tactical-switch shrink-0 ${status.active ? "is-active" : ""}`}><span className="tactical-switch-thumb">{busy ? <LoaderCircle className="animate-spin" /> : <Power />}</span></Button>
      </section>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <section className="space-y-4">
          <h2 className="text-sm font-semibold">{en ? "AI provider" : "مزود الـ AI"}</h2>
          <div role="group" aria-label={en ? "AI provider mode" : "اختيار مزود الـ AI"} className="grid grid-cols-3 gap-2">
            {([
              { mode: "auto" as const, label: en ? "Auto" : "تلقائي", icon: Route },
              { mode: "gemini" as const, label: "Gemini", icon: Zap },
              { mode: "lovable" as const, label: "Lovable", icon: Bot },
            ]).map(({ mode, label, icon: Icon }) => <Button key={mode} type="button" aria-pressed={(status.aiMode ?? "auto") === mode} variant={(status.aiMode ?? "auto") === mode ? "default" : "outline"} className={`h-11 px-2 ${(status.aiMode ?? "auto") === mode ? "bg-gradient-accent" : ""}`} disabled={busy || isError} onClick={() => void changeAIMode(mode)}><Icon className="hidden sm:block" />{label}</Button>)}
          </div>
      </section>
      <section className="space-y-3 border-t border-border pt-5">
        <div className="grid sm:grid-cols-2 gap-2"><Button variant="outline" className="h-11" disabled={busy || isError} onClick={() => void tool("ping")}><Activity />{en ? "Test AI" : "جرب الـ AI"}</Button><Button variant="outline" className="h-11" disabled={busy || isError} onClick={() => { if (confirm(en ? "Delete rooms older than 24h? Notebook and player profiles are kept." : "نمسحو الماتشات اللي فاتو 24 ساعة؟ الكناش وبروفايلات اللاعبين كيبقاو.")) void tool("cleanup"); }}><Trash2 />{en ? "Clear old matches · 24h+" : "مسح الماتشات القدام · +24 ساعة"}</Button></div>
        {toolNote && <p role="status" className="text-sm text-primary break-words" dir={toolNote.includes("Gemini") ? "ltr" : undefined}>{toolNote}</p>}
      </section>
      <footer className="border-t border-border pt-4 flex flex-wrap gap-2 justify-between"><Button variant="ghost" className="h-11" disabled={busy || isFetching} onClick={() => void refetch()}><RefreshCw className={isFetching ? "animate-spin" : ""} />{en ? "Refresh" : "جدد الحالة"}</Button><Button asChild variant="ghost" className="h-11"><a href="/maintenance" target="_blank" rel="noreferrer"><Eye />{en ? "Preview maintenance" : "شوف صفحة الصيانة"}</a></Button></footer>
    </main>}
  </MaintenanceShell>;
}
