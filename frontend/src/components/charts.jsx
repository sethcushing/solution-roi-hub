import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

export const PALETTE = ["#FF5A00", "#E8E9EB", "#747981", "#FF9A5C", "#30343A", "#B8BCC2", "#FFC299", "#4B5058", "#FF7A33", "#9AA0A8"];
export const tooltipStyle = { background: "var(--glass-bg-strong)", border: "1px solid var(--glass-border)", borderRadius: 12, fontSize: 12, backdropFilter: "blur(12px)", color: "inherit" };

export function Donut({ data, height = 220 }) {
  const total = data.reduce((a, b) => a + b.value, 0);
  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="92%" paddingAngle={2} stroke="none">
            {data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 grid place-items-center pointer-events-none">
        <div className="text-center"><div className="num text-3xl font-semibold">{total}</div><div className="eyebrow text-[10px]">solutions</div></div>
      </div>
    </div>
  );
}

export function BarList({ data, testid }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="space-y-2.5" data-testid={testid}>
      {data.map((d, i) => (
        <div key={d.name} className="text-sm">
          <div className="flex justify-between gap-3 mb-1"><span className="flex items-center gap-2 truncate"><span className="h-2 w-2 rounded-full shrink-0" style={{ background: PALETTE[i % PALETTE.length] }} />{d.name}</span><span className="num text-muted-foreground">{d.value}</span></div>
          <div className="h-1 rounded-full bg-foreground/10"><div className="h-full rounded-full" style={{ width: `${(d.value / max) * 100}%`, background: PALETTE[i % PALETTE.length] }} /></div>
        </div>
      ))}
    </div>
  );
}
