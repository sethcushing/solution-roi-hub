import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, User, MapPin, Flag, AlertTriangle, StickyNote, TrendingUp, Coins, Calculator } from "lucide-react";
import { toast } from "sonner";
import { useData, crud, refreshAll, errMsg } from "@/lib/api";
import { money, date, today, PROVENANCE } from "@/lib/format";
import { compute, hasInputs } from "@/lib/roi";
import { DEPLOY_FIELDS, BENEFIT_FIELDS, STAKE_FIELDS, UPDATE_FIELDS } from "@/lib/fields";
import { Glass, SectionTitle, ProvenanceBadge, ValueBadge, EmptyState, ProgressBar, Chip, More } from "@/components/common";
import { FieldGrid, EditableField } from "@/components/EditableField";
import CrudDialog from "@/components/CrudDialog";
import StatusReport from "@/components/StatusReport";
import RoiCalculator from "@/components/RoiCalculator";
import KpiLinks from "@/components/KpiLinks";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

function useRecords(coll, sid) {
  const { data = [] } = useData(`/c/${coll}?solution_id=${sid}`);
  const [edit, setEdit] = useState(null);
  const submit = async (form) => {
    try {
      if (edit?.id) await crud.update(coll, edit.id, form); else await crud.create(coll, { ...form, solution_id: sid });
      toast.success("Saved"); refreshAll();
    } catch (e) { toast.error(errMsg(e)); throw e; }
  };
  const remove = async (id) => { await crud.remove(coll, id); toast.success("Removed"); refreshAll(); };
  return { data, edit, setEdit, submit, remove };
}
const RowActions = ({ onEdit, onDelete, id }) => (
  <div className="flex gap-1 shrink-0">
    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={onEdit} data-testid={`edit-${id}`}><Pencil className="h-3.5 w-3.5" /></Button>
    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={onDelete} data-testid={`delete-${id}`}><Trash2 className="h-3.5 w-3.5" /></Button>
  </div>
);
const AddBtn = ({ onClick, label, testid }) => <Button size="sm" onClick={onClick} className="bg-[#FF5A00] hover:bg-[#E04F00] text-white" data-testid={testid}><Plus className="h-4 w-4 mr-1" />{label}</Button>;

