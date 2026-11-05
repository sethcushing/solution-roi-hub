import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Layers, Code2, Server, Workflow, Sparkles, DollarSign, BadgeCheck, Clock, Percent, Building2, Factory, FileDown, Presentation, Plus, LineChart as LineIcon, ArrowRight } from "lucide-react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { usePortfolio } from "@/lib/api";
import { derive } from "@/lib/derive";
import { money, num, date } from "@/lib/format";
import { exportExecutivePDF } from "@/lib/exporters";
import { Glass, PageHeader, StatCard, SectionTitle, EmptyState, PageSkeleton, ValueBadge, ProvenanceBadge } from "@/components/common";
import { Donut, BarList, tooltipStyle } from "@/components/charts";
import SolutionCard from "@/components/SolutionCard";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const bucket = (timeline, mode) => {
  if (mode === "monthly") return timeline;
  const out = {};
  timeline.forEach((t) => {
    const [y, m] = t.period.split("-");
    const k = mode === "annual" ? y : `${y} Q${Math.ceil(Number(m) / 3)}`;
    const o = (out[k] ||= { period: k, estimated: 0, validated: 0, realized: 0, implementation: 0, net: 0, cumulative_realized: 0 });
    ["estimated", "validated", "realized", "implementation", "net"].forEach((f) => { o[f] += t[f]; });
    o.cumulative_realized = t.cumulative_realized;
  });
  return Object.values(out);
};

function FinancialChart({ timeline }) {
  const [mode, setMode] = useState("quarterly");
  const data = bucket(timeline, mode);
  const nav = useNavigate();
  return (
    <Glass className="p-6" data-testid="financial-performance-chart">
      <SectionTitle title="Portfolio financial performance" hint="From dated benefit records and launch-dated implementation costs. Illustrative scenarios excluded."
        right={<Tabs value={mode} onValueChange={setMode}><TabsList className="h-8">{["monthly", "quarterly", "annual"].map((m) => <TabsTrigger key={m} value={m} className="text-xs capitalize" data-testid={`chart-period-${m}`}>{m}</TabsTrigger>)}</TabsList></Tabs>} />
      {data.length ? (
        <div className="h-80">
          <ResponsiveContainer>
            <ComposedChart data={data}>
              <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="period" tickLine={false} axisLine={false} />
              <YAxis tickFormatter={(v) => money(v)} tickLine={false} axisLine={false} width={64} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => money(v, false)} />
              <Legend />
              <Bar dataKey="estimated" name="Estimated" fill="#38BDF8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="validated" name="Validated" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              <Bar dataKey="implementation" name="Implementation cost" fill="#747981" radius={[4, 4, 0, 0]} />
              <Line dataKey="net" name="Net benefit" stroke="#FF5A00" strokeWidth={2} dot={false} />
              <Line dataKey="cumulative_realized" name="Cumulative realized" stroke="#10B981" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState icon={LineIcon} title="No dated financial records yet" description="Every seeded financial value is Pending Validation. Add dated benefit records (estimated, validated, realized) to plot portfolio performance over time."
          action={<Button variant="outline" onClick={() => nav("/roi")} data-testid="chart-empty-cta">Open Value & ROI Intelligence</Button>} />
      )}
    </Glass>
  );
}

