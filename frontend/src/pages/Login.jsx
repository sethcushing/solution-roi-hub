import { useState } from "react";
import { motion } from "framer-motion";
import { Lock, ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { api, errMsg } from "@/lib/api";
import { useApp } from "@/lib/app-context";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function Login() {
  const { setAuthed } = useApp();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await api.post("/auth/login", { password: pw });
      setAuthed(true);
    } catch (ex) {
      setErr(errMsg(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden grid lg:grid-cols-[1.2fr_1fr]">
      <div className="hidden lg:flex flex-col justify-between p-14 relative">
        <div className="absolute -left-40 top-1/3 h-[520px] w-[520px] rounded-full bg-[#FF5A00]/20 blur-[140px]" />
        <div className="relative">
          <div className="font-display text-2xl font-extrabold tracking-[0.28em]">VERTIV</div>
          <div className="text-sm text-muted-foreground mt-1">Solution Value Hub</div>
        </div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="relative max-w-xl">
          <div className="eyebrow text-[#FF5A00] mb-5">Enterprise portfolio & ROI intelligence</div>
          <h1 className="text-5xl xl:text-6xl font-bold leading-[1.02]">What we build.<br />Why it matters.<br /><span className="text-[#FF5A00]">What it delivers.</span></h1>
          <p className="mt-6 text-muted-foreground max-w-md leading-relaxed">One source of truth for every application, AI solution, automation and process improvement across Vertiv — with ownership, KPIs and defensible value.</p>
        </motion.div>
        <div className="relative flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4" /> Internal use only · Shared-access MVP</div>
      </div>
      <div className="flex items-center justify-center p-6">
        <motion.form onSubmit={submit} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}
          className="glass w-full max-w-md p-10" data-testid="login-form">
          <div className="lg:hidden mb-8"><div className="font-display text-xl font-extrabold tracking-[0.28em]">VERTIV</div><div className="text-sm text-muted-foreground">Solution Value Hub</div></div>
          <div className="h-11 w-11 rounded-xl bg-[#FF5A00]/12 border border-[#FF5A00]/30 grid place-items-center mb-6"><Lock className="h-5 w-5 text-[#FF5A00]" /></div>
          <h2 className="text-2xl font-semibold">Welcome back</h2>
          <p className="text-sm text-muted-foreground mt-1 mb-8">Enter the shared access password to continue.</p>
          <label className="eyebrow" htmlFor="pw">Access password</label>
          <Input id="pw" type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} className="mt-2 h-12 bg-background/60" placeholder="••••••••" data-testid="login-password-input" />
          {err && <p className="text-sm text-red-500 mt-3" data-testid="login-error">{err}</p>}
          <Button type="submit" disabled={busy || !pw} className="w-full h-12 mt-6 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white font-semibold" data-testid="login-submit-button">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Enter Solution Value Hub <ArrowRight className="h-4 w-4 ml-2" /></>}
          </Button>
        </motion.form>
      </div>
    </div>
  );
}
