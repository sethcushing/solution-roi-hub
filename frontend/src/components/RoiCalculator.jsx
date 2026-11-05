import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { compute } from "@/lib/roi";
import { money, num } from "@/lib/format";
import { tooltipStyle } from "./charts";
import { More } from "./common";

const INPUTS = [
  ["users_impacted", "People impacted"],
  ["time_saved_minutes", "Minutes saved each time"],
  ["occurrences", "How often"],
  ["occurrence_period", "Per", "select"],
  ["hourly_rate", "Hourly labor cost ($)"],
  ["implementation_cost", "Build cost ($)"],
  ["annual_maintenance_cost", "Yearly running cost ($)"],
];
const ADVANCED = [
  ["working_weeks", "Active working weeks / year"],
  ["adoption_pct", "Adoption (%)"],
  ["overlap_pct", "Overlap with other solutions (%)"],
  ["additional_benefits", "Additional validated non-labor benefits ($/yr)"],
  ["first_year_realization_pct", "First-year benefit realization (%)"],
  ["growth_pct", "Annual growth in benefit (%)"],
  ["override_hours", "Override: annual hours saved"],
  ["override_gross_benefit", "Override: gross annual benefit ($)"],
];

const Result = ({ label, value, strong }) => (
  <div className={`rounded-xl border p-3 ${strong ? "border-[#FF5A00]/35 bg-[#FF5A00]/5" : "border-border bg-background/30"}`}>
    <div className="eyebrow text-[10px]">{label}</div>
    <div className={`num text-xl font-semibold mt-1 ${strong ? "text-[#FF5A00]" : ""}`}>{value}</div>
  </div>
);

export default function RoiCalculator({ value = {}, onChange, prefix = "roi" }) {
  const c = compute(value);
  const set = (k, v) => onChange({ ...value, [k]: v === "" ? "" : k === "occurrence_period" ? v : Number(v) });
  const field = ([k, label, type]) => (
    <div key={k}>
      <label className="text-[11px] text-muted-foreground block mb-1">{label}</label>
      {type === "select" ? (
        <Select value={value[k] || "week"} onValueChange={(v) => set(k, v)}>
          <SelectTrigger className="h-9 bg-background/40" data-testid={`${prefix}-${k}`}><SelectValue /></SelectTrigger>
          <SelectContent>{["day", "week", "month", "year"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
        </Select>
      ) : (
        <Input type="number" step="any" value={value[k] ?? ""} onChange={(e) => set(k, e.target.value)} className="h-9 bg-background/40 num" data-testid={`${prefix}-${k}`} />
      )}
    </div>
  );
  return (
    <div className="grid xl:grid-cols-[1.1fr_1fr] gap-6" data-testid={`${prefix}-calculator`}>
      <div className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">{INPUTS.map(field)}</div>
        <More label="Advanced assumptions (optional)" testid={`${prefix}-advanced`}><div className="grid sm:grid-cols-2 gap-3">{ADVANCED.map(field)}</div></More>
      </div>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Result label="Annual hours saved" value={num(c.hours)} />
          <Result label="Annual labor value" value={money(c.labor)} />
          <Result label="Gross annual benefit" value={money(c.gross)} strong />
          <Result label="Net annual benefit" value={money(c.net)} />
          <Result label="First-year ROI" value={c.roi === null ? "—" : `${num(c.roi)}%`} />
          <Result label="Payback" value={c.payback === null ? "—" : `${c.payback.toFixed(1)} mo`} />
        </div>
        <div className="rounded-xl border border-border p-3">
          <div className="flex justify-between items-center mb-2"><div className="eyebrow">Three-year view</div><div className="num text-sm" data-testid={`${prefix}-three-year`}>{money(c.threeYear)}</div></div>
          <div className="h-40">
            <ResponsiveContainer>
              <BarChart data={c.years}>
                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="year" tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(v) => money(v)} tickLine={false} axisLine={false} width={56} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => money(v, false)} />
                <Legend />
                <Bar dataKey="benefit" name="Benefit" fill="#FF5A00" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cost" name="Cost" fill="#747981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed">Hours = users × time saved × annual occurrences × adoption × (1 − overlap). Revenue visibility, cash acceleration and risk identification are not treated as savings here — record them as separate value categories.</p>
      </div>
    </div>
  );
}
