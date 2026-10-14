import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, Rocket } from "lucide-react";
import { toast } from "sonner";
import { CartesianGrid, ReferenceArea, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis, LabelList } from "recharts";
import { useData, crud, refreshAll, errMsg } from "@/lib/api";
import { money } from "@/lib/format";
import { OPP_FIELDS } from "@/lib/fields";
import { Glass, PageHeader, SectionTitle, PageSkeleton, EmptyState, ProvenanceBadge, Chip } from "@/components/common";
import CrudDialog from "@/components/CrudDialog";
import { Button } from "@/components/ui/button";

const PRI = { Critical: "#FF5A00", High: "#FF7A33", Medium: "#B8BCC2", Low: "#747981" };

function Matrix({ data }) {
  const pts = data.map((o) => ({ ...o, x: Number(o.technical_readiness) || 0, y: Number(o.business_readiness) || 0, z: Number(o.incremental_value) || 1 }));
  const Tip = ({ active, payload }) => active && payload?.[0] ? (
    <div className="glass-strong rounded-xl p-3 text-xs max-w-xs"><div className="font-semibold">{payload[0].payload.solution_name}</div><div className="text-muted-foreground mt-1">{payload[0].payload.description}</div>
      <div className="mt-1">Tech {payload[0].payload.x} · Business {payload[0].payload.y} · {payload[0].payload.incremental_value ? money(payload[0].payload.incremental_value) : "Value pending"}</div></div>) : null;
  return (
    <div className="h-[420px]" data-testid="opportunity-matrix">
      <ResponsiveContainer>
        <ScatterChart margin={{ top: 20, right: 30, bottom: 30, left: 10 }}>
          <ReferenceArea x1={3} x2={5.5} y1={3} y2={5.5} fill="#FF5A00" fillOpacity={0.06} label={{ value: "Scale now", position: "insideTopRight", fill: "#FF5A00", fontSize: 11 }} />
          <ReferenceArea x1={0} x2={3} y1={3} y2={5.5} fill="#38BDF8" fillOpacity={0.04} label={{ value: "Build technical readiness", position: "insideTopLeft", fill: "var(--chart-text)", fontSize: 11 }} />
          <ReferenceArea x1={3} x2={5.5} y1={0} y2={3} fill="#F59E0B" fillOpacity={0.04} label={{ value: "Build business case", position: "insideBottomRight", fill: "var(--chart-text)", fontSize: 11 }} />
          <CartesianGrid stroke="var(--chart-grid)" />
          <XAxis type="number" dataKey="x" domain={[0, 5.5]} ticks={[1, 2, 3, 4, 5]} name="Technical readiness" label={{ value: "Technical readiness →", position: "bottom", fill: "var(--chart-text)", fontSize: 12 }} />
          <YAxis type="number" dataKey="y" domain={[0, 5.5]} ticks={[1, 2, 3, 4, 5]} name="Business readiness" label={{ value: "Business readiness →", angle: -90, position: "insideLeft", fill: "var(--chart-text)", fontSize: 12 }} />
          <ZAxis type="number" dataKey="z" range={[220, 1400]} />
          <Tooltip content={<Tip />} cursor={false} />
          <Scatter data={pts} shape={(p) => <circle cx={p.cx} cy={p.cy} r={Math.sqrt(p.size / Math.PI) * 1.2} fill={PRI[p.payload.priority] || "#747981"} fillOpacity={0.75} stroke="#FF5A00" strokeOpacity={0.6} />}>
            <LabelList dataKey="short" position="top" style={{ fill: "var(--chart-text)", fontSize: 11 }} />
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function Scale() {
  const { data: opps } = useData("/c/opportunities");
  const { data: sols = [] } = useData("/solutions");
  const { data: deps = [] } = useData("/c/deployments");
  const [edit, setEdit] = useState(null);
  if (!opps) return <PageSkeleton />;
  const sname = Object.fromEntries(sols.map((s) => [s.id, s.name]));
  const footprint = (sid) => { const d = deps.filter((x) => x.solution_id === sid); return d.length ? d.map((x) => `${x.site} (${x.status})`).join(", ") : "No deployments recorded"; };
  const data = opps.map((o) => ({ ...o, solution_name: sname[o.solution_id], short: (sname[o.solution_id] || "").split(" (")[0].split(" ").slice(0, 3).join(" ") }));
  const submit = async (form) => {
    try { if (edit?.id) await crud.update("opportunities", edit.id, form); else await crud.create("opportunities", form); toast.success("Opportunity saved"); refreshAll(); } catch (e) { toast.error(errMsg(e)); throw e; }
  };
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Opportunities to scale" title="Built once. Scaled across Vertiv." description="Potential expansions — not completed deployments. Readiness ratings are working assumptions until confirmed."
        actions={<Button onClick={() => setEdit({ priority: "Medium", reusability: "Medium", technical_readiness: 3, business_readiness: 3, provenance: "Working Assumption" })} className="bg-[#FF5A00] hover:bg-[#E04F00] text-white" data-testid="new-opportunity-button"><Plus className="h-4 w-4 mr-2" />New opportunity</Button>} />
      <Glass className="p-6"><SectionTitle title="Opportunity matrix" hint="Bubble size = estimated incremental value · color = expansion priority" />{data.length ? <Matrix data={data} /> : <EmptyState icon={Rocket} title="No opportunities yet" />}</Glass>
      <Glass className="overflow-x-auto scrollbar-thin" data-testid="opportunity-table">
        <table className="w-full text-sm"><thead><tr className="border-b border-border text-left">{["Solution", "Current footprint", "Potential additional sites", "Reusability", "Incremental value", "Tech", "Business", "Priority", "Owner", ""].map((h) => <th key={h} className="eyebrow px-4 py-3 whitespace-nowrap">{h}</th>)}</tr></thead>
          <tbody>{data.map((o) => (
            <tr key={o.id} className="border-b border-border/50 align-top" data-testid={`opportunity-row-${o.id}`}>
              <td className="px-4 py-3"><Link to={`/solutions/${o.solution_id}`} className="font-medium hover:text-[#FF5A00]">{o.solution_name}</Link><div className="text-xs text-muted-foreground mt-0.5">{o.description}</div><div className="mt-1"><ProvenanceBadge value={o.provenance} /></div></td>
              <td className="px-4 py-3 text-xs text-muted-foreground max-w-[200px]">{footprint(o.solution_id)}</td>
              <td className="px-4 py-3 text-xs max-w-[220px]">{o.potential_sites}</td>
              <td className="px-4 py-3"><Chip>{o.reusability || "—"}</Chip></td>
              <td className="px-4 py-3 num">{o.incremental_value ? money(o.incremental_value) : <span className="text-xs text-pink-500">Pending</span>}</td>
              <td className="px-4 py-3 num">{o.technical_readiness ?? "—"}/5</td><td className="px-4 py-3 num">{o.business_readiness ?? "—"}/5</td>
              <td className="px-4 py-3"><span className="text-xs font-medium" style={{ color: PRI[o.priority] }}>{o.priority}</span></td>
              <td className="px-4 py-3 text-xs">{o.owner || <span className="italic text-muted-foreground">Unassigned</span>}</td>
              <td className="px-4 py-3"><div className="flex gap-1"><Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEdit(o)} data-testid={`opportunity-edit-${o.id}`}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={async () => { await crud.remove("opportunities", o.id); toast.success("Removed"); refreshAll(); }} data-testid={`opportunity-delete-${o.id}`}><Trash2 className="h-3.5 w-3.5" /></Button></div></td>
            </tr>))}</tbody></table>
      </Glass>
      <CrudDialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.id ? "Edit opportunity" : "New scale opportunity"} fields={OPP_FIELDS(sols)} initial={edit} onSubmit={submit} testid="opportunity-dialog" />
    </div>
  );
}
