import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Plus, Trash2, Search, AlertTriangle, Gauge, LineChart as LineIcon } from "lucide-react";
import { toast } from "sonner";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { useData, crud, refreshAll, errMsg } from "@/lib/api";
import { date, today } from "@/lib/format";
import { Glass, PageHeader, SectionTitle, EmptyState, PageSkeleton, Chip, ProvenanceBadge } from "@/components/common";
import { FieldGrid } from "@/components/EditableField";
import CrudDialog from "@/components/CrudDialog";
import { KPI_FIELDS, MEAS_FIELDS } from "@/components/KpiLinks";
import { PALETTE, tooltipStyle } from "@/components/charts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

function KpiDetail({ kpi, links, sols, meas, cats }) {
  const [addMeas, setAddMeas] = useState(false);
  const [linkSol, setLinkSol] = useState("");
  const sname = Object.fromEntries(sols.map((s) => [s.id, s.name]));
  const myLinks = links.filter((l) => l.kpi_id === kpi.id);
  const measured = myLinks.filter((l) => l.current !== null && l.current !== undefined && l.current !== "");
  const attributed = measured.reduce((a, l) => a + (Number(l.attribution_pct) || 0), 0);
  const myMeas = meas.filter((m) => m.kpi_id === kpi.id).sort((a, b) => (a.date > b.date ? 1 : -1));
  const series = [...new Set(myMeas.map((m) => m.solution_id || "_"))];
  const chart = Object.values(myMeas.reduce((acc, m) => { (acc[m.date] ||= { date: m.date })[m.solution_id || "_"] = m.value; return acc; }, {}));
  const save = async (k, v) => { await crud.update("kpis", kpi.id, { [k]: v }); toast.success("KPI updated"); refreshAll(); };
  const link = async () => {
    try { await crud.create("solution_kpis", { solution_id: linkSol, kpi_id: kpi.id, attribution_pct: Math.max(0, 100 - attributed), provenance: "Working Assumption" }); setLinkSol(""); toast.success("Linked"); refreshAll(); } catch (e) { toast.error(errMsg(e)); }
  };
  const setAttr = async (l, v) => { await crud.update("solution_kpis", l.id, { attribution_pct: Number(v) }); refreshAll(); };
  return (
    <div className="space-y-6">
      <Glass className="p-6">
        <div className="flex flex-wrap justify-between gap-3 mb-5"><div><Chip>{kpi.category}</Chip><h2 className="text-2xl font-semibold mt-2" data-testid="kpi-detail-name">{kpi.name}</h2></div>
          <Button variant="outline" size="sm" onClick={async () => { await crud.remove("kpis", kpi.id); toast.success("KPI deleted"); refreshAll(); }} data-testid="kpi-delete-button"><Trash2 className="h-4 w-4 mr-1" />Delete KPI</Button></div>
        <FieldGrid data={kpi} onSave={save} cols={3} fields={KPI_FIELDS(cats).map((f) => (f.key === "definition" ? { ...f, wide: true } : f))} prefix="kpi-def" />
      </Glass>
      <Glass className="p-6" data-testid="kpi-linked-solutions">
        <SectionTitle title="Linked solutions & attribution" hint="Attribution shares prevent double counting when one improvement is credited to multiple solutions" right={
          <div className="flex gap-2"><Select value={linkSol} onValueChange={setLinkSol}><SelectTrigger className="h-9 w-56 text-xs" data-testid="kpi-link-solution-select"><SelectValue placeholder="Link to solution…" /></SelectTrigger>
            <SelectContent>{sols.filter((s) => !myLinks.some((l) => l.solution_id === s.id)).map((s) => <SelectItem key={s.id} value={s.id}>{s.code} · {s.name}</SelectItem>)}</SelectContent></Select>
            <Button size="sm" disabled={!linkSol} onClick={link} className="bg-[#FF5A00] hover:bg-[#E04F00] text-white" data-testid="kpi-link-solution-button">Link</Button></div>} />
        {attributed > 100 && <div className="flex items-center gap-2 text-sm text-amber-500 border border-amber-500/30 bg-amber-500/10 rounded-lg px-3 py-2 mb-4" data-testid="double-count-warning"><AlertTriangle className="h-4 w-4" />Total attribution across solutions with measured values is {attributed}% — the same improvement is being double counted. Adjust shares to total 100%.</div>}
        {!myLinks.length ? <div className="text-sm text-muted-foreground italic">Not linked to any solution.</div> : (
          <table className="w-full text-sm"><thead><tr className="text-left border-b border-border">{["Solution", "Baseline", "Target", "Current", "Attribution %", "Provenance"].map((h) => <th key={h} className="eyebrow py-2 pr-3">{h}</th>)}</tr></thead>
            <tbody>{myLinks.map((l) => (
              <tr key={l.id} className="border-b border-border/50"><td className="py-2 pr-3"><Link to={`/solutions/${l.solution_id}`} className="hover:text-[#FF5A00]">{sname[l.solution_id]}</Link></td>
                <td className="num pr-3">{l.baseline ?? "—"}</td><td className="num pr-3">{l.target ?? "—"}</td><td className="num pr-3">{l.current ?? "—"}</td>
                <td className="pr-3"><Input type="number" defaultValue={l.attribution_pct ?? 100} onBlur={(e) => setAttr(l, e.target.value)} className="h-8 w-20 num" data-testid={`attribution-${l.id}`} /></td>
                <td><ProvenanceBadge value={l.provenance} /></td></tr>))}</tbody></table>
        )}
      </Glass>
      <Glass className="p-6" data-testid="kpi-measurements">
        <SectionTitle title="Measurement history & trend" right={<Button size="sm" onClick={() => setAddMeas(true)} className="bg-[#FF5A00] hover:bg-[#E04F00] text-white" data-testid="kpi-add-measurement-button"><Plus className="h-4 w-4 mr-1" />Add measurement</Button>} />
        {!myMeas.length ? <EmptyState icon={LineIcon} title="No measurements yet" description="Record dated measurements to build the trend line." /> : (
          <div className="grid xl:grid-cols-[1.4fr_1fr] gap-6">
            <div className="h-64"><ResponsiveContainer><LineChart data={chart}><CartesianGrid stroke="var(--chart-grid)" vertical={false} /><XAxis dataKey="date" tickLine={false} axisLine={false} /><YAxis tickLine={false} axisLine={false} width={40} /><Tooltip contentStyle={tooltipStyle} /><Legend />
              {series.map((sid, i) => <Line key={sid} dataKey={sid} name={sname[sid] || "Unattributed"} stroke={PALETTE[i % PALETTE.length]} strokeWidth={2} connectNulls dot={{ r: 3 }} />)}</LineChart></ResponsiveContainer></div>
            <div className="max-h-64 overflow-y-auto scrollbar-thin"><table className="w-full text-sm"><tbody>{[...myMeas].reverse().map((m) => (
              <tr key={m.id} className="border-b border-border/50"><td className="py-1.5 pr-2 text-muted-foreground">{date(m.date)}</td><td className="num pr-2">{m.value}</td><td className="text-xs truncate max-w-[120px] pr-2">{sname[m.solution_id] || "—"}</td>
                <td><Button size="icon" variant="ghost" className="h-7 w-7" onClick={async () => { await crud.remove("kpi_measurements", m.id); refreshAll(); }} data-testid={`measurement-delete-${m.id}`}><Trash2 className="h-3.5 w-3.5" /></Button></td></tr>))}</tbody></table></div>
          </div>
        )}
      </Glass>
      <CrudDialog open={addMeas} onOpenChange={setAddMeas} title={`Add measurement — ${kpi.name}`} initial={{ date: today() }} testid="kpi-measurement-dialog"
        fields={[...MEAS_FIELDS, { key: "solution_id", label: "Solution (optional)", type: "select", options: myLinks.map((l) => ({ value: l.solution_id, label: sname[l.solution_id] })) }]}
        onSubmit={async (f) => { await crud.create("kpi_measurements", { ...f, kpi_id: kpi.id }); toast.success("Measurement added"); refreshAll(); }} />
    </div>
  );
}

