import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FileDown, Trash2, Sparkles, ArrowLeft, GitBranch, PencilLine } from "lucide-react";
import { toast } from "sonner";
import { api, useData, patchSolution, refreshAll, errMsg } from "@/lib/api";
import { money, setPath, owner, date } from "@/lib/format";
import { exportSolutionPDF } from "@/lib/exporters";
import { Glass, StatusBadge, Chip, PageSkeleton, ValueBadge, ProvenanceBadge, EmptyState } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { OverviewTab, KpiTab, FinancialTab, OwnershipTab, DeploymentTab, TechTab, ActivityTab } from "./DetailTabs";

const TABS = [["overview", "Overview"], ["kpis", "KPIs & Outcomes"], ["financial", "Financial Impact"], ["ownership", "Ownership & Stakeholders"], ["deployment", "Deployment & Adoption"], ["technical", "Technical Architecture"], ["activity", "Activity & Updates"]];
const ACTIONS = [["save_draft", "Move to Draft"], ["submit", "Submit for Review"], ["approve", "Approve"], ["return", "Return for Clarification"], ["reject", "Reject"], ["activate", "Convert to Active Solution"]];

const Meta = ({ label, children }) => <div className="min-w-0"><div className="eyebrow text-[10px]">{label}</div><div className="text-sm mt-1 line-clamp-2 break-words" title={typeof children === "string" ? children : undefined}>{children}</div></div>;