export function OverviewTab({ s, save, cfg }) {
  return (
    <div className="space-y-6">
    <StatusReport s={s} save={save} />
    <div className="grid xl:grid-cols-[1.5fr_1fr] gap-6">
      <Glass className="p-6 space-y-6 min-w-0">
        <SectionTitle title="The problem & the solution" right={<ProvenanceBadge value={s.provenance?.description} />} />
        <FieldGrid cols={1} data={s} onSave={save} fields={[
          { key: "name", label: "Solution name" }, { key: "short_description", label: "What it does", type: "textarea" },
          { key: "business_problem", label: "Business problem", type: "textarea" }, { key: "business_value", label: "Business value", type: "textarea" },
        ]} />
        <More label="More details (description, outcomes, capabilities, ROI drivers)" testid="overview-more-details">
          <FieldGrid cols={1} data={s} onSave={save} fields={[
            { key: "description", label: "Detailed description", type: "textarea" }, { key: "proposed_solution", label: "Proposed solution", type: "textarea" },
            { key: "expected_outcomes", label: "Expected business outcomes", type: "textarea" }, { key: "strategic_objective", label: "Strategic objective / alignment", type: "textarea" },
            { key: "target_users", label: "Target users" }, { key: "capabilities", label: "Core capabilities (separate with ;)", type: "list" },
            { key: "roi_drivers", label: "Suggested ROI drivers", type: "textarea" }, { key: "historical_context", label: "Historical context (requires validation)", type: "textarea" },
          ]} />
        </More>
      </Glass>
      <div className="space-y-6 min-w-0">
        <Glass className="p-6">
          <SectionTitle title="Current progress" />
          <div className="flex items-center gap-3 mb-5"><ProgressBar value={s.progress_pct} /><span className="num text-sm w-12 text-right">{s.progress_pct ?? "—"}%</span></div>
          <FieldGrid data={s} onSave={save} fields={[
            { key: "lifecycle_status", label: "Lifecycle status", type: "select", options: (cfg.lifecycle_statuses || []).map((x) => x.name) }, { key: "progress_pct", label: "Progress (%)", type: "number" },
            { key: "target_launch_date", label: "Target launch", type: "date" }, { key: "actual_launch_date", label: "Actual launch", type: "date" },
          ]} />
          <div className="mt-4"><More label="More (priority, category, dates, featured)" testid="progress-more"><FieldGrid data={s} onSave={save} fields={[
            { key: "priority", label: "Priority", type: "select", options: cfg.priorities || [] }, { key: "category", label: "Category", type: "select", options: cfg.categories || [] },
            { key: "portfolio_area", label: "Portfolio area", type: "select", options: cfg.portfolio_areas || [] }, { key: "date_requested", label: "Date requested", type: "date" },
            { key: "featured", label: "Featured on overview", type: "boolean" },
          ]} /></More></div>
        </Glass>
        <Glass className="p-6">
          <SectionTitle title="Organizational impact" right={<ProvenanceBadge value={s.provenance?.organization} />} />
          <FieldGrid data={s} onSave={save} fields={[
            { key: "business_unit", label: "Business unit", type: "select", options: cfg.business_units || [] }, { key: "sites", label: "Plants / sites (;)", type: "list" },
          ]} />
          <div className="mt-4"><More label="More (function, region, program, customer, reach)" testid="org-more"><FieldGrid data={s} onSave={save} fields={[
            { key: "business_function", label: "Business function", type: "select", options: cfg.functions || [] }, { key: "region", label: "Region", type: "select", options: cfg.regions || [] },
            { key: "program", label: "Program / project" }, { key: "customer", label: "Customer" },
            { key: "users_impacted", label: "Users impacted", type: "number" }, { key: "sites_impacted", label: "Sites impacted", type: "number" },
            { key: "enterprise_applicability", label: "Potential enterprise applicability", type: "textarea", wide: true },
          ]} /></More></div>
        </Glass>
      </div>
    </div>
    </div>
  );
}

export function KpiTab({ s, cfg }) {
  return <div><div className="flex items-center gap-2 mb-4"><span className="text-sm text-muted-foreground">KPI data provenance:</span><ProvenanceBadge value={s.provenance?.kpis} /></div><KpiLinks solutionId={s.id} withTrends cats={cfg.kpi_categories} /></div>;
}

