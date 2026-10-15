import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, X, Download, Upload, LogOut, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { api, useData, refreshAll, errMsg } from "@/lib/api";
import { useApp } from "@/lib/app-context";
import { Glass, PageHeader, SectionTitle, PageSkeleton } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const LISTS = [["business_units", "Business units"], ["sites", "Sites & plants"], ["programs", "Programs"], ["regions", "Regions"], ["functions", "Business functions"],
  ["categories", "Solution categories"], ["priorities", "Priorities"], ["value_categories", "Value categories"], ["deployment_statuses", "Deployment statuses"], ["kpi_categories", "KPI categories"]];
const put = async (key, items) => { try { await api.put(`/config/${key}`, { items }); toast.success("Configuration saved"); refreshAll(); } catch (e) { toast.error(errMsg(e)); } };

function ListEditor({ k, label, items = [] }) {
  const [v, setV] = useState("");
  const add = () => { if (v.trim() && !items.includes(v.trim())) { put(k, [...items, v.trim()]); setV(""); } };
  return (
    <Glass className="p-5" data-testid={`config-${k}`}>
      <SectionTitle title={label} hint={`${items.length} values`} />
      <div className="flex flex-wrap gap-2 mb-3">{items.map((x) => (
        <span key={x} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs">{x}<button onClick={() => put(k, items.filter((i) => i !== x))} className="hover:text-red-500" data-testid={`config-${k}-remove-${x}`}><X className="h-3 w-3" /></button></span>
      ))}</div>
      <div className="flex gap-2"><Input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder={`Add ${label.toLowerCase()}…`} className="h-9" data-testid={`config-${k}-input`} />
        <Button size="sm" onClick={add} variant="outline" data-testid={`config-${k}-add`}><Plus className="h-4 w-4" /></Button></div>
    </Glass>
  );
}

function Lifecycle({ items = [] }) {
  const [name, setName] = useState("");
  const [phase, setPhase] = useState("development");
  const phases = ["concept", "development", "pilot", "production", "validation", "transferred", "retired"];
  return (
    <Glass className="p-5" data-testid="config-lifecycle">
      <SectionTitle title="Lifecycle statuses" hint="Phase drives the 'in development' and 'in production' counts" />
      <div className="space-y-2 mb-3">{items.map((x, i) => (
        <div key={x.name} className="flex items-center gap-2">
          <span className="flex-1 text-sm">{x.name}</span>
          <Select value={x.phase} onValueChange={(p) => put("lifecycle_statuses", items.map((y, j) => (j === i ? { ...y, phase: p } : y)))}><SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger><SelectContent>{phases.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select>
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => put("lifecycle_statuses", items.filter((_, j) => j !== i))}><X className="h-3.5 w-3.5" /></Button>
        </div>))}</div>
      <div className="flex gap-2"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="New status…" className="h-9" data-testid="config-lifecycle-input" />
        <Select value={phase} onValueChange={setPhase}><SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger><SelectContent>{phases.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select>
        <Button size="sm" variant="outline" onClick={() => { if (name.trim()) { put("lifecycle_statuses", [...items, { name: name.trim(), phase }]); setName(""); } }} data-testid="config-lifecycle-add"><Plus className="h-4 w-4" /></Button></div>
    </Glass>
  );
}

function Financial({ defaults = {}, rates = [] }) {
  const [d, setD] = useState(defaults);
  const [r, setR] = useState(rates);
  const F = [["hourly_rate", "Default loaded hourly rate ($)"], ["working_weeks", "Working weeks / year"], ["adoption_pct", "Default adoption (%)"], ["first_year_realization_pct", "First-year realization (%)"], ["growth_pct", "Annual growth (%)"]];
  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <Glass className="p-5" data-testid="config-financial-defaults">
        <SectionTitle title="Financial assumption defaults" hint="Pre-fill new intakes and ROI calculators" />
        <div className="grid sm:grid-cols-2 gap-3">{F.map(([k, l]) => <div key={k}><label className="text-xs text-muted-foreground">{l}</label><Input type="number" value={d[k] ?? ""} onChange={(e) => setD({ ...d, [k]: Number(e.target.value) })} className="h-9 mt-1" data-testid={`config-default-${k}`} /></div>)}</div>
        <Button className="mt-4 bg-[#FF5A00] hover:bg-[#E04F00] text-white" onClick={() => put("financial_defaults", d)} data-testid="config-defaults-save">Save defaults</Button>
      </Glass>
      <Glass className="p-5" data-testid="config-labor-rates">
        <SectionTitle title="Loaded labor rates" hint="Reference rates by role or region" />
        <div className="space-y-2">{r.map((x, i) => (
          <div key={i} className="flex gap-2"><Input value={x.name} onChange={(e) => setR(r.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)))} className="h-9" />
            <Input type="number" value={x.rate} onChange={(e) => setR(r.map((y, j) => (j === i ? { ...y, rate: Number(e.target.value) } : y)))} className="h-9 w-28" />
            <Button size="icon" variant="ghost" onClick={() => setR(r.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button></div>))}</div>
        <div className="flex gap-2 mt-4"><Button variant="outline" size="sm" onClick={() => setR([...r, { name: "New rate", rate: 0 }])} data-testid="config-rate-add"><Plus className="h-4 w-4 mr-1" />Add rate</Button>
          <Button size="sm" className="bg-[#FF5A00] hover:bg-[#E04F00] text-white" onClick={() => put("labor_rates", r)} data-testid="config-rates-save">Save rates</Button></div>
      </Glass>
    </div>
  );
}

