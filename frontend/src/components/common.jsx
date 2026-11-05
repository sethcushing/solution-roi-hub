import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export const More = ({ label = "More details", children, testid }) => (
  <details className="group rounded-xl border border-border/60 px-4 py-3" data-testid={testid}>
    <summary className="cursor-pointer list-none text-sm text-muted-foreground hover:text-foreground flex items-center justify-between gap-2">
      <span>{label}</span><ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
    </summary>
    <div className="pt-4">{children}</div>
  </details>
);

export const Glass = ({ className = "", hover, children, ...p }) => (
  <div className={`glass ${hover ? "glass-hover" : ""} ${className}`} {...p}>{children}</div>
);

export const PageHeader = ({ eyebrow, title, description, actions }) => (
  <div className="flex flex-col lg:flex-row lg:items-end gap-4 justify-between mb-8">
    <div className="max-w-3xl">
      {eyebrow && <div className="eyebrow text-[#FF5A00] mb-2">{eyebrow}</div>}
      <h1 className="text-3xl sm:text-4xl font-bold" data-testid="page-title">{title}</h1>
      {description && <p className="text-muted-foreground mt-2 text-sm sm:text-base">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const SectionTitle = ({ title, hint, right }) => (
  <div className="flex items-center justify-between gap-3 mb-4">
    <div><h3 className="text-base font-semibold">{title}</h3>{hint && <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>}</div>
    {right}
  </div>
);

export function StatCard({ icon: Icon, label, value, sub, accent, testid, i = 0, badge }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.4 }}
      className={`glass glass-hover p-5 relative overflow-hidden ${accent ? "border-[#FF5A00]/30" : ""}`} data-testid={testid}>
      {accent && <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#FF5A00]/20 blur-2xl" />}
      <div className="flex items-start justify-between relative">
        <div className="eyebrow">{label}</div>
        {Icon && <Icon className={`h-4 w-4 ${accent ? "text-[#FF5A00]" : "text-muted-foreground"}`} />}
      </div>
      <div className="num text-3xl font-semibold mt-3 relative" data-testid={testid && `${testid}-value`}>{value}</div>
      <div className="flex flex-wrap items-center gap-2 mt-2 relative min-h-[20px]">{badge}{sub && <span className="text-xs text-muted-foreground">{sub}</span>}</div>
    </motion.div>
  );
}

const PROV = {
  Confirmed: "text-emerald-500 border-emerald-500/30 bg-emerald-500/10",
  "Historical Context": "text-indigo-400 border-indigo-400/30 bg-indigo-400/10",
  "Working Assumption": "text-amber-500 border-amber-500/30 bg-amber-500/10",
  Illustrative: "text-fuchsia-400 border-fuchsia-400/30 bg-fuchsia-400/10",
  "Pending Validation": "text-pink-500 border-pink-500/30 bg-pink-500/10",
};
const VALUE = {
  Estimated: "text-sky-400 border-sky-400/30 bg-sky-400/10",
  Validated: "text-amber-500 border-amber-500/30 bg-amber-500/10",
  Realized: "text-emerald-500 border-emerald-500/30 bg-emerald-500/10",
  Illustrative: "text-fuchsia-400 border-fuchsia-400/30 bg-fuchsia-400/10",
};
const pill = "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] leading-4 font-medium whitespace-nowrap max-w-full min-w-0 shrink-0 overflow-hidden";
const Txt = ({ children, title }) => <span className="truncate min-w-0" title={typeof title === "string" ? title : undefined}>{children}</span>;

export const ProvenanceBadge = ({ value }) => <span className={`${pill} ${PROV[value] || PROV["Pending Validation"]}`} data-testid="provenance-badge"><Txt title={value}>{value || "Pending Validation"}</Txt></span>;
export const ValueBadge = ({ kind }) => <span className={`${pill} ${VALUE[kind]}`}>{kind}</span>;

const STATUS_PHASE = { concept: "bg-slate-400", development: "bg-sky-400", pilot: "bg-violet-400", production: "bg-emerald-500", validation: "bg-amber-500", retired: "bg-zinc-500", transferred: "bg-indigo-400" };
export const StatusBadge = ({ status, phase }) => (
  <span className={`${pill} border-border bg-foreground/5 text-foreground/80`} data-testid="status-badge">
    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_PHASE[phase] || "bg-slate-400"}`} /><Txt title={status}>{status || "No status"}</Txt>
  </span>
);
export const Chip = ({ children, className = "", ...rest }) => <span {...rest} className={`${pill} border-border text-muted-foreground ${className}`}><Txt title={children}>{children}</Txt></span>;
const HEALTH = { Green: "bg-emerald-500", Amber: "bg-amber-500", Red: "bg-red-500" };
export const HealthDot = ({ value }) => <span className={`inline-block h-2.5 w-2.5 rounded-full shrink-0 ${HEALTH[value] || "bg-slate-400"}`} title={value || "Not set"} />;

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-6" data-testid="empty-state">
    {Icon && <div className="h-12 w-12 rounded-2xl border border-[#FF5A00]/25 bg-[#FF5A00]/10 grid place-items-center mb-4"><Icon className="h-5 w-5 text-[#FF5A00]" /></div>}
    <div className="font-semibold">{title}</div>
    {description && <p className="text-sm text-muted-foreground mt-1 max-w-sm">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const PageSkeleton = () => (
  <div className="space-y-6" data-testid="page-skeleton">
    <Skeleton className="h-10 w-80" />
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div>
    <Skeleton className="h-80 rounded-2xl" />
  </div>
);

export const ProgressBar = ({ value, color = "#FF5A00" }) => (
  <div className="h-1.5 w-full rounded-full bg-foreground/10 overflow-hidden">
    <motion.div initial={{ width: 0 }} animate={{ width: `${value ?? 0}%` }} transition={{ duration: 0.8 }} className="h-full rounded-full" style={{ background: color }} />
  </div>
);

export const Orange = ({ children }) => <span className="text-[#FF5A00]">{children}</span>;
