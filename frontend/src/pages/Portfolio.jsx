import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { LayoutGrid, Table2, Search, SlidersHorizontal, Columns3, FileDown, Plus, ArrowUpDown, X, SearchX } from "lucide-react";
import { toast } from "sonner";
import { usePortfolio, patchSolution, refreshAll } from "@/lib/api";
import { derive } from "@/lib/derive";
import { money, date, owner, DEPLOY_ORDER } from "@/lib/format";
import { exportPortfolioCSV } from "@/lib/exporters";
import { Glass, PageHeader, PageSkeleton, EmptyState, StatusBadge, Chip } from "@/components/common";
import SolutionCard from "@/components/SolutionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const COLS = [
  ["code", "ID"], ["name", "Solution"], ["category", "Category"], ["lifecycle_status", "Status"], ["priority", "Priority"], ["business_unit", "Business unit"],
  ["region", "Region"], ["sponsor", "Business sponsor"], ["owner", "Owner"], ["ai", "AI"], ["maturity", "Deployment"], ["estimated", "Est. benefit"],
  ["workflow_state", "Workflow"], ["updated_at", "Updated"],
];
const DEFAULT_COLS = ["code", "name", "category", "lifecycle_status", "priority", "business_unit", "owner", "maturity", "estimated", "updated_at"];
const ALL = "__all";