function FinancialEngine({ s, save, cfg }) {
  const [f, setF] = useState(() => ({ ...(cfg.financial_defaults || {}), occurrence_period: "week", ...(s.financials || {}) }));
  const dirty = useRef(false);
  useEffect(() => {
    if (!dirty.current) return undefined;
    const t = setTimeout(() => { dirty.current = false; save("financials", f); }, 900);
    return () => clearTimeout(t);
  }, [f, save]);
  const change = (v) => { dirty.current = true; setF(v); };
  return (
    <Glass className="p-6">
      <SectionTitle title="ROI calculation engine" hint="Edits autosave to this solution's financial assumptions"
        right={<div className="flex items-center gap-2"><Select value={f.provenance || "Pending Validation"} onValueChange={(v) => change({ ...f, provenance: v })}>
          <SelectTrigger className="h-8 w-48 text-xs" data-testid="financial-provenance-select"><SelectValue /></SelectTrigger>
          <SelectContent>{PROVENANCE.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></div>} />
      {f.provenance === "Illustrative" && <div className="mb-4 text-xs rounded-lg border border-fuchsia-400/30 bg-fuchsia-400/10 text-fuchsia-400 px-3 py-2">Illustrative — excluded from portfolio estimated, validated and realized totals.</div>}
      <RoiCalculator value={f} onChange={change} prefix="detail-roi" />
      <div className="mt-5"><EditableField label="Assumption notes" type="textarea" value={f.notes} onSave={(v) => change({ ...f, notes: v })} testid="financial-notes" /></div>
    </Glass>
  );
}

export function FinancialTab({ s, save, cfg, row }) {
  const b = useRecords("benefits", s.id);
  const { data: scen = [] } = useData(`/c/scenarios?solution_id=${s.id}`);
  const c = hasInputs(s.financials) ? compute(s.financials) : null;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[["Estimated annual", row?.estimated, "Estimated"], ["Validated annual", row?.validated, "Validated"], ["Realized", row?.realized, "Realized"], ["Payback", c?.payback, null]].map(([l, v, k]) => (
          <Glass key={l} className="p-5"><div className="flex justify-between"><div className="eyebrow">{l}</div>{k && <ValueBadge kind={k} />}</div>
            <div className="num text-2xl mt-2">{k ? (v ? money(v) : <span className="text-base text-pink-500">Pending Validation</span>) : v === null || v === undefined ? "—" : `${v.toFixed(1)} mo`}</div></Glass>
        ))}
      </div>
      <FinancialEngine s={s} save={save} cfg={cfg} />
      <Glass className="p-6">
        <SectionTitle title="Financial benefit records" hint="Each record carries estimated, validated and realized value with method, evidence and confidence" right={<AddBtn onClick={() => b.setEdit({ provenance: "Pending Validation" })} label="Add benefit" testid="add-benefit-button" />} />
        {!b.data.length ? <EmptyState icon={Coins} title="No benefit records" description="Add a benefit record once a value has an estimate, validation or realization." /> : (
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left">{["Category", "Estimated", "Validated", "Realized", "Confidence", "Owner", "Validated on", ""].map((h) => <th key={h} className="eyebrow py-2 pr-4">{h}</th>)}</tr></thead>
            <tbody>{b.data.map((x) => (
              <tr key={x.id} className="border-b border-border/50" data-testid={`benefit-row-${x.id}`}>
                <td className="py-2 pr-4">{x.category}{["Revenue Enablement", "Risk Reduction", "Working Capital Improvement"].includes(x.category) && !x.monetized_defensible && <Chip className="ml-2">not savings</Chip>}</td>
                <td className="pr-4 num text-sky-400">{money(x.estimated_value)}</td><td className="pr-4 num text-amber-500">{money(x.validated_value)}</td><td className="pr-4 num text-emerald-500">{money(x.realized_value)}</td>
                <td className="pr-4">{x.confidence || "—"}</td><td className="pr-4">{x.financial_owner || "—"}</td><td className="pr-4">{date(x.last_validation_date)}</td>
                <td><RowActions id={x.id} onEdit={() => b.setEdit(x)} onDelete={() => b.remove(x.id)} /></td>
              </tr>))}</tbody></table></div>
        )}
      </Glass>
      {scen.length > 0 && (
        <Glass className="p-6 border-fuchsia-400/25">
          <SectionTitle title="Illustrative scenarios" hint="Stored separately · never counted in validated or realized totals" right={<Link to="/roi" className="text-sm text-[#FF5A00]" data-testid="open-scenarios-link">Open scenario workspace →</Link>} />
          {scen.map((x) => <div key={x.id} className="flex justify-between items-center py-2 border-b border-border/50 last:border-0 text-sm"><span className="flex items-center gap-2"><Calculator className="h-4 w-4 text-fuchsia-400" />{x.name}</span><span className="flex items-center gap-2"><span className="num">{money(compute(x.inputs).labor)}</span><ValueBadge kind="Illustrative" /></span></div>)}
        </Glass>
      )}
      <CrudDialog open={!!b.edit} onOpenChange={(o) => !o && b.setEdit(null)} title={b.edit?.id ? "Edit benefit record" : "Add benefit record"} fields={BENEFIT_FIELDS(cfg)} initial={b.edit} onSubmit={b.submit} testid="benefit-dialog" />
    </div>
  );
}

const OWNER_FIELDS = [["executive_sponsor", "Executive sponsor"], ["business_sponsor", "Business sponsor"], ["product_owner", "Lead / builder"], ["business_owner", "Business owner"],
  ["solution_architect", "Solution architect / lead"], ["delivery_lead", "Developer / delivery lead"], ["technical_owner", "Technical owner"], ["process_owner", "Process owner"],
  ["supporting_team", "Supporting team"], ["requesting_org", "Requesting organization"], ["requestor", "Requestor"]];

