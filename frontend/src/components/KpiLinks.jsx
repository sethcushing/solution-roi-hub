import { useState } from "react";
import { Plus, Trash2, Gauge, LineChart as LineIcon } from "lucide-react";
import { toast } from "sonner";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useData, crud, refreshAll, errMsg } from "@/lib/api";
import { kpiProgress, PROVENANCE, today } from "@/lib/format";
import { Glass, ProvenanceBadge, ProgressBar, EmptyState, Chip } from "./common";
import { FieldGrid } from "./EditableField";
import CrudDialog from "./CrudDialog";
import { tooltipStyle } from "./charts";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const LINK_FIELDS = [
  { key: "baseline", label: "Baseline", type: "number" }, { key: "target", label: "Target", type: "number" }, { key: "current", label: "Current", type: "number" },
  { key: "attribution_pct", label: "Attribution to this solution (%)", type: "number" }, { key: "frequency", label: "Measurement frequency" }, { key: "owner", label: "KPI owner" },
  { key: "data_source", label: "Data source" }, { key: "method", label: "Measurement method" }, { key: "provenance", label: "Provenance", type: "select", options: PROVENANCE },
  { key: "notes", label: "Notes", type: "textarea", wide: true },
];
export const KPI_FIELDS = (cats = []) => [
  { key: "name", label: "KPI name", required: true }, { key: "category", label: "Category", type: "select", options: cats }, { key: "unit", label: "Unit of measurement" },
  { key: "frequency", label: "Measurement frequency" }, { key: "owner", label: "KPI owner" }, { key: "data_source", label: "Data source" },
  { key: "method", label: "Measurement method" }, { key: "direction", label: "Better when", type: "select", options: ["Higher", "Lower"] }, { key: "definition", label: "Definition", type: "textarea" },
];
export const MEAS_FIELDS = [{ key: "date", label: "Date", type: "date", required: true }, { key: "value", label: "Value", type: "number", required: true }, { key: "note", label: "Note", type: "textarea" }];