function FilterSelect({ label, value, onChange, options, testid }) {
  return (
    <div>
      <div className="eyebrow mb-1">{label}</div>
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
        <SelectTrigger className="h-9" data-testid={testid}><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value={ALL}>All</SelectItem>{options.filter(Boolean).map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}

export default function Portfolio() {
  const p = usePortfolio();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [view, setView] = useState(() => localStorage.getItem("svh-view") || "card");
  const [q, setQ] = useState(params.get("q") || "");
  const [f, setF] = useState({});
  const [cols, setCols] = useState(DEFAULT_COLS);
  const [sort, setSort] = useState({ key: "code", dir: 1 });
  const d = useMemo(() => derive(p), [p]);
  const setView2 = (v) => { setView(v); localStorage.setItem("svh-view", v); };

  const val = (s, k) => ({ sponsor: s.owners?.business_sponsor, owner: owner(s), ai: s.ai_enabled ? "Yes" : "No", maturity: d.maturity(s), estimated: d.rowById[s.id]?.estimated || 0 }[k] ?? s[k] ?? "");
  const list = useMemo(() => {
    const term = q.toLowerCase();
    return p.solutions.filter((s) => {
      if (term && !JSON.stringify(s).toLowerCase().includes(term)) return false;
      if (f.area && s.portfolio_area !== f.area) return false;
      if (f.category && s.category !== f.category) return false;
      if (f.bu && s.business_unit !== f.bu) return false;
      if (f.region && s.region !== f.region) return false;
      if (f.site && !(s.sites || []).includes(f.site) && !(d.depsBy[s.id] || []).some((x) => x.site === f.site)) return false;
      if (f.status && s.lifecycle_status !== f.status) return false;
      if (f.workflow && s.workflow_state !== f.workflow) return false;
      if (f.ai && (f.ai === "Yes") !== !!s.ai_enabled) return false;
      if (f.maturity && d.maturity(s) !== f.maturity) return false;
      if (f.owner && !JSON.stringify(s.owners || {}).toLowerCase().includes(f.owner.toLowerCase())) return false;
      if (f.minValue && (d.rowById[s.id]?.estimated || 0) < Number(f.minValue)) return false;
      return true;
    }).sort((a, b) => { const x = val(a, sort.key), y = val(b, sort.key); return (x > y ? 1 : x < y ? -1 : 0) * sort.dir; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.solutions, q, f, sort, d]);

  if (p.loading) return <PageSkeleton />;
  const cfg = p.config;
  const sites = [...new Set([...(cfg.sites || []), ...p.deployments.map((x) => x.site)])];
  const activeFilters = Object.values(f).filter(Boolean).length;
  const quick = async (s, key, v) => { if (!v || v === s[key]) return; await patchSolution(s.id, { [key]: v }); toast.success("Saved"); refreshAll(); };

  const cell = (s, k) => {
    if (k === "lifecycle_status") return (
      <Select value={s.lifecycle_status || ""} onValueChange={(v) => quick(s, "lifecycle_status", v)}>
        <SelectTrigger onClick={(e) => e.stopPropagation()} className="h-8 border-0 bg-transparent px-0 w-auto gap-1" data-testid={`grid-status-${s.id}`}><StatusBadge status={s.lifecycle_status} phase={d.phase[s.lifecycle_status]} /></SelectTrigger>
        <SelectContent>{(cfg.lifecycle_statuses || []).map((x) => <SelectItem key={x.name} value={x.name}>{x.name}</SelectItem>)}</SelectContent>
      </Select>);
    if (k === "priority") return (
      <Select value={s.priority || ""} onValueChange={(v) => quick(s, "priority", v)}>
        <SelectTrigger onClick={(e) => e.stopPropagation()} className="h-8 w-28 text-xs bg-transparent" data-testid={`grid-priority-${s.id}`}><SelectValue placeholder="Set…" /></SelectTrigger>
        <SelectContent>{(cfg.priorities || []).map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
      </Select>);
    if (k === "estimated") return d.rowById[s.id]?.estimated ? <span className="num">{money(d.rowById[s.id].estimated)}</span> : <span className="text-xs text-pink-500">Pending</span>;
    if (k === "updated_at") return <span className="text-muted-foreground text-xs">{date(s.updated_at)}</span>;
    if (k === "code") return <span className="mono text-xs text-muted-foreground">{s.code}</span>;
    if (k === "name") return <span className="font-medium">{s.name}</span>;
    const v = val(s, k);
    return v ? <span className="text-sm">{v}</span> : <span className="text-xs text-muted-foreground/60">—</span>;
  };

  return (
    <div>
      <PageHeader eyebrow="Solution portfolio" title="Every solution, one source of truth" description={`${list.length} of ${p.solutions.length} records shown · includes intake drafts and submissions`}
        actions={<>
          <Button variant="outline" onClick={() => { exportPortfolioCSV(list, p.summary.rows); toast.success("Portfolio CSV exported"); }} data-testid="export-portfolio-csv-button"><FileDown className="h-4 w-4 mr-2" />Export CSV</Button>
          <Button onClick={() => nav("/intake")} className="bg-[#FF5A00] hover:bg-[#E04F00] text-white" data-testid="portfolio-new-solution-button"><Plus className="h-4 w-4 mr-2" />New solution</Button>
        </>} />
      <Glass className="p-3 mb-6 flex flex-wrap items-center gap-2 sticky top-20 z-20">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, owner, plant, KPI, technology…" className="pl-9 h-10 bg-background/40 border-0" data-testid="portfolio-search-input" />
        </div>
        <Popover>
          <PopoverTrigger asChild><Button variant="outline" className="h-10" data-testid="portfolio-filters-button"><SlidersHorizontal className="h-4 w-4 mr-2" />Filters{activeFilters > 0 && <span className="ml-2 h-5 min-w-5 px-1 rounded-full bg-[#FF5A00] text-white text-[11px] grid place-items-center">{activeFilters}</span>}</Button></PopoverTrigger>
          <PopoverContent align="end" className="w-[520px] max-w-[92vw] glass-strong grid grid-cols-2 gap-3" data-testid="portfolio-filters-panel">
            <FilterSelect label="Portfolio area" value={f.area} onChange={(v) => setF({ ...f, area: v })} options={cfg.portfolio_areas || []} testid="filter-area" />
            <FilterSelect label="Category" value={f.category} onChange={(v) => setF({ ...f, category: v })} options={cfg.categories || []} testid="filter-category" />
            <FilterSelect label="Business unit" value={f.bu} onChange={(v) => setF({ ...f, bu: v })} options={cfg.business_units || []} testid="filter-bu" />
            <FilterSelect label="Region" value={f.region} onChange={(v) => setF({ ...f, region: v })} options={cfg.regions || []} testid="filter-region" />
            <FilterSelect label="Site / plant" value={f.site} onChange={(v) => setF({ ...f, site: v })} options={sites} testid="filter-site" />
            <FilterSelect label="Lifecycle status" value={f.status} onChange={(v) => setF({ ...f, status: v })} options={(cfg.lifecycle_statuses || []).map((x) => x.name)} testid="filter-status" />
            <FilterSelect label="Workflow state" value={f.workflow} onChange={(v) => setF({ ...f, workflow: v })} options={["Draft", "Submitted for Review", "Returned for Clarification", "Approved", "Rejected", "Active"]} testid="filter-workflow" />
            <FilterSelect label="AI-enabled" value={f.ai} onChange={(v) => setF({ ...f, ai: v })} options={["Yes", "No"]} testid="filter-ai" />
            <FilterSelect label="Deployment maturity" value={f.maturity} onChange={(v) => setF({ ...f, maturity: v })} options={["None", ...DEPLOY_ORDER]} testid="filter-maturity" />
            <div><div className="eyebrow mb-1">Owner contains</div><Input className="h-9" value={f.owner || ""} onChange={(e) => setF({ ...f, owner: e.target.value })} data-testid="filter-owner" /></div>
            <div><div className="eyebrow mb-1">Min. est. benefit ($)</div><Input className="h-9" type="number" value={f.minValue || ""} onChange={(e) => setF({ ...f, minValue: e.target.value })} data-testid="filter-min-value" /></div>
            <Button variant="ghost" className="col-span-2" onClick={() => setF({})} data-testid="filter-clear-button"><X className="h-4 w-4 mr-2" />Clear all filters</Button>
          </PopoverContent>
        </Popover>
        {view === "grid" && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline" className="h-10" data-testid="portfolio-columns-button"><Columns3 className="h-4 w-4 mr-2" />Columns</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">{COLS.map(([k, l]) => <DropdownMenuCheckboxItem key={k} checked={cols.includes(k)} onCheckedChange={(on) => setCols(on ? COLS.map((c) => c[0]).filter((c) => cols.includes(c) || c === k) : cols.filter((c) => c !== k))} data-testid={`column-toggle-${k}`}>{l}</DropdownMenuCheckboxItem>)}</DropdownMenuContent>
          </DropdownMenu>
        )}
        <div className="flex rounded-xl border border-border p-1">
          {[["card", LayoutGrid], ["grid", Table2]].map(([v, Icon]) => (
            <button key={v} onClick={() => setView2(v)} data-testid={`view-toggle-${v}`} className={`h-8 px-3 rounded-lg flex items-center gap-1.5 text-xs transition-colors ${view === v ? "bg-[#FF5A00] text-white" : "text-muted-foreground hover:text-foreground"}`}><Icon className="h-4 w-4" />{v === "card" ? "Cards" : "Grid"}</button>
          ))}
        </div>
      </Glass>
      {!list.length ? (
        <Glass><EmptyState icon={SearchX} title="No solutions match" description="Try adjusting your search or filters." action={<Button variant="outline" onClick={() => { setQ(""); setF({}); }}>Reset</Button>} /></Glass>
      ) : view === "card" ? (
        <div className="space-y-10" data-testid="portfolio-card-view">
          {[...(cfg.portfolio_areas || []), ""].map((a) => ({ a, items: list.filter((s) => (a ? s.portfolio_area === a : !(cfg.portfolio_areas || []).includes(s.portfolio_area))) })).filter((g) => g.items.length).map(({ a, items }) => (
            <section key={a || "other"} data-testid={`portfolio-area-${(a || "other").split(" ")[0].toLowerCase()}`}>
              <div className="flex items-baseline gap-3 mb-4"><h2 className="text-lg font-semibold">{a || "Intake & other"}</h2><span className="num text-sm text-muted-foreground">{items.length}</span><div className="orange-line flex-1 opacity-40" /></div>
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                {items.map((s) => <SolutionCard key={s.id} s={s} row={d.rowById[s.id]} phase={d.phase[s.lifecycle_status]} keyKpi={d.keyKpi(s)} footprint={d.footprint(s)} />)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Glass className="overflow-x-auto scrollbar-thin" data-testid="portfolio-grid-view">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border">
              {COLS.filter(([k]) => cols.includes(k)).map(([k, l]) => (
                <th key={k} className="text-left px-4 py-3 whitespace-nowrap">
                  <button onClick={() => setSort({ key: k, dir: sort.key === k ? -sort.dir : 1 })} className={`eyebrow flex items-center gap-1 hover:text-foreground ${sort.key === k ? "text-[#FF5A00]" : ""}`} data-testid={`sort-${k}`}>{l}<ArrowUpDown className="h-3 w-3" /></button>
                </th>
              ))}
            </tr></thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id} onClick={() => nav(`/solutions/${s.id}`)} className="border-b border-border/50 hover:bg-foreground/[0.03] cursor-pointer transition-colors" data-testid={`grid-row-${s.id}`}>
                  {COLS.filter(([k]) => cols.includes(k)).map(([k]) => <td key={k} className="px-4 py-2.5 whitespace-nowrap max-w-[280px] truncate">{cell(s, k)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </Glass>
      )}
      {activeFilters > 0 && <div className="mt-4 flex flex-wrap gap-2">{Object.entries(f).filter(([, v]) => v).map(([k, v]) => <Chip key={k}>{k}: {v}</Chip>)}</div>}
    </div>
  );
}