export function OwnershipTab({ s, save }) {
  const st = useRecords("stakeholders", s.id);
  return (
    <div className="grid xl:grid-cols-[1fr_1.2fr] gap-6">
      <Glass className="p-6">
        <SectionTitle title="Ownership roles" right={<ProvenanceBadge value={s.provenance?.ownership} />} />
        <FieldGrid data={s} onSave={save} fields={OWNER_FIELDS.slice(0, 4).map(([k, l]) => ({ key: `owners.${k}`, label: l }))} prefix="owner" />
        <div className="mt-5"><More label="More roles" testid="owner-more"><FieldGrid data={s} onSave={save} fields={OWNER_FIELDS.slice(4).map(([k, l]) => ({ key: `owners.${k}`, label: l }))} prefix="owner" /></More></div>
      </Glass>
      <Glass className="p-6">
        <SectionTitle title="Stakeholders" hint="Name, role, organization and responsibility" right={<AddBtn onClick={() => st.setEdit({ provenance: "Confirmed" })} label="Add stakeholder" testid="add-stakeholder-button" />} />
        {!st.data.length ? <EmptyState icon={User} title="No stakeholders yet" /> : (
          <div className="grid sm:grid-cols-2 gap-3">{st.data.map((x) => (
            <div key={x.id} className="rounded-xl border border-border p-4 bg-background/30" data-testid={`stakeholder-${x.id}`}>
              <div className="flex justify-between gap-2"><div className="flex items-center gap-3"><div className="h-10 w-10 rounded-full bg-[#FF5A00]/10 border border-[#FF5A00]/25 grid place-items-center text-[#FF5A00] font-semibold">{(x.name || "?")[0]}</div>
                <div><div className={`font-medium ${x.name === "Pending Confirmation" ? "italic text-muted-foreground" : ""}`}>{x.name}</div><div className="text-xs text-muted-foreground">{x.role}</div></div></div>
                <RowActions id={x.id} onEdit={() => st.setEdit(x)} onDelete={() => st.remove(x.id)} /></div>
              <div className="text-xs mt-3">{x.organization}</div>{x.responsibility && <div className="text-xs text-muted-foreground mt-1">{x.responsibility}</div>}
              <div className="mt-2"><ProvenanceBadge value={x.provenance} /></div>
            </div>))}</div>
        )}
      </Glass>
      <CrudDialog open={!!st.edit} onOpenChange={(o) => !o && st.setEdit(null)} title="Stakeholder" fields={STAKE_FIELDS} initial={st.edit} onSubmit={st.submit} testid="stakeholder-dialog" />
    </div>
  );
}

export function DeploymentTab({ s, cfg }) {
  const d = useRecords("deployments", s.id);
  const sorted = [...d.data].sort((a, b) => (a.deployment_date || "9999") > (b.deployment_date || "9999") ? 1 : -1);
  return (
    <Glass className="p-6">
      <SectionTitle title="Rollout timeline" hint={s.deployment_context} right={<AddBtn onClick={() => d.setEdit({ status: "Planned", provenance: "Working Assumption" })} label="Add deployment" testid="add-deployment-button" />} />
      {!sorted.length ? <EmptyState icon={MapPin} title="No deployments recorded" description="Add planned or deployed locations to track rollout and adoption." /> : (
        <div className="relative pl-6 border-l border-border space-y-5">{sorted.map((x) => (
          <div key={x.id} className="relative" data-testid={`deployment-${x.id}`}>
            <span className={`absolute -left-[31px] top-1 h-3 w-3 rounded-full border-2 ${x.status === "Live" ? "bg-emerald-500 border-emerald-500" : ["Planned", "Discovery"].includes(x.status) ? "bg-background border-muted-foreground" : "bg-[#FF5A00] border-[#FF5A00]"}`} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap"><span className="font-medium">{x.site}</span><Chip>{x.status}</Chip><ProvenanceBadge value={x.provenance} /></div>
              <div className="flex items-center gap-3"><span className="text-xs text-muted-foreground">{x.deployment_date ? date(x.deployment_date) : "Date not set"}</span><RowActions id={x.id} onEdit={() => d.setEdit(x)} onDelete={() => d.remove(x.id)} /></div>
            </div>
            <div className="grid sm:grid-cols-3 gap-3 mt-2 text-xs text-muted-foreground">
              <div>Adoption: <span className="text-foreground num">{x.actual_adoption ?? "—"}%</span> / target {x.target_adoption ?? "—"}%</div>
              <div>Owner: <span className="text-foreground">{x.local_owner || "—"}</span></div><div>Region: <span className="text-foreground">{x.region || "—"}</span></div>
            </div>
            {x.notes && <div className="text-xs text-muted-foreground mt-1">{x.notes}</div>}
          </div>))}</div>
      )}
      <CrudDialog open={!!d.edit} onOpenChange={(o) => !o && d.setEdit(null)} title="Deployment" fields={DEPLOY_FIELDS(cfg)} initial={d.edit} onSubmit={d.submit} testid="deployment-dialog" />
    </Glass>
  );
}

