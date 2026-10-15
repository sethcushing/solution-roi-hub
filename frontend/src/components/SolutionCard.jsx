import { Link } from "react-router-dom";
import { Sparkles, MapPin, Gauge, Clock, ArrowUpRight } from "lucide-react";
import { Glass, StatusBadge, ValueBadge, ProvenanceBadge, Chip } from "./common";
import { money, date, owner } from "@/lib/format";

export default function SolutionCard({ s, row, phase, keyKpi, footprint }) {
  return (
    <Link to={`/solutions/${s.id}`} data-testid={`solution-card-${s.id}`} className="block h-full">
      <Glass hover className="p-5 h-full flex flex-col group">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 min-w-0">
            <Chip><span className="mono">{s.code}</span></Chip>
            {s.ai_enabled && <Chip className="text-[#FF5A00] border-[#FF5A00]/30"><Sparkles className="h-3 w-3" />AI</Chip>}
            {s.workflow_state !== "Active" && <Chip>{s.workflow_state}</Chip>}
          </div>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-[#FF5A00] transition-colors" />
        </div>
        <h3 className="font-semibold text-[17px] mt-3 leading-snug">{s.name}</h3>
        <p className="text-sm text-muted-foreground mt-1.5 line-clamp-2">{s.short_description || s.description}</p>
        <div className="mt-3 flex flex-wrap gap-1.5 min-w-0"><StatusBadge status={s.lifecycle_status} phase={phase} /><Chip>{s.category || "Uncategorized"}</Chip></div>
        <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
          <div><div className="eyebrow text-[10px]">Sponsor</div><div className="truncate mt-0.5">{s.owners?.business_sponsor || <span className="text-muted-foreground italic">Pending</span>}</div></div>
          <div><div className="eyebrow text-[10px]">Owner</div><div className="truncate mt-0.5">{owner(s) || <span className="text-muted-foreground italic">Pending</span>}</div></div>
        </div>
        <div className="mt-auto pt-4 border-t border-border/60 mt-4 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted-foreground">Est. annual benefit</span>
            {row?.estimated > 0 ? <span className="flex items-center gap-1.5"><span className="num text-base font-semibold">{money(row.estimated)}</span><ValueBadge kind="Estimated" /></span> : <ProvenanceBadge value="Pending Validation" />}
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground"><Gauge className="h-3.5 w-3.5" /><span className="truncate">{keyKpi || "No KPI linked"}</span></div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
            <span className="flex items-center gap-1.5 min-w-0"><MapPin className="h-3.5 w-3.5" />{footprint || "No deployments"}</span>
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{date(s.updated_at)}</span>
          </div>
        </div>
      </Glass>
    </Link>
  );
}
