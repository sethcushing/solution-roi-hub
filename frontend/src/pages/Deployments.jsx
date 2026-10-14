import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, KanbanSquare, CalendarRange, MapPin } from "lucide-react";
import { toast } from "sonner";
import { useData, crud, refreshAll, errMsg } from "@/lib/api";
import { date, DEPLOY_ORDER } from "@/lib/format";
import { DEPLOY_FIELDS } from "@/lib/fields";
import { Glass, PageHeader, PageSkeleton, EmptyState, ProvenanceBadge, ProgressBar } from "@/components/common";
import CrudDialog from "@/components/CrudDialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ALL = "__all";
const F = ({ label, value, set, options, testid }) => (
  <Select value={value || ALL} onValueChange={(v) => set(v === ALL ? "" : v)}>
    <SelectTrigger className="h-9 w-44 text-xs" data-testid={testid}><SelectValue placeholder={label} /></SelectTrigger>
    <SelectContent><SelectItem value={ALL}>All {label.toLowerCase()}</SelectItem>{options.map((o) => (typeof o === "string" ? <SelectItem key={o} value={o}>{o}</SelectItem> : <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>))}</SelectContent>
  </Select>
);
const DOT = { Planned: "bg-slate-400", Discovery: "bg-sky-400", Pilot: "bg-violet-400", "Active Rollout": "bg-[#FF5A00]", Live: "bg-emerald-500", Paused: "bg-amber-500", Retired: "bg-zinc-500" };