function Data() {
  const ref = useRef(null);
  const exp = async () => {
    const { data } = await api.get("/backup");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = `vertiv-svh-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    toast.success("Backup downloaded");
  };
  const imp = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!window.confirm("Restoring replaces all current data with the backup. Continue?")) return;
    try { await api.post("/restore", JSON.parse(await file.text())); toast.success("Backup restored"); refreshAll(); } catch (err) { toast.error(errMsg(err)); }
    e.target.value = "";
  };
  return (
    <Glass className="p-6 max-w-2xl" data-testid="config-data">
      <SectionTitle title="Backup & restore" hint="Full JSON export of solutions, KPIs, deployments, benefits, scenarios, opportunities, updates and configuration" />
      <div className="flex flex-wrap gap-2">
        <Button onClick={exp} className="bg-[#FF5A00] hover:bg-[#E04F00] text-white" data-testid="backup-export-button"><Download className="h-4 w-4 mr-2" />Export backup</Button>
        <Button variant="outline" onClick={() => ref.current?.click()} data-testid="backup-import-button"><Upload className="h-4 w-4 mr-2" />Import backup</Button>
        <input ref={ref} type="file" accept="application/json" className="hidden" onChange={imp} data-testid="backup-import-input" />
      </div>
    </Glass>
  );
}

export default function Settings() {
  const { data: cfg } = useData("/config");
  const { logout, theme, toggleTheme } = useApp();
  if (!cfg) return <PageSkeleton />;
  return (
    <div>
      <PageHeader eyebrow="Settings" title="Configuration" description="Editable reference data for the shared-access MVP."
        actions={<><Button variant="outline" onClick={toggleTheme} data-testid="settings-theme-button">{theme === "dark" ? <Sun className="h-4 w-4 mr-2" /> : <Moon className="h-4 w-4 mr-2" />}{theme === "dark" ? "Light mode" : "Dark mode"}</Button>
          <Button variant="outline" onClick={logout} data-testid="settings-logout-button"><LogOut className="h-4 w-4 mr-2" />Log out</Button></>} />
      <Tabs defaultValue="lists">
        <TabsList className="mb-6"><TabsTrigger value="lists" data-testid="settings-tab-lists">Reference lists</TabsTrigger><TabsTrigger value="lifecycle" data-testid="settings-tab-lifecycle">Lifecycle</TabsTrigger><TabsTrigger value="financial" data-testid="settings-tab-financial">Financial</TabsTrigger><TabsTrigger value="data" data-testid="settings-tab-data">Data</TabsTrigger></TabsList>
        <TabsContent value="lists"><div className="grid md:grid-cols-2 gap-4">{LISTS.map(([k, l]) => <ListEditor key={k} k={k} label={l} items={cfg[k]} />)}
          <Glass className="p-5"><SectionTitle title="KPI definitions" hint="Managed in the KPI Performance center" /><Link to="/kpis" className="text-sm text-[#FF5A00]" data-testid="settings-kpi-link">Open KPI library →</Link></Glass></div></TabsContent>
        <TabsContent value="lifecycle"><Lifecycle items={cfg.lifecycle_statuses} /></TabsContent>
        <TabsContent value="financial"><Financial defaults={cfg.financial_defaults} rates={cfg.labor_rates} /></TabsContent>
        <TabsContent value="data"><Data /></TabsContent>
      </Tabs>
    </div>
  );
}
