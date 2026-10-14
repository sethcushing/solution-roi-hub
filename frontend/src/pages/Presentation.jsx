import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { usePortfolio } from "@/lib/api";
import { money } from "@/lib/format";
import { ValueBadge } from "@/components/common";

const Big = ({ label, value, kind, accent }) => (
  <div>
    <div className="flex items-center gap-2 mb-3"><div className="text-sm uppercase tracking-[0.2em] text-white/50">{label}</div>{kind && <ValueBadge kind={kind} />}</div>
    <div className={`num text-6xl xl:text-8xl font-semibold ${accent ? "text-[#FF5A00]" : "text-white"}`}>{value}</div>
  </div>
);
const Row = ({ a, b, sub }) => (
  <div className="flex items-center justify-between gap-6 py-4 border-b border-white/10 text-2xl"><div><div>{a}</div>{sub && <div className="text-base text-white/50">{sub}</div>}</div><div className="num text-white/80 text-right">{b}</div></div>
);

export default function Presentation() {
  const p = usePortfolio();
  const nav = useNavigate();
  const [i, setI] = useState(0);
  const exit = useCallback(() => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); nav("/"); }, [nav]);
  useEffect(() => {
    document.documentElement.requestFullscreen?.().catch(() => {});
    const h = (e) => { if (e.key === "Escape") exit(); if (e.key === "ArrowRight" || e.key === " ") setI((x) => Math.min(x + 1, 4)); if (e.key === "ArrowLeft") setI((x) => Math.max(x - 1, 0)); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [exit]);
  if (p.loading) return <div className="fixed inset-0 bg-[#101114]" />;
  const { counts: c, financial: f, rows, insights } = p.summary;
  const sname = Object.fromEntries(p.solutions.map((s) => [s.id, s.name]));
  const top = [...rows].sort((a, b) => b.realized - a.realized || b.validated - a.validated || b.estimated - a.estimated).slice(0, 6);
  const hp = p.deployments.filter((d) => ["Active Rollout", "Pilot"].includes(d.status)).slice(0, 6);
  const opps = insights.scale_opportunities;
  const slides = [
    { t: "Portfolio size", body: <div className="grid grid-cols-2 xl:grid-cols-4 gap-12"><Big label="Solutions" value={c.total} accent /><Big label="Active initiatives" value={c.in_development + c.in_production} /><Big label="In production" value={c.in_production} /><Big label="Sites impacted" value={c.sites} /></div> },
    { t: "Portfolio value", body: <div className="grid xl:grid-cols-3 gap-12"><Big label="Estimated annual" value={money(f.estimated)} kind="Estimated" /><Big label="Validated annual" value={money(f.validated)} kind="Validated" /><Big label="Realized" value={money(f.realized)} kind="Realized" accent />
      <div className="xl:col-span-3 text-lg text-white/50">{c.with_financials} of {c.total} solutions have financial assumptions. Remaining values are Pending Validation. Illustrative scenarios are excluded.</div></div> },
    { t: "Top-performing solutions", body: <div>{top.map((r) => <Row key={r.id} a={r.name} sub={r.lifecycle_status} b={r.realized ? `${money(r.realized)} realized` : r.validated ? `${money(r.validated)} validated` : r.estimated ? `${money(r.estimated)} est.` : "Pending validation"} />)}</div> },
    { t: "High-priority deployments", body: <div>{hp.length ? hp.map((d) => <Row key={d.id} a={d.site} sub={sname[d.solution_id]} b={d.status} />) : <div className="text-2xl text-white/50">No active rollouts or pilots recorded.</div>}</div> },
    { t: "Opportunities to scale", body: <div>{opps.length ? opps.map((o) => <Row key={o.id} a={o.solution_name} sub={o.description} b={o.priority} />) : <div className="text-2xl text-white/50">No high-priority opportunities flagged.</div>}</div> },
  ];
  return (
    <div className="fixed inset-0 z-50 bg-[#101114] text-white overflow-hidden" data-testid="presentation-mode">
      <div className="absolute -right-40 -top-40 h-[600px] w-[600px] rounded-full bg-[#FF5A00]/15 blur-[160px]" />
      <div className="absolute top-0 inset-x-0 flex items-center justify-between px-12 py-8">
        <div><div className="font-display font-extrabold tracking-[0.3em]">VERTIV</div><div className="text-xs text-white/50">Solution Value Hub · Executive review</div></div>
        <button onClick={exit} className="h-10 w-10 rounded-full border border-white/15 grid place-items-center hover:border-[#FF5A00]" data-testid="presentation-exit-button"><X className="h-4 w-4" /></button>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.45 }} className="absolute inset-0 flex flex-col justify-center px-12 xl:px-24">
          <div className="text-[#FF5A00] text-sm uppercase tracking-[0.25em] mb-4">{String(i + 1).padStart(2, "0")} / 05</div>
          <h1 className="text-5xl xl:text-7xl font-bold mb-14" data-testid="presentation-slide-title">{slides[i].t}</h1>
          <div className="max-w-6xl">{slides[i].body}</div>
        </motion.div>
      </AnimatePresence>
      <div className="absolute bottom-8 inset-x-0 flex items-center justify-center gap-4">
        <button onClick={() => setI(Math.max(0, i - 1))} className="h-10 w-10 rounded-full border border-white/15 grid place-items-center" data-testid="presentation-prev"><ChevronLeft className="h-4 w-4" /></button>
        {slides.map((_, j) => <button key={j} onClick={() => setI(j)} className={`h-1.5 rounded-full transition-all ${j === i ? "w-10 bg-[#FF5A00]" : "w-4 bg-white/25"}`} data-testid={`presentation-dot-${j}`} />)}
        <button onClick={() => setI(Math.min(4, i + 1))} className="h-10 w-10 rounded-full border border-white/15 grid place-items-center" data-testid="presentation-next"><ChevronRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
