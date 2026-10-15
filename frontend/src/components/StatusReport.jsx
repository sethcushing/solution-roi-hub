import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Glass, SectionTitle, HealthDot, Chip } from "./common";
import { EditableField } from "./EditableField";
import CrudDialog from "./CrudDialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const DIMS = ["overall", "scope", "schedule", "budget", "resource"];
const MS_FIELDS = [{ key: "name", label: "Milestone", required: true, wide: true }, { key: "status", label: "Status", type: "select", options: ["Planned", "In Planning", "In Progress", "Completed", "At Risk", "Delayed"] }, { key: "due", label: "Due (e.g. 10/21, Early Nov, TBD)" }];
const RAID_FIELDS = [{ key: "type", label: "Type", type: "select", options: [{ value: "R", label: "R · Risk" }, { value: "A", label: "A · Assumption" }, { value: "I", label: "I · Issue" }, { value: "D", label: "D · Dependency" }], required: true },
  { key: "impact", label: "Impact", type: "select", options: ["H", "M", "L"] }, { key: "description", label: "Description", wide: true, required: true }, { key: "owner", label: "Owner" }, { key: "status", label: "Status", type: "select", options: ["Open", "Closed"] }];

function ArrayTable({ title, rows = [], cols, fields, onSave, testid, empty }) {
  const [edit, setEdit] = useState(null);
  const submit = async (f) => { const next = [...rows]; if (edit.i === undefined) next.push(f); else next[edit.i] = f; await onSave(next); };
  return (
    <div data-testid={testid}>
      <div className="flex items-center justify-between mb-2"><div className="eyebrow">{title}</div>
        <Button size="sm" variant="ghost" className="h-7" onClick={() => setEdit({ v: {} })} data-testid={`${testid}-add`}><Plus className="h-3.5 w-3.5 mr-1" />Add</Button></div>
      {!rows.length ? <div className="text-xs text-muted-foreground italic py-2">{empty}</div> : (
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left">{cols.map(([, l]) => <th key={l} className="eyebrow py-2 pr-3 whitespace-nowrap">{l}</th>)}<th /></tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={i} className="border-b border-border/50 align-top">
              {cols.map(([k, , render]) => <td key={k} className="py-2 pr-3">{render ? render(r[k]) : r[k] || "—"}</td>)}
              <td className="py-1 whitespace-nowrap text-right">
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEdit({ i, v: r })} data-testid={`${testid}-edit-${i}`}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onSave(rows.filter((_, j) => j !== i))} data-testid={`${testid}-delete-${i}`}><Trash2 className="h-3.5 w-3.5" /></Button>
              </td>
            </tr>))}</tbody></table></div>
      )}
      <CrudDialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={title} fields={fields} initial={edit?.v} onSubmit={submit} testid={`${testid}-dialog`} />
    </div>
  );
}

const MS_TONE = { Completed: "text-emerald-500 border-emerald-500/30", "In Progress": "text-[#FF5A00] border-[#FF5A00]/30", "At Risk": "text-red-500 border-red-500/30", Delayed: "text-red-500 border-red-500/30" };

export default function StatusReport({ s, save }) {
  const health = s.health || {};
  return (
    <Glass className="p-6 space-y-6" data-testid="status-report">
      <SectionTitle title="Initiative status" hint={s.status_as_of ? `As of ${s.status_as_of}` : "Status report"} />
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {DIMS.map((d) => (
          <div key={d} className="rounded-xl border border-border p-3 min-w-0">
            <div className="eyebrow text-[10px] mb-1.5">{d}</div>
            <Select value={health[d] || ""} onValueChange={(v) => save("health", { ...health, [d]: v })}>
              <SelectTrigger className="h-8 text-xs bg-transparent" data-testid={`health-${d}`}><span className="flex items-center gap-2 min-w-0"><HealthDot value={health[d]} /><SelectValue placeholder="Set" /></span></SelectTrigger>
              <SelectContent>{["Green", "Amber", "Red"].map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <EditableField label="Latest progress" type="textarea" value={s.latest_progress} onSave={(v) => save("latest_progress", v)} testid="field-latest_progress" />
        <EditableField label="Next steps" type="textarea" value={s.next_steps} onSave={(v) => save("next_steps", v)} testid="field-next_steps" />
      </div>
      <ArrayTable title="Key milestones" rows={s.milestones} fields={MS_FIELDS} onSave={(v) => save("milestones", v)} testid="milestones" empty="No milestones recorded"
        cols={[["name", "Milestone"], ["status", "Status", (v) => <Chip className={MS_TONE[v] || ""}>{v || "—"}</Chip>], ["due", "Due"]]} />
      <ArrayTable title="RAID log" rows={s.raid} fields={RAID_FIELDS} onSave={(v) => save("raid", v)} testid="raid" empty="No open risks, assumptions, issues or dependencies"
        cols={[["type", "Type", (v) => <span className="mono font-semibold text-[#FF5A00]">{v}</span>], ["description", "Description"], ["impact", "Impact"], ["owner", "Owner"], ["status", "Status"]]} />
    </Glass>
  );
}