export function TechTab({ s, save }) {
  return (
    <Glass className="p-6">
      <SectionTitle title="Technical architecture" />
      <FieldGrid data={s} onSave={save} fields={[
        { key: "solution_type", label: "Solution type", type: "select", options: ["Application", "Operating Model", "AI Agent", "Automation", "Dashboard", "Integration", "Platform", "Other"] },
        { key: "ai_enabled", label: "AI-enabled", type: "boolean" }, { key: "technology_stack", label: "Technology stack", type: "textarea" },
        { key: "data_sources", label: "Data sources", type: "textarea" }, { key: "systems_integrated", label: "Systems integrated", type: "textarea" },
        { key: "dependencies", label: "Dependencies", type: "textarea" }, { key: "deployment_environment", label: "Deployment environment" }, { key: "support_model", label: "Support model" },
      ]} prefix="tech" />
    </Glass>
  );
}

const ICON = { Progress: TrendingUp, Decision: Flag, Risk: AlertTriangle, Note: StickyNote };
export function ActivityTab({ s }) {
  const u = useRecords("updates", s.id);
  const { data: hist = [] } = useData(`/c/workflow_history?solution_id=${s.id}`);
  const items = [...u.data.map((x) => ({ ...x, kind: "update", when: x.date })), ...hist.map((h) => ({ ...h, kind: "history", when: h.at }))].sort((a, b) => (a.when > b.when ? -1 : 1));
  return (
    <Glass className="p-6">
      <SectionTitle title="Activity & updates" hint="Progress updates, decisions, risks, notes and workflow history" right={<AddBtn onClick={() => u.setEdit({ type: "Progress", date: today() })} label="Add update" testid="add-update-button" />} />
      {!items.length ? <EmptyState icon={StickyNote} title="No activity yet" /> : <div className="space-y-3">{items.map((x) => {
        const Icon = x.kind === "history" ? Flag : ICON[x.type] || StickyNote;
        return (
          <div key={x.id} className="flex gap-4 rounded-xl border border-border/60 p-4" data-testid={`activity-${x.id}`}>
            <div className={`h-9 w-9 shrink-0 rounded-lg grid place-items-center ${x.type === "Risk" ? "bg-red-500/10 text-red-500" : "bg-[#FF5A00]/10 text-[#FF5A00]"}`}><Icon className="h-4 w-4" /></div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between gap-2"><div className="font-medium text-sm">{x.kind === "history" ? `Workflow: ${x.from_state || "—"} → ${x.to_state}` : x.title}</div>
                {x.kind === "update" && <RowActions id={x.id} onEdit={() => u.setEdit(x)} onDelete={() => u.remove(x.id)} />}</div>
              <div className="text-xs text-muted-foreground">{x.kind === "history" ? "Workflow" : x.type} · {date(x.when)}</div>
              {x.body && <p className="text-sm mt-2 whitespace-pre-wrap">{x.body}</p>}
            </div>
          </div>);
      })}</div>}
      <CrudDialog open={!!u.edit} onOpenChange={(o) => !o && u.setEdit(null)} title="Update" fields={UPDATE_FIELDS} initial={u.edit} onSubmit={u.submit} testid="update-dialog" />
    </Glass>
  );
}
