import { useNavigate } from "react-router-dom";
import { Briefcase, BarChart3, MapPin, User, Building2, Cpu } from "lucide-react";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useData } from "@/lib/api";

export default function GlobalSearch({ open, onOpenChange }) {
  const nav = useNavigate();
  const { data: sols = [] } = useData(open ? "/solutions" : null);
  const { data: kpis = [] } = useData(open ? "/c/kpis" : null);
  const { data: deps = [] } = useData(open ? "/c/deployments" : null);
  const { data: stakes = [] } = useData(open ? "/c/stakeholders" : null);
  const go = (to) => { onOpenChange(false); nav(to); };
  const uniq = (arr) => [...new Set(arr.filter(Boolean))];
  const owners = uniq(sols.flatMap((s) => Object.values(s.owners || {})).concat(stakes.flatMap((x) => [x.name !== "Pending Confirmation" && x.name, x.organization])));
  const bus = uniq(sols.map((s) => s.business_unit));
  const places = uniq(sols.flatMap((s) => [...(s.sites || []), s.program]).concat(deps.map((d) => d.site)));
  const techs = uniq(sols.flatMap((s) => [s.technology_stack, s.systems_integrated, s.solution_type]).flatMap((t) => (t || "").split(/;|,/).map((x) => x.trim())));
  const matchSol = (term) => sols.find((s) => JSON.stringify(s).includes(term));
  const Group = ({ heading, items, icon: Icon }) => items.length > 0 && (
    <CommandGroup heading={heading}>
      {items.map((t) => (
        <CommandItem key={heading + t} value={`${heading} ${t}`} onSelect={() => go(matchSol(t) ? `/portfolio?q=${encodeURIComponent(t)}` : "/portfolio")}>
          <Icon className="h-4 w-4 mr-2 text-muted-foreground" />{t}
        </CommandItem>
      ))}
    </CommandGroup>
  );

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search solutions, owners, business units, plants, programs, KPIs, technologies…" data-testid="global-search-input" />
      <CommandList className="max-h-[420px] scrollbar-thin">
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Solutions">
          {sols.map((s) => (
            <CommandItem key={s.id} value={`${s.code} ${s.name} ${s.category} ${s.domain || ""}`} onSelect={() => go(`/solutions/${s.id}`)} data-testid={`search-result-${s.id}`}>
              <Briefcase className="h-4 w-4 mr-2 text-[#FF5A00]" /><span className="mono text-xs text-muted-foreground mr-2">{s.code}</span>{s.name}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="KPIs">
          {kpis.map((k) => (
            <CommandItem key={k.id} value={`kpi ${k.name} ${k.category}`} onSelect={() => go(`/kpis?k=${k.id}`)}>
              <BarChart3 className="h-4 w-4 mr-2 text-muted-foreground" />{k.name}<span className="ml-auto text-xs text-muted-foreground">{k.category}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <Group heading="Owners & Organizations" items={owners} icon={User} />
        <Group heading="Business Units" items={bus} icon={Building2} />
        <Group heading="Plants, Sites & Programs" items={places} icon={MapPin} />
        <Group heading="Technologies & Systems" items={techs} icon={Cpu} />
      </CommandList>
    </CommandDialog>
  );
}
