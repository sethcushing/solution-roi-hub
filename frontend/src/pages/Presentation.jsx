import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { usePortfolio } from "@/lib/api";
import { money, DEPLOY_ORDER as DEPLOY } from "@/lib/format";
import { ValueBadge } from "@/components/common";

const Big = ({ label, value, kind, accent }) => (
  <div>
    <div className="flex items-center gap-2 mb-3"><div className="text-sm uppercase tracking-[0.2em] text-white/50">{label}</div>{kind && <ValueBadge kind={kind} />}</div>
    <div className={`num text-5xl xl:text-7xl leading-tight font-semibold ${accent ? "text-[#FF5A00]" : "text-white"}`}>{value}</div>
  </div>
);
const Row = ({ a, b, sub }) => (
  <div className="flex items-center justify-between gap-6 py-2 border-b border-white/10 text-lg xl:text-xl"><div className="min-w-0"><div className="truncate">{a}</div>{sub && <div className="text-sm text-white/50 line-clamp-1">{sub}</div>}</div><div className="num text-white/80 text-right shrink-0 text-base xl:text-lg">{b}</div></div>
);

export default function Presentation() {
  const p = usePortfolio();
  const nav = useNavigate();
  const [i, setI] = useState(0);
  const exit = useCallback(() => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); nav("/"); }, [nav]);
  useEffect(() => {
    document.documentElement.requestFullscreen?.().catch(() => {});
    const h = (e) => { if (e.key === "Escape") exit(); if (e.key === "ArrowRight" || e.key === " ") setI((x) => Math.min(x + 1, 6)); if (e.key === "ArrowLeft") setI((x) => Math.max(x - 1, 0)); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [exit]);
  if (p.loading) return <div className="fixed inset-0 bg-[#101114]" />;
  const { counts: c, financial: f, insights } = p.summary;
  const sname = Object.fromEntries(p.solutions.map((s) => [s.id, s.name]));
  const phase = Object.fromEntries((p.config.lifecycle_statuses || []).map((x) => [x.name, x.phase]));
  const port = p.solutions.filter((s) => ["Active", "Approved"].includes(s.workflow_state));
  const live = port.filter((s) => ["production", "pilot"].includes(phase[s.lifecycle_status]));
  const areas = (p.config.portfolio_areas || []).map((a) => ({ a, items: port.filter((s) => s.portfolio_area === a) })).filter((x) => x.items.length);
  const ORDER = { "In Progress": 0, "At Risk": 0, Delayed: 0, Planned: 1, "In Planning": 2 };
  const milestones = port.flatMap((s) => (s.milestones || []).filter((m) => m.status !== "Completed").map((m) => ({ ...m, sol: s.name }))).sort((a, b) => (ORDER[a.status] ?? 3) - (ORDER[b.status] ?? 3)).slice(0, 5);
  const depCounts = DEPLOY.map((st) => ({ st, n: p.deployments.filter((d) => d.status === st).length }));
  const hp = p.deployments.filter((d) => ["Live", "Active Rollout", "Pilot"].includes(d.status)).slice(0, 4);
  const opps = insights.scale_opportunities;
  const DOT = { production: "bg-emerald-500", pilot: "bg-violet-400", development: "bg-sky-400", validation: "bg-white/40", concept: "bg-white/40", transferred: "bg-indigo-400" };
  const slides = [
    { t: "Vertiv Application Portfolio", body: <div className="grid grid-cols-2 xl:grid-cols-4 gap-12 items-end pb-4"><Big label="Applications" value={c.total - (c.frameworks || 0)} accent /><Big label="Design framework" value={c.frameworks || 0} /><Big label="Live, scaling or piloting" value={live.length} /><Big label="Plants & sites" value={c.sites} /></div> },
    { t: "Portfolio by area", body: <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-8">{areas.map(({ a, items }) => (
      <div key={a} className="min-w-0"><div className="text-[#FF5A00] text-xs uppercase tracking-[0.2em] mb-3 min-h-[2rem]">{a} · {items.length}</div>
        {items.map((s) => <div key={s.id} className="flex items-start gap-2 py-0.5 text-sm xl:text-base leading-tight"><span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${DOT[phase[s.lifecycle_status]] || "bg-white/40"}`} /><span className="min-w-0 truncate" title={s.name}>{s.name}</span></div>)}</div>))}</div> },
    { t: "Live & scaling", body: <div>{live.length ? live.slice(0, 5).map((s) => <Row key={s.id} a={s.name} sub={s.latest_progress ? `${s.latest_progress.slice(0, 140)}${s.latest_progress.length > 140 ? "…" : ""}` : s.short_description} b={s.lifecycle_status} />) : <div className="text-2xl text-white/50">No solutions marked live or piloting yet.</div>}</div> },
    { t: "Where we're deployed", body: <div><div className="grid grid-cols-4 xl:grid-cols-7 gap-6 mb-6">{depCounts.map(({ st, n }) => <div key={st}><div className="num text-4xl xl:text-5xl font-semibold">{n}</div><div className="text-xs uppercase tracking-[0.15em] text-white/50 mt-1">{st}</div></div>)}</div>
      {hp.map((d) => <Row key={d.id} a={d.site} sub={sname[d.solution_id]} b={d.status} />)}</div> },
    { t: "Upcoming milestones", body: <div>{milestones.length ? milestones.map((m, j) => <Row key={j} a={m.name} sub={m.sol} b={`${m.status} · ${m.due || "TBD"}`} />) : <div className="text-2xl text-white/50">No open milestones recorded.</div>}</div> },
    { t: "Portfolio value", body: <div className="grid xl:grid-cols-3 gap-12"><Big label="Estimated annual" value={money(f.estimated)} kind="Estimated" /><Big label="Validated annual" value={money(f.validated)} kind="Validated" /><Big label="Realized" value={money(f.realized)} kind="Realized" accent />
      <div className="xl:col-span-3 text-lg text-white/50">{c.with_financials} of {c.total} solutions have financial assumptions so far. Values are only shown once captured — nothing is assumed. Illustrative scenarios are excluded.</div></div> },
    { t: "Opportunities to scale", body: <div>{opps.length ? opps.slice(0, 5).map((o) => <Row key={o.id} a={o.solution_name} sub={o.description} b={o.priority} />) : <div className="text-2xl text-white/50">No high-priority opportunities flagged.</div>}</div> },
  ];
  const last = slides.length - 1;
  return (
    <div className="fixed inset-0 z-50 bg-[#101114] text-white overflow-hidden" data-testid="presentation-mode">
      <div className="absolute -right-40 -top-40 h-[600px] w-[600px] rounded-full bg-[#FF5A00]/15 blur-[160px]" />
      <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-12 py-8">
        <div><div className="font-display font-extrabold tracking-[0.3em]">VERTIV</div><div className="text-xs text-white/50">Solution Value Hub · Executive review</div></div>
        <button onClick={exit} className="h-10 w-10 rounded-full border border-white/15 grid place-items-center hover:border-[#FF5A00]" data-testid="presentation-exit-button"><X className="h-4 w-4" /></button>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.45 }} className="absolute inset-0 flex flex-col justify-start px-12 xl:px-24 pt-32 pb-24 overflow-hidden">
          <div className="text-[#FF5A00] text-sm uppercase tracking-[0.25em] mb-3 shrink-0">{String(i + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</div>
          <h1 className="text-3xl xl:text-5xl font-bold mb-8 shrink-0" data-testid="presentation-slide-title">{slides[i].t}</h1>
          <div className="max-w-7xl min-h-0 overflow-y-auto scrollbar-thin pr-2">{slides[i].body}</div>
        </motion.div>
      </AnimatePresence>
      <div className="absolute bottom-8 inset-x-0 z-20 flex items-center justify-center gap-4">
        <button onClick={() => setI(Math.max(0, i - 1))} className="h-10 w-10 rounded-full border border-white/15 grid place-items-center" data-testid="presentation-prev"><ChevronLeft className="h-4 w-4" /></button>
        {slides.map((_, j) => <button key={j} onClick={() => setI(j)} className={`h-1.5 rounded-full transition-all ${j === i ? "w-10 bg-[#FF5A00]" : "w-4 bg-white/25"}`} data-testid={`presentation-dot-${j}`} />)}
        <button onClick={() => setI(Math.min(last, i + 1))} className="h-10 w-10 rounded-full border border-white/15 grid place-items-center" data-testid="presentation-next"><ChevronRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
