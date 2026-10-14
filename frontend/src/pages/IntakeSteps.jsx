import { Save, Send, CheckCircle2, Undo2, XCircle, Rocket } from "lucide-react";
import { useData } from "@/lib/api";
import { compute, hasInputs } from "@/lib/roi";
import { money, num, PROVENANCE, date } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import RoiCalculator from "@/components/RoiCalculator";
import KpiLinks from "@/components/KpiLinks";
import { EmptyState, ProvenanceBadge, ValueBadge, Chip } from "@/components/common";

const Q = ({ label, hint, children }) => (
  <div><label className="text-sm font-medium block mb-1.5">{label}</label>{hint && <p className="text-xs text-muted-foreground -mt-1 mb-2">{hint}</p>}{children}</div>
);
const get = (form, k) => k.split(".").reduce((o, x) => o?.[x], form);
const patchFor = (form, k, v) => {
  const [a, b] = k.split(".");
  return b ? { [a]: { ...(form[a] || {}), [b]: v } } : { [a]: v };
};
const T = ({ form, update, k, placeholder, type = "text" }) => (
  <Input type={type} value={get(form, k) ?? ""} placeholder={placeholder} onChange={(e) => update(patchFor(form, k, type === "number" ? (e.target.value === "" ? null : Number(e.target.value)) : e.target.value))} className="h-11 bg-background/40" data-testid={`intake-${k.replace(".", "-")}`} />
);
const A = ({ form, update, k, placeholder }) => (
  <Textarea value={get(form, k) ?? ""} placeholder={placeholder} rows={3} onChange={(e) => update(patchFor(form, k, e.target.value))} className="bg-background/40" data-testid={`intake-${k.replace(".", "-")}`} />
);
const S = ({ form, update, k, options = [], onPick }) => (
  <Select value={k === "sites" ? form.sites?.[0] || "" : get(form, k) || ""} onValueChange={(v) => (onPick ? onPick(v) : update(patchFor(form, k, v)))}>
    <SelectTrigger className="h-11 bg-background/40" data-testid={`intake-${k.replace(".", "-")}`}><SelectValue placeholder="Select…" /></SelectTrigger>
    <SelectContent>{options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
  </Select>
);

export function StepWhat(p) {
  return (
    <div className="grid gap-5">
      <div className="grid md:grid-cols-2 gap-5">
        <Q label="What's the solution called?"><T {...p} k="name" placeholder="e.g. Supplier Readiness Copilot" /></Q>
        <Q label="What kind of solution is it?"><S {...p} k="category" options={p.cfg.categories} /></Q>
      </div>
      <Q label="What business problem are we solving?"><A {...p} k="business_problem" placeholder="Describe the pain today, who feels it and how often." /></Q>
      <Q label="What's the proposed solution?"><A {...p} k="proposed_solution" /></Q>
      <Q label="What outcome do we expect?"><A {...p} k="expected_outcomes" /></Q>
    </div>
  );
}

const OWNERS = [["owners.requestor", "Requestor"], ["owners.business_sponsor", "Business sponsor"], ["owners.executive_sponsor", "Executive sponsor"], ["owners.business_owner", "Business owner"], ["owners.product_owner", "Product owner"], ["owners.technical_owner", "Technical owner"]];
export function StepWho(p) {
  return (
    <div className="grid md:grid-cols-2 gap-5">
      {OWNERS.map(([k, l]) => <Q key={k} label={l}><T {...p} k={k} placeholder="Name or organization" /></Q>)}
      <Q label="Business unit"><S {...p} k="business_unit" options={p.cfg.business_units} /></Q>
      <Q label="Department / function"><S {...p} k="business_function" options={p.cfg.functions} /></Q>
      <Q label="Region"><S {...p} k="region" options={p.cfg.regions} /></Q>
      <Q label="Primary site"><S {...p} k="sites" options={p.cfg.sites} onPick={(v) => p.update({ sites: [v, ...(p.form.sites || []).filter((x) => x !== v)] })} /></Q>
    </div>
  );
}

export function StepImpact(p) {
  return (
    <div className="grid md:grid-cols-2 gap-5">
      <Q label="What manual work does this eliminate?"><A {...p} k="impact.manual_work" /></Q>
      <Q label="What process does it accelerate?"><A {...p} k="impact.accelerates" /></Q>
      <Q label="What visibility does it create?"><A {...p} k="impact.visibility" /></Q>
      <Q label="What errors or risks does it reduce?"><A {...p} k="impact.risks" /></Q>
      <Q label="What decisions does it improve?"><A {...p} k="impact.decisions" /></Q>
      <Q label="Can this be reused elsewhere?" hint="Other plants, BUs, programs or regions"><A {...p} k="enterprise_applicability" /></Q>
      <Q label="How many people are impacted?"><T {...p} k="users_impacted" type="number" /></Q>
      <Q label="How frequently does the process occur?"><T {...p} k="impact.frequency" placeholder="e.g. Daily, 20× per week" /></Q>
    </div>
  );
}

export function StepKpi({ id, cfg }) {
  if (!id) return <EmptyState title="Name your solution first" description="Once the intake autosaves (step 1), you can link KPIs here." />;
  return <KpiLinks solutionId={id} cats={cfg.kpi_categories} />;
}

export function StepFinance({ form, update }) {
  const f = form.financials || {};
  const set = (v) => update({ financials: v });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted-foreground">Provenance of these assumptions</span>
        <Select value={f.provenance || "Working Assumption"} onValueChange={(v) => set({ ...f, provenance: v })}>
          <SelectTrigger className="w-56 h-9" data-testid="intake-financial-provenance"><SelectValue /></SelectTrigger>
          <SelectContent>{PROVENANCE.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
        </Select>
        <ProvenanceBadge value={f.provenance || "Working Assumption"} />
      </div>
      <RoiCalculator value={f} onChange={set} prefix="intake-roi" />
      <Q label="Supporting notes & assumptions"><Textarea value={f.notes || ""} onChange={(e) => set({ ...f, notes: e.target.value })} rows={3} data-testid="intake-financial-notes" /></Q>
    </div>
  );
}

const ACTIONS = [
  ["save_draft", "Save draft", Save, "outline"], ["submit", "Submit for review", Send, "outline"], ["approve", "Approve", CheckCircle2, "outline"],
  ["return", "Return for clarification", Undo2, "outline"], ["reject", "Reject", XCircle, "outline"], ["activate", "Convert to active solution", Rocket, "primary"],
];

export function StepReview({ form, id, transition }) {
  const { data: hist = [] } = useData(id ? `/c/workflow_history?solution_id=${id}` : null);
  const { data: links = [] } = useData(id ? `/c/solution_kpis?solution_id=${id}` : null);
  const f = form.financials || {};
  const c = hasInputs(f) ? compute(f) : null;
  const row = (l, v) => <div className="flex justify-between gap-4 py-2 border-b border-border/50 text-sm"><span className="text-muted-foreground">{l}</span><span className="text-right">{v || <span className="italic text-muted-foreground/70">Not provided</span>}</span></div>;
  return (
    <div className="space-y-6" data-testid="intake-review">
      <div className="rounded-2xl border border-[#FF5A00]/25 bg-[#FF5A00]/5 p-6">
        <div className="flex flex-wrap gap-2 mb-2"><Chip>{form.category || "Uncategorized"}</Chip><Chip data-testid="intake-workflow-state">Workflow: {form.workflow_state || "Draft"}</Chip></div>
        <h3 className="text-2xl font-semibold">{form.name || "Untitled intake"}</h3>
        <p className="text-sm text-muted-foreground mt-2">{form.business_problem}</p>
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <div>{row("Proposed solution", form.proposed_solution)}{row("Expected outcome", form.expected_outcomes)}{row("Business sponsor", form.owners?.business_sponsor)}{row("Product owner", form.owners?.product_owner)}{row("Business unit", form.business_unit)}{row("Region / site", [form.region, form.sites?.[0]].filter(Boolean).join(" · "))}{row("KPIs linked", String(links.length))}</div>
        <div className="rounded-2xl border border-border p-5">
          <div className="flex justify-between items-center mb-3"><div className="eyebrow">Financial value</div><ValueBadge kind={f.provenance === "Illustrative" ? "Illustrative" : "Estimated"} /></div>
          {c ? <div className="grid grid-cols-2 gap-4">
            {[["Annual hours", num(c.hours)], ["Gross benefit", money(c.gross)], ["Net annual", money(c.net)], ["First-year ROI", c.roi === null ? "—" : `${num(c.roi)}%`], ["Payback", c.payback === null ? "—" : `${c.payback.toFixed(1)} mo`], ["3-year value", money(c.threeYear)]].map(([l, v]) => <div key={l}><div className="eyebrow text-[10px]">{l}</div><div className="num text-xl">{v}</div></div>)}
          </div> : <p className="text-sm text-muted-foreground">No financial assumptions yet — will show as Pending Validation.</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {ACTIONS.map(([a, l, Icon, v]) => (
          <Button key={a} variant={v === "primary" ? "default" : "outline"} onClick={() => transition(a)} data-testid={`intake-action-${a}`} className={v === "primary" ? "bg-[#FF5A00] hover:bg-[#E04F00] text-white" : ""}><Icon className="h-4 w-4 mr-2" />{l}</Button>
        ))}
      </div>
      {hist.length > 0 && <div><div className="eyebrow mb-2">Workflow history</div>{[...hist].reverse().map((h) => <div key={h.id} className="text-xs text-muted-foreground py-1">{date(h.at)} {new Date(h.at).toLocaleTimeString()} · {h.from_state || "—"} → <span className="text-foreground">{h.to_state}</span></div>)}</div>}
    </div>
  );
}