const DIMS = [["area", "Area"], ["category", "Category"], ["lifecycle", "Lifecycle"], ["business_unit", "Business unit"], ["region", "Region"], ["function", "Function"], ["technology", "Technology"]];
function Distribution({ dist }) {
  const [dim, setDim] = useState("area");
  return (
    <Glass className="p-6" data-testid="portfolio-distribution">
      <SectionTitle title="Portfolio distribution" />
      <div className="flex flex-wrap gap-1.5 mb-5">
        {DIMS.map(([k, l]) => (
          <button key={k} onClick={() => setDim(k)} data-testid={`dist-${k}`} className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${dim === k ? "border-[#FF5A00]/50 text-[#FF5A00] bg-[#FF5A00]/10" : "border-border text-muted-foreground hover:text-foreground"}`}>{l}</button>
        ))}
      </div>
      <div className="grid sm:grid-cols-[200px_1fr] gap-6 items-center">
        <Donut data={dist[dim]} height={200} />
        <BarList data={dist[dim].slice(0, 8)} testid="distribution-list" />
      </div>
    </Glass>
  );
}

const InsightList = ({ title, items, render, empty }) => (
  <div className="py-4 border-b border-border/60 last:border-0">
    <div className="flex justify-between items-center mb-2"><div className="eyebrow">{title}</div><span className="num text-xs text-muted-foreground">{items.length}</span></div>
    {items.length ? <div className="space-y-1">{items.slice(0, 4).map(render)}</div> : <div className="text-xs text-muted-foreground italic">{empty}</div>}
  </div>
);
const SolLink = ({ id, children, testid }) => <Link to={`/solutions/${id}`} data-testid={testid} className="flex items-center justify-between gap-2 text-sm rounded-lg px-2 py-1 -mx-2 hover:bg-foreground/5"><span className="truncate">{children}</span><ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground" /></Link>;

function Insights({ ins }) {
  return (
    <Glass className="p-6" data-testid="executive-insights">
      <SectionTitle title="Executive insights" hint="Rule-based, calculated from portfolio data" />
      <InsightList title="Highest-value solutions" items={ins.highest_value} empty="No solutions with financial estimates yet" render={(r) => <SolLink key={r.id} id={r.id}>{r.name} · {money(r.estimated)}</SolLink>} />
      <InsightList title="Recently deployed" items={ins.recently_deployed} empty="No deployments marked Live yet" render={(d) => <SolLink key={d.id} id={d.solution_id}>{d.solution_name} — {d.site}</SolLink>} />
      <InsightList title="Approaching launch (120 days)" items={ins.approaching_launch} empty="No target launch dates within 120 days" render={(s) => <SolLink key={s.id} id={s.id}>{s.name} · {date(s.target_launch_date)}</SolLink>} />
      <InsightList title="Awaiting approval" items={ins.awaiting_approval} empty="No intakes submitted for review" render={(s) => <SolLink key={s.id} id={s.id}>{s.name}</SolLink>} />
      <InsightList title="Opportunities to scale" items={ins.scale_opportunities} empty="No high-priority scale opportunities" render={(o) => <SolLink key={o.id} id={o.solution_id}>{o.solution_name}</SolLink>} />
      <InsightList title="Missing ROI or KPI data" items={[...new Map([...ins.missing_roi, ...ins.missing_kpi].map((s) => [s.id, s])).values()]} empty="All solutions have ROI and KPI data" render={(s) => <SolLink key={s.id} id={s.id}>{s.name}</SolLink>} />
    </Glass>
  );
}

export default function Overview() {
  const p = usePortfolio();
  const nav = useNavigate();
  const d = useMemo(() => derive(p), [p]);
  if (p.loading) return <PageSkeleton />;
  const { counts: c, financial: f, insights, distribution, timeline } = p.summary;
  const pending = <ProvenanceBadge value="Pending Validation" />;
  const featured = p.solutions.filter((s) => s.featured && ["Active", "Approved"].includes(s.workflow_state));
  const cards = [
    [Layers, "Total solutions", c.total, c.frameworks ? `${c.total - c.frameworks} applications + ${c.frameworks} design framework` : `${c.intake_pipeline} in intake pipeline`, true, "kpi-total-solutions"],
    [Code2, "In development", c.in_development, "Concept, development & pilot", false, "kpi-in-development"],
    [Server, "In production", c.in_production, `${c.validation_required} awaiting status validation`, false, "kpi-in-production"],
    [Workflow, "Process improvements", c.process_improvements, "Operating models & BPI", false, "kpi-process-improvements"],
    [Sparkles, "AI-enabled solutions", c.ai_enabled, "", false, "kpi-ai-enabled"],
    [DollarSign, "Est. annual savings", money(f.estimated), "", true, "kpi-estimated-savings", f.estimated ? <ValueBadge kind="Estimated" /> : pending],
    [BadgeCheck, "Validated annual savings", money(f.validated), "", false, "kpi-validated-savings", f.validated ? <ValueBadge kind="Validated" /> : pending],
    [Clock, "Est. annual hours saved", num(f.hours), `${c.with_financials} of ${c.total} solutions modeled`, false, "kpi-hours-saved"],
    [Percent, "Average ROI", f.avg_roi === null ? "—" : `${num(f.avg_roi)}%`, f.avg_roi === null ? "No ROI models yet" : "First-year, modeled solutions", false, "kpi-average-roi"],
    [Building2, "Business units supported", c.business_units, "", false, "kpi-business-units"],
    [Factory, "Plants / sites impacted", c.sites, "Sites & programs with deployments", false, "kpi-sites"],
  ];
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Executive overview" title={<>Solution portfolio, <span className="text-[#FF5A00]">at a glance.</span></>}
        description="Every figure below is calculated live from the portfolio database. Illustrative scenarios are never counted as savings."
        actions={<>
          <Button variant="outline" onClick={() => exportExecutivePDF(p.summary, p.solutions)} data-testid="export-executive-pdf-button"><FileDown className="h-4 w-4 mr-2" />Executive PDF</Button>
          <Button variant="outline" onClick={() => nav("/present")} data-testid="overview-present-button"><Presentation className="h-4 w-4 mr-2" />Present</Button>
          <Button onClick={() => nav("/intake")} className="bg-[#FF5A00] hover:bg-[#E04F00] text-white" data-testid="overview-new-intake-button"><Plus className="h-4 w-4 mr-2" />New intake</Button>
        </>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 2xl:grid-cols-6 gap-4">
        {cards.map(([icon, label, value, sub, accent, testid, badge], i) => <StatCard key={testid} i={i} icon={icon} label={label} value={value} sub={sub} accent={accent} testid={testid} badge={badge} />)}
      </div>
      <div className="grid xl:grid-cols-[1.6fr_1fr] gap-6">
        <FinancialChart timeline={timeline} />
        <Distribution dist={distribution} />
      </div>
      <div className="grid xl:grid-cols-[1fr_380px] gap-6">
        <div>
          <SectionTitle title="Featured solutions" right={<Link to="/portfolio" className="text-sm text-[#FF5A00] hover:underline" data-testid="view-portfolio-link">View full portfolio →</Link>} />
          <div className="grid md:grid-cols-2 gap-4">
            {featured.map((s) => <SolutionCard key={s.id} s={s} row={d.rowById[s.id]} phase={d.phase[s.lifecycle_status]} keyKpi={d.keyKpi(s)} footprint={d.footprint(s)} />)}
          </div>
        </div>
        <Insights ins={insights} />
      </div>
    </div>
  );
}