export default function Kpis() {
  const [params, setParams] = useSearchParams();
  const { data: kpis } = useData("/c/kpis");
  const { data: links = [] } = useData("/c/solution_kpis");
  const { data: sols = [] } = useData("/solutions");
  const { data: meas = [] } = useData("/c/kpi_measurements");
  const { data: cfg = {} } = useData("/config");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [adding, setAdding] = useState(false);
  const counts = useMemo(() => links.reduce((a, l) => ({ ...a, [l.kpi_id]: (a[l.kpi_id] || 0) + 1 }), {}), [links]);
  if (!kpis) return <PageSkeleton />;
  const list = kpis.filter((k) => (cat === "all" || k.category === cat) && k.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0) || a.name.localeCompare(b.name));
  const sel = kpis.find((k) => k.id === params.get("k")) || list[0];
  return (
    <div>
      <PageHeader eyebrow="KPI performance center" title="A reusable KPI library" description={`${kpis.length} KPI definitions · ${links.length} solution links · ${meas.length} measurements`}
        actions={<Button onClick={() => setAdding(true)} className="bg-[#FF5A00] hover:bg-[#E04F00] text-white" data-testid="add-kpi-button"><Plus className="h-4 w-4 mr-2" />New KPI</Button>} />
      <div className="grid lg:grid-cols-[340px_1fr] gap-6">
        <Glass className="p-3 h-fit lg:sticky lg:top-24" data-testid="kpi-library">
          <div className="relative mb-2"><Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search KPIs…" className="pl-9 h-9" data-testid="kpi-search-input" /></div>
          <Select value={cat} onValueChange={setCat}><SelectTrigger className="h-9 mb-2" data-testid="kpi-category-filter"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{(cfg.kpi_categories || []).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
          <div className="max-h-[60vh] overflow-y-auto scrollbar-thin space-y-0.5">
            {list.map((k) => (
              <button key={k.id} onClick={() => setParams({ k: k.id })} data-testid={`kpi-item-${k.id}`} className={`w-full text-left rounded-lg px-3 py-2 text-sm flex justify-between gap-2 transition-colors ${sel?.id === k.id ? "bg-[#FF5A00]/10 text-foreground" : "text-muted-foreground hover:bg-foreground/5"}`}>
                <span className="truncate">{k.name}</span><span className="num text-xs">{counts[k.id] || 0}</span>
              </button>
            ))}
          </div>
        </Glass>
        {sel ? <KpiDetail kpi={sel} links={links} sols={sols} meas={meas} cats={cfg.kpi_categories || []} /> : <Glass><EmptyState icon={Gauge} title="No KPIs found" /></Glass>}
      </div>
      <CrudDialog open={adding} onOpenChange={setAdding} title="New KPI definition" fields={KPI_FIELDS(cfg.kpi_categories || [])} initial={{ frequency: "Monthly" }} testid="new-kpi-dialog"
        onSubmit={async (f) => { const k = await crud.create("kpis", f); setParams({ k: k.id }); toast.success("KPI created"); refreshAll(); }} />
    </div>
  );
}
