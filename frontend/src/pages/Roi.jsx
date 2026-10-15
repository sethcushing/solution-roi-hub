import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { DollarSign, BadgeCheck, Trophy, Wallet, Repeat, Scale, FileDown, Plus, Trash2, Calculator, Coins } from "lucide-react";
import { toast } from "sonner";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";
import { usePortfolio, useData, crud, refreshAll } from "@/lib/api";
import { money, num } from "@/lib/format";
import { compute } from "@/lib/roi";
import { exportFinancialCSV } from "@/lib/exporters";
import { Glass, PageHeader, StatCard, SectionTitle, PageSkeleton, EmptyState, ValueBadge, ProvenanceBadge } from "@/components/common";
import { tooltipStyle } from "@/components/charts";
import RoiCalculator from "@/components/RoiCalculator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const hist = (vals, edges, labels) => labels.map((l, i) => ({ name: l, value: vals.filter((v) => v >= edges[i] && v < edges[i + 1]).length }));

function MiniBars({ data, title, hint, testid }) {
  const has = data.some((d) => d.value);
  return (
    <Glass className="p-6" data-testid={testid}>
      <SectionTitle title={title} hint={hint} />
      {has ? <div className="h-52"><ResponsiveContainer><BarChart data={data}><CartesianGrid stroke="var(--chart-grid)" vertical={false} /><XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} /><Tooltip contentStyle={tooltipStyle} /><Bar dataKey="value" name="Solutions" fill="#FF5A00" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
        : <EmptyState icon={Calculator} title="No modeled solutions yet" description="Distribution appears once solutions have financial assumptions." />}
    </Glass>
  );
}

function Scenario({ sc, sols }) {
  const [inputs, setInputs] = useState(sc.inputs);
  const [name, setName] = useState(sc.name);
  const dirty = useRef(false);
  useEffect(() => { setInputs(sc.inputs); setName(sc.name); }, [sc.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!dirty.current) return undefined;
    const t = setTimeout(() => { dirty.current = false; crud.update("scenarios", sc.id, { inputs, name }).then(() => { toast.success("Scenario saved"); refreshAll(); }); }, 900);
    return () => clearTimeout(t);
  }, [inputs, name, sc.id]);
  const sol = sols.find((s) => s.id === sc.solution_id);
  const c = compute(inputs);
  return (
    <div data-testid={`scenario-${sc.id}`}>
      <div className="rounded-xl border border-fuchsia-400/30 bg-fuchsia-400/10 text-fuchsia-400 px-4 py-2.5 text-sm font-medium mb-4" data-testid="illustrative-label">{sc.label || "Illustrative Scenario — Not Validated Financial Savings"}</div>
      <div className="flex flex-wrap gap-3 items-center mb-4">
        <Input value={name} onChange={(e) => { dirty.current = true; setName(e.target.value); }} className="max-w-md h-10 font-medium" data-testid="scenario-name-input" />
        {sol && <Link to={`/solutions/${sol.id}`} className="text-sm text-[#FF5A00]">{sol.code} · {sol.name} →</Link>}
      </div>
      <RoiCalculator value={inputs} onChange={(v) => { dirty.current = true; setInputs(v); }} prefix="scenario" />
      <p className="text-xs text-muted-foreground mt-4 mono" data-testid="scenario-formula">{num(inputs.users_impacted)} users × {num(inputs.time_saved_minutes / 60, 2)} h × {num(inputs.occurrences)}/{inputs.occurrence_period} × {inputs.working_weeks} wks = {num(c.hours)} h · × ${inputs.hourly_rate} = {money(c.labor, false)} illustrative annual labor value</p>
      {sc.notes && <p className="text-xs text-muted-foreground mt-2">{sc.notes}</p>}
    </div>
  );
}