export default function SolutionDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data: s, error, mutate } = useData(`/solutions/${id}`);
  const { data: cfg = {} } = useData("/config");
  const { data: sum } = useData("/analytics/summary");
  const [confirm, setConfirm] = useState(false);
  if (error) return <Glass><EmptyState title="Solution not found" action={<Button onClick={() => nav("/portfolio")}>Back to portfolio</Button>} /></Glass>;
  if (!s) return <PageSkeleton />;
  const row = sum?.rows?.find((r) => r.id === id);
  const phase = Object.fromEntries((cfg.lifecycle_statuses || []).map((x) => [x.name, x.phase]));
  const save = async (key, v) => {
    try { const d = await patchSolution(id, setPath(s, key, v)); mutate(d, false); toast.success("Saved"); refreshAll(); } catch (e) { toast.error(errMsg(e)); }
  };
  const transition = async (action) => { const { data } = await api.post(`/solutions/${id}/transition`, { action }); mutate(data, false); toast.success(`Workflow state: ${data.workflow_state}`); refreshAll(); };
  const pdf = async () => {
    const [links, kpis, deployments, benefits] = await Promise.all([`/c/solution_kpis?solution_id=${id}`, "/c/kpis", `/c/deployments?solution_id=${id}`, `/c/benefits?solution_id=${id}`].map((u) => api.get(u).then((r) => r.data)));
    exportSolutionPDF(s, { links, kpis, deployments, benefits });
    toast.success("Solution PDF exported");
  };
  const del = async () => { await api.delete(`/solutions/${id}`); toast.success("Solution deleted"); refreshAll(); nav("/portfolio"); };
  const launch = s.actual_launch_date ? `Launched ${date(s.actual_launch_date)}` : s.target_launch_date ? `Target ${date(s.target_launch_date)}` : "Not scheduled";

  return (
    <div className="space-y-6">
      <button onClick={() => nav(-1)} className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1" data-testid="detail-back-button"><ArrowLeft className="h-4 w-4" />Back</button>
      <Glass className="p-6 md:p-8 relative overflow-hidden" data-testid="solution-hero">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#FF5A00]/15 blur-3xl" />
        <div className="relative flex flex-col lg:flex-row gap-6 justify-between">
          <div className="max-w-3xl min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-3 min-w-0">
              <Chip><span className="mono">{s.code}</span></Chip><Chip>{s.category || "Uncategorized"}</Chip>
              {s.domain && <Chip>{s.domain}</Chip>}{s.ai_enabled && <Chip className="text-[#FF5A00] border-[#FF5A00]/30"><Sparkles className="h-3 w-3" />AI-enabled</Chip>}
              {s.solution_type === "Operating Model" && <Chip>Operating model (not an application)</Chip>}
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold" data-testid="solution-title">{s.name}</h1>
            <p className="text-muted-foreground mt-3">{s.short_description}</p>
          </div>
          <div className="flex lg:flex-col gap-2 items-start lg:items-end shrink-0">
            <div className="flex gap-2">
              <Button variant="outline" onClick={pdf} data-testid="export-solution-pdf-button"><FileDown className="h-4 w-4 mr-2" />PDF</Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="outline" data-testid="workflow-actions-button"><GitBranch className="h-4 w-4 mr-2" />{s.workflow_state}</Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">{ACTIONS.map(([a, l]) => <DropdownMenuItem key={a} onClick={() => transition(a)} data-testid={`workflow-action-${a}`}>{l}</DropdownMenuItem>)}</DropdownMenuContent>
              </DropdownMenu>
              {s.workflow_state !== "Active" && <Button variant="outline" size="icon" onClick={() => nav(`/intake?id=${id}`)} data-testid="open-in-intake-button"><PencilLine className="h-4 w-4" /></Button>}
              <Button variant="outline" size="icon" onClick={() => setConfirm(true)} data-testid="delete-solution-button"><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        </div>
        <div className="relative grid grid-cols-2 md:grid-cols-4 2xl:grid-cols-7 gap-5 mt-8 pt-6 border-t border-border/60">
          <div className="min-w-0"><div className="eyebrow text-[10px] mb-1">Lifecycle</div>
            <Select value={s.lifecycle_status || ""} onValueChange={(v) => { if (v && v !== s.lifecycle_status) save("lifecycle_status", v); }}>
              <SelectTrigger className="h-8 w-auto max-w-full border-0 bg-transparent px-0 gap-1 [&>span]:min-w-0" data-testid="hero-status-select"><StatusBadge status={s.lifecycle_status} phase={phase[s.lifecycle_status]} /></SelectTrigger>
              <SelectContent>{(cfg.lifecycle_statuses || []).map((x) => <SelectItem key={x.name} value={x.name}>{x.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <Meta label="Business unit">{s.business_unit || <span className="italic text-muted-foreground">Pending</span>}</Meta>
          <Meta label="Business sponsor">{s.owners?.business_sponsor || <span className="italic text-muted-foreground">Pending</span>}</Meta>
          <Meta label="Solution owner">{owner(s) || <span className="italic text-muted-foreground">Pending</span>}</Meta>
          <Meta label="Launch status">{launch}</Meta>
          <Meta label="Workflow">{s.workflow_state}</Meta>
          <div className="min-w-0"><div className="eyebrow text-[10px]">Est. annual value</div>
            <div className="mt-1 flex flex-wrap items-center gap-2" data-testid="hero-estimated-value">{row?.estimated > 0 ? <><span className="num text-xl font-semibold text-[#FF5A00]">{money(row.estimated)}</span><ValueBadge kind="Estimated" /></> : <ProvenanceBadge value="Pending Validation" />}</div>
          </div>
        </div>
      </Glass>
      <Tabs defaultValue="overview">
        <TabsList className="h-auto flex-wrap justify-start bg-transparent gap-1 p-0">
          {TABS.map(([v, l]) => <TabsTrigger key={v} value={v} data-testid={`detail-tab-${v}`} className="rounded-full border border-border data-[state=active]:border-[#FF5A00]/50 data-[state=active]:bg-[#FF5A00]/10 data-[state=active]:text-[#FF5A00] px-4 py-1.5">{l}</TabsTrigger>)}
        </TabsList>
        <div className="mt-6">
          <TabsContent value="overview"><OverviewTab s={s} save={save} cfg={cfg} /></TabsContent>
          <TabsContent value="kpis"><KpiTab s={s} cfg={cfg} /></TabsContent>
          <TabsContent value="financial"><FinancialTab s={s} save={save} cfg={cfg} row={row} /></TabsContent>
          <TabsContent value="ownership"><OwnershipTab s={s} save={save} /></TabsContent>
          <TabsContent value="deployment"><DeploymentTab s={s} save={save} cfg={cfg} /></TabsContent>
          <TabsContent value="technical"><TechTab s={s} save={save} /></TabsContent>
          <TabsContent value="activity"><ActivityTab s={s} /></TabsContent>
        </div>
      </Tabs>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Delete {s.name}?</AlertDialogTitle><AlertDialogDescription>This removes the solution and its KPIs links, deployments, benefits, scenarios and updates. Export a backup first if unsure.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel data-testid="delete-cancel">Cancel</AlertDialogCancel><AlertDialogAction onClick={del} className="bg-red-600 hover:bg-red-700" data-testid="delete-confirm">Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