function Trend({ data, link }) {
  if (!data.length) return <div className="text-xs text-muted-foreground italic py-6 text-center">No measurements recorded yet</div>;
  return (
    <div className="h-36">
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="date" tickLine={false} axisLine={false} />
          <YAxis tickLine={false} axisLine={false} width={40} />
          <Tooltip contentStyle={tooltipStyle} />
          {link.target !== null && link.target !== undefined && <ReferenceLine y={link.target} stroke="#10B981" strokeDasharray="4 4" />}
          <Line dataKey="value" stroke="#FF5A00" strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function LinkCard({ link, kpi, measurements, withTrends, onMeasure }) {
  const prog = kpiProgress(link);
  const save = async (k, v) => { await crud.update("solution_kpis", link.id, { [k]: v }); toast.success("KPI updated"); refreshAll(); };
  const del = async () => { await crud.remove("solution_kpis", link.id); toast.success("KPI unlinked"); refreshAll(); };
  return (
    <Glass className="p-5" data-testid={`kpi-link-${link.id}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap"><h4 className="font-semibold">{kpi?.name}</h4>{link.is_primary && <Chip className="text-[#FF5A00] border-[#FF5A00]/30">Primary</Chip>}<ProvenanceBadge value={link.provenance} /></div>
          <p className="text-xs text-muted-foreground mt-1">{kpi?.definition} {kpi?.unit && <span className="mono">· {kpi.unit}</span>}</p>
        </div>
        <div className="flex gap-1 shrink-0">
          {withTrends && <Button size="sm" variant="outline" onClick={() => onMeasure(link)} data-testid={`kpi-add-measurement-${link.id}`}><Plus className="h-3.5 w-3.5 mr-1" />Measurement</Button>}
          <Button size="icon" variant="ghost" onClick={del} data-testid={`kpi-unlink-${link.id}`}><Trash2 className="h-4 w-4" /></Button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 my-4">
        {[["Baseline", link.baseline], ["Target", link.target], ["Current", link.current]].map(([l, v]) => (
          <div key={l} className="rounded-xl border border-border p-3"><div className="eyebrow text-[10px]">{l}</div><div className="num text-xl mt-1">{v ?? <span className="text-sm text-muted-foreground">—</span>}</div></div>
        ))}
      </div>
      <div className="flex items-center gap-3 mb-4"><ProgressBar value={prog} /><span className="num text-xs w-12 text-right">{prog === null ? "—" : `${prog.toFixed(0)}%`}</span></div>
      {withTrends && <Trend data={measurements} link={link} />}
      <details className="mt-3"><summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground" data-testid={`kpi-edit-toggle-${link.id}`}>Edit KPI values & measurement details</summary>
        <div className="mt-4"><FieldGrid fields={LINK_FIELDS} data={link} onSave={save} prefix={`kpi-${link.id}`} /></div>
      </details>
    </Glass>
  );
}

export default function KpiLinks({ solutionId, withTrends = false, cats = [] }) {
  const { data: links = [] } = useData(solutionId ? `/c/solution_kpis?solution_id=${solutionId}` : null);
  const { data: kpis = [] } = useData("/c/kpis");
  const { data: meas = [] } = useData(withTrends && solutionId ? `/c/kpi_measurements?solution_id=${solutionId}` : null);
  const [pick, setPick] = useState("");
  const [custom, setCustom] = useState(false);
  const [measFor, setMeasFor] = useState(null);
  const byId = Object.fromEntries(kpis.map((k) => [k.id, k]));
  const linked = new Set(links.map((l) => l.kpi_id));

  const link = async (kpi_id) => {
    try {
      await crud.create("solution_kpis", { solution_id: solutionId, kpi_id, baseline: null, target: null, current: null, attribution_pct: 100, is_primary: links.length === 0, provenance: "Working Assumption" });
      toast.success("KPI linked"); setPick(""); refreshAll();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const createCustom = async (form) => { const k = await crud.create("kpis", form); await link(k.id); };
  const addMeas = async (form) => {
    await crud.create("kpi_measurements", { ...form, kpi_id: measFor.kpi_id, solution_id: solutionId });
    const latest = meas.filter((m) => m.kpi_id === measFor.kpi_id).every((m) => m.date <= form.date);
    if (latest) await crud.update("solution_kpis", measFor.id, { current: form.value });
    toast.success("Measurement recorded"); refreshAll();
  };

  return (
    <div className="space-y-4">
      <Glass className="p-4 flex flex-wrap gap-2 items-center">
        <Select value={pick} onValueChange={setPick}>
          <SelectTrigger className="w-72 h-10" data-testid="kpi-library-select"><SelectValue placeholder="Select from KPI library…" /></SelectTrigger>
          <SelectContent className="max-h-80">{kpis.filter((k) => !linked.has(k.id)).map((k) => <SelectItem key={k.id} value={k.id}>{k.name}</SelectItem>)}</SelectContent>
        </Select>
        <Button disabled={!pick} onClick={() => link(pick)} className="bg-[#FF5A00] hover:bg-[#E04F00] text-white" data-testid="kpi-link-button"><Plus className="h-4 w-4 mr-1" />Link KPI</Button>
        <Button variant="outline" onClick={() => setCustom(true)} data-testid="kpi-custom-button">Define custom KPI</Button>
      </Glass>
      {!links.length ? <Glass><EmptyState icon={Gauge} title="No KPIs linked" description="Pick reusable KPIs from the library or define a custom KPI with baseline and target." /></Glass> : (
        <div className="grid lg:grid-cols-2 gap-4">
          {links.map((l) => <LinkCard key={l.id} link={l} kpi={byId[l.kpi_id]} withTrends={withTrends} onMeasure={setMeasFor}
            measurements={meas.filter((m) => m.kpi_id === l.kpi_id).sort((a, b) => (a.date > b.date ? 1 : -1))} />)}
        </div>
      )}
      <CrudDialog open={custom} onOpenChange={setCustom} title="Define custom KPI" description="Saved to the reusable KPI library and linked to this solution." fields={KPI_FIELDS(cats)} initial={{ frequency: "Monthly" }} onSubmit={createCustom} testid="custom-kpi-dialog" />
      <CrudDialog open={!!measFor} onOpenChange={(o) => !o && setMeasFor(null)} title={`Record measurement — ${byId[measFor?.kpi_id]?.name || ""}`} fields={MEAS_FIELDS} initial={{ date: today() }} onSubmit={addMeas} testid="measurement-dialog" />
      {withTrends && <p className="text-[11px] text-muted-foreground flex items-center gap-1"><LineIcon className="h-3 w-3" />Attribution % prevents double counting when the same improvement is shared across solutions — see KPI Performance.</p>}
    </div>
  );
}