function Scenarios({ sols, cfg }) {
  const { data: scen = [] } = useData("/c/scenarios");
  const [sel, setSel] = useState(null);
  const [newSol, setNewSol] = useState("");
  const cur = scen.find((x) => x.id === sel) || scen[0];
  const add = async () => {
    const s = await crud.create("scenarios", { solution_id: newSol, name: "New illustrative scenario", label: "Illustrative Scenario — Not Validated Financial Savings",
      inputs: { users_impacted: 10, time_saved_minutes: 30, occurrences: 1, occurrence_period: "week", ...(cfg.financial_defaults || {}) } });
    setSel(s.id); setNewSol(""); refreshAll(); toast.success("Scenario created");
  };
  const del = async (id) => { await crud.remove("scenarios", id); setSel(null); refreshAll(); toast.success("Scenario deleted"); };
  return (
    <Glass className="p-6" data-testid="scenario-workspace">
      <SectionTitle title="Illustrative ROI scenarios" hint="Editable demonstrations of the financial engine. Stored separately and excluded from all validated and realized totals." />
      <div className="grid lg:grid-cols-[280px_1fr] gap-6">
        <div className="space-y-2">
          {scen.map((x) => (
            <div key={x.id} className={`flex items-center gap-2 rounded-xl border p-3 cursor-pointer transition-colors ${cur?.id === x.id ? "border-fuchsia-400/50 bg-fuchsia-400/5" : "border-border hover:bg-foreground/5"}`} onClick={() => setSel(x.id)} data-testid={`scenario-item-${x.id}`}>
              <div className="flex-1 min-w-0"><div className="text-sm truncate">{x.name}</div><div className="num text-xs text-fuchsia-400">{money(compute(x.inputs).gross)} illustrative</div></div>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); del(x.id); }} data-testid={`scenario-delete-${x.id}`}><Trash2 className="h-3.5 w-3.5" /></Button>
            </div>
          ))}
          <div className="pt-2 space-y-2">
            <Select value={newSol} onValueChange={setNewSol}><SelectTrigger className="h-9 text-xs" data-testid="new-scenario-solution"><SelectValue placeholder="Solution for new scenario…" /></SelectTrigger>
              <SelectContent>{sols.map((s) => <SelectItem key={s.id} value={s.id}>{s.code} · {s.name}</SelectItem>)}</SelectContent></Select>
            <Button size="sm" variant="outline" className="w-full" disabled={!newSol} onClick={add} data-testid="add-scenario-button"><Plus className="h-4 w-4 mr-1" />New scenario</Button>
          </div>
        </div>
        {cur ? <Scenario sc={cur} sols={sols} /> : <EmptyState icon={Calculator} title="No scenarios" />}
      </div>
    </Glass>
  );
}