function DepCard({ d, sname, statuses, onOpen }) {
  const move = async (status) => { await crud.update("deployments", d.id, { status }); toast.success(`Moved to ${status}`); refreshAll(); };
  const adopt = d.target_adoption ? Math.min(100, ((d.actual_adoption || 0) / d.target_adoption) * 100) : null;
  return (
    <div className="glass glass-hover p-4 cursor-pointer" onClick={() => onOpen(d)} data-testid={`deployment-card-${d.id}`}>
      <Link to={`/solutions/${d.solution_id}`} onClick={(e) => e.stopPropagation()} className="text-xs text-muted-foreground hover:text-[#FF5A00] line-clamp-1">{sname[d.solution_id]}</Link>
      <div className="font-medium mt-1 flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-[#FF5A00]" />{d.site}</div>
      <div className="text-xs text-muted-foreground mt-1">{[d.region, d.business_unit].filter(Boolean).join(" · ") || "Region / BU not set"}</div>
      <div className="flex items-center gap-2 mt-3"><ProgressBar value={adopt} /><span className="num text-[11px] w-16 text-right">{d.actual_adoption ?? "—"}/{d.target_adoption ?? "—"}%</span></div>
      <div className="flex items-center justify-between mt-3 gap-2" onClick={(e) => e.stopPropagation()}>
        <ProvenanceBadge value={d.provenance} />
        <Select value={d.status} onValueChange={move}><SelectTrigger className="h-7 w-[110px] text-[11px]" data-testid={`deployment-move-${d.id}`}><SelectValue /></SelectTrigger><SelectContent>{statuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
      </div>
    </div>
  );
}

export default function Deployments() {
  const { data: deps } = useData("/c/deployments");
  const { data: sols = [] } = useData("/solutions");
  const { data: cfg = {} } = useData("/config");
  const [view, setView] = useState("board");
  const [f, setF] = useState({});
  const [edit, setEdit] = useState(null);
  if (!deps) return <PageSkeleton />;
  const sname = Object.fromEntries(sols.map((s) => [s.id, s.name]));
  const statuses = cfg.deployment_statuses || DEPLOY_ORDER;
  const list = deps.filter((d) => (!f.region || d.region === f.region) && (!f.site || d.site === f.site) && (!f.bu || d.business_unit === f.bu) && (!f.sol || d.solution_id === f.sol));
  const submit = async (form) => {
    try { if (edit?.id) await crud.update("deployments", edit.id, form); else await crud.create("deployments", form); toast.success("Deployment saved"); refreshAll(); } catch (e) { toast.error(errMsg(e)); throw e; }
  };
  const timeline = [...list].sort((a, b) => ((a.deployment_date || "9999") > (b.deployment_date || "9999") ? 1 : -1));
  return (
    <div>
      <PageHeader eyebrow="Deployment & adoption" title="Where solutions are landing" description={`${deps.length} deployments across ${new Set(deps.map((d) => d.site)).size} sites & programs`}
        actions={<Button onClick={() => setEdit({ status: "Planned", provenance: "Working Assumption" })} className="bg-[#FF5A00] hover:bg-[#E04F00] text-white" data-testid="new-deployment-button"><Plus className="h-4 w-4 mr-2" />New deployment</Button>} />
      <Glass className="p-3 mb-6 flex flex-wrap gap-2 items-center">
        <F label="Regions" value={f.region} set={(v) => setF({ ...f, region: v })} options={cfg.regions || []} testid="dep-filter-region" />
        <F label="Plants" value={f.site} set={(v) => setF({ ...f, site: v })} options={[...new Set(deps.map((d) => d.site))]} testid="dep-filter-site" />
        <F label="Business units" value={f.bu} set={(v) => setF({ ...f, bu: v })} options={cfg.business_units || []} testid="dep-filter-bu" />
        <F label="Solutions" value={f.sol} set={(v) => setF({ ...f, sol: v })} options={sols.map((s) => ({ value: s.id, label: s.name }))} testid="dep-filter-solution" />
        <div className="ml-auto flex rounded-xl border border-border p-1">
          {[["board", KanbanSquare, "Board"], ["timeline", CalendarRange, "Timeline"]].map(([v, Icon, l]) => <button key={v} onClick={() => setView(v)} data-testid={`dep-view-${v}`} className={`h-8 px-3 rounded-lg flex items-center gap-1.5 text-xs ${view === v ? "bg-[#FF5A00] text-white" : "text-muted-foreground"}`}><Icon className="h-4 w-4" />{l}</button>)}
        </div>
      </Glass>
      {!list.length ? <Glass><EmptyState icon={MapPin} title="No deployments match" action={<Button variant="outline" onClick={() => setF({})}>Clear filters</Button>} /></Glass> : view === "board" ? (
        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin" data-testid="deployment-board">
          {statuses.map((st) => {
            const col = list.filter((d) => d.status === st);
            return (
              <div key={st} className="w-72 shrink-0" data-testid={`board-column-${st.replace(/\s/g, "-").toLowerCase()}`}>
                <div className="flex items-center gap-2 mb-3 px-1"><span className={`h-2 w-2 rounded-full ${DOT[st] || "bg-slate-400"}`} /><span className="text-sm font-medium">{st}</span><span className="num text-xs text-muted-foreground ml-auto">{col.length}</span></div>
                <div className="space-y-3 min-h-[120px] rounded-2xl border border-dashed border-border/70 p-2">{col.map((d) => <DepCard key={d.id} d={d} sname={sname} statuses={statuses} onOpen={setEdit} />)}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <Glass className="p-6" data-testid="deployment-timeline">
          <div className="relative pl-8 border-l border-border space-y-6">
            {timeline.map((d) => (
              <div key={d.id} className="relative cursor-pointer" onClick={() => setEdit(d)}>
                <span className={`absolute -left-[39px] top-1 h-3.5 w-3.5 rounded-full ring-4 ring-background ${DOT[d.status]}`} />
                <div className="flex flex-wrap items-baseline gap-3"><span className="num text-sm w-28 text-muted-foreground">{d.deployment_date ? date(d.deployment_date) : "Undated"}</span><span className="font-medium">{d.site}</span><span className="text-sm text-muted-foreground">{sname[d.solution_id]}</span><span className="text-xs border border-border rounded-full px-2 py-0.5">{d.status}</span></div>
                {(d.milestones || d.risks) && <div className="text-xs text-muted-foreground mt-1 ml-0 sm:ml-[124px]">{d.milestones && <>Milestones: {d.milestones} </>}{d.risks && <span className="text-amber-500">· Risks: {d.risks}</span>}</div>}
              </div>
            ))}
          </div>
        </Glass>
      )}
      <CrudDialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.id ? "Edit deployment" : "New deployment"} fields={DEPLOY_FIELDS(cfg, sols)} initial={edit} onSubmit={submit} testid="deployment-edit-dialog" />
      {edit?.id && <div className="hidden" />}
    </div>
  );
}