export default function Roi() {
  const p = usePortfolio();
  const { data: bens = [] } = useData("/c/benefits");
  if (p.loading) return <PageSkeleton />;
  const { financial: f, rows, counts } = p.summary;
  const modeled = rows.filter((r) => r.has_financials);
  const roiDist = hist(modeled.map((r) => r.roi ?? -Infinity), [-Infinity, 0, 100, 300, 1000, Infinity], ["<0%", "0–100%", "100–300%", "300–1000%", ">1000%"]);
  const payDist = hist(modeled.map((r) => r.payback_months ?? Infinity), [0, 3, 6, 12, 24, Infinity], ["<3 mo", "3–6", "6–12", "12–24", ">24 mo"]);
  const top = [...rows].filter((r) => r.estimated || r.validated || r.realized).sort((a, b) => b.realized - a.realized || b.validated - a.validated || b.estimated - a.estimated);
  const byCat = Object.values(bens.reduce((acc, b) => { const o = (acc[b.category] ||= { name: b.category, estimated: 0, validated: 0, realized: 0 }); o.estimated += +b.estimated_value || 0; o.validated += +b.validated_value || 0; o.realized += +b.realized_value || 0; return acc; }, {}));
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Value & ROI intelligence" title="Defensible value, clearly labeled" description="Estimated, validated and realized benefits are tracked separately. Revenue visibility, cash acceleration and risk identification are never counted as direct savings unless defensibly monetized."
        actions={<Button variant="outline" onClick={() => { exportFinancialCSV(rows); toast.success("Financial summary exported"); }} data-testid="export-financial-csv-button"><FileDown className="h-4 w-4 mr-2" />Financial CSV</Button>} />
      <div className="grid grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4">
        <StatCard i={0} icon={DollarSign} label="Total estimated annual" value={money(f.estimated)} accent badge={<ValueBadge kind="Estimated" />} testid="roi-total-estimated" />
        <StatCard i={1} icon={BadgeCheck} label="Total validated annual" value={money(f.validated)} badge={<ValueBadge kind="Validated" />} testid="roi-total-validated" />
        <StatCard i={2} icon={Trophy} label="Total realized" value={money(f.realized)} badge={<ValueBadge kind="Realized" />} testid="roi-total-realized" />
        <StatCard i={3} icon={Wallet} label="Implementation investment" value={money(f.implementation)} testid="roi-total-implementation" />
        <StatCard i={4} icon={Repeat} label="Ongoing annual cost" value={money(f.ongoing)} testid="roi-total-ongoing" />
        <StatCard i={5} icon={Scale} label="Net annual benefit" value={money(f.net_annual)} sub={`${counts.with_financials} of ${counts.total} modeled`} testid="roi-net-annual" />
      </div>
      {f.non_direct > 0 && <div className="text-xs text-muted-foreground">Non-direct value tracked separately (not savings): <span className="num text-foreground">{money(f.non_direct)}</span></div>}
      <div className="grid lg:grid-cols-2 gap-6">
        <MiniBars data={roiDist} title="ROI distribution" hint="First-year ROI across modeled solutions" testid="roi-distribution" />
        <MiniBars data={payDist} title="Payback distribution" hint="Months to recover implementation cost" testid="payback-distribution" />
      </div>
      <div className="grid xl:grid-cols-[1.4fr_1fr] gap-6">
        <Glass className="p-6" data-testid="top-value-solutions">
          <SectionTitle title="Top value-generating solutions" hint="Click to drill into a solution" />
          {!top.length ? <EmptyState icon={Coins} title="No financial values captured yet" description={`All ${rows.length} solutions are Pending Validation. Open a solution's Financial Impact tab to model assumptions or record benefits.`} /> : (
            <table className="w-full text-sm"><thead><tr className="text-left border-b border-border">{["Solution", "Estimated", "Validated", "Realized", "ROI", "Basis"].map((h) => <th key={h} className="eyebrow py-2 pr-3">{h}</th>)}</tr></thead>
              <tbody>{top.slice(0, 10).map((r) => (
                <tr key={r.id} className="border-b border-border/50 hover:bg-foreground/[0.03]"><td className="py-2 pr-3"><Link to={`/solutions/${r.id}`} className="hover:text-[#FF5A00]" data-testid={`top-value-link-${r.id}`}>{r.name}</Link></td>
                  <td className="num text-sky-400 pr-3">{money(r.estimated)}</td><td className="num text-amber-500 pr-3">{money(r.validated)}</td><td className="num text-emerald-500 pr-3">{money(r.realized)}</td>
                  <td className="num pr-3">{r.roi === null ? "—" : `${num(r.roi)}%`}</td><td><ProvenanceBadge value={r.financial_provenance} /></td></tr>))}</tbody></table>
          )}
        </Glass>
        <Glass className="p-6" data-testid="benefits-by-category">
          <SectionTitle title="Benefits by value category" />
          {!byCat.length ? <EmptyState icon={Coins} title="No benefit records" /> : (
            <div className="h-72"><ResponsiveContainer><BarChart data={byCat} layout="vertical"><CartesianGrid stroke="var(--chart-grid)" horizontal={false} /><XAxis type="number" tickFormatter={(v) => money(v)} tickLine={false} axisLine={false} /><YAxis type="category" dataKey="name" width={130} tickLine={false} axisLine={false} /><Tooltip contentStyle={tooltipStyle} formatter={(v) => money(v, false)} />
              <Bar dataKey="estimated" name="Estimated" fill="#38BDF8" radius={[0, 4, 4, 0]} /><Bar dataKey="validated" name="Validated" fill="#F59E0B" radius={[0, 4, 4, 0]} /><Bar dataKey="realized" name="Realized" fill="#10B981" radius={[0, 4, 4, 0]}>{byCat.map((_, i) => <Cell key={i} />)}</Bar></BarChart></ResponsiveContainer></div>
          )}
        </Glass>
      </div>
      <Scenarios sols={p.solutions} cfg={p.config} />
    </div>
  );
}
