import { useEffect, useRef, useState } from "react";
import { Pencil, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { date as fmtDate } from "@/lib/format";

const toStr = (v) => (Array.isArray(v) ? v.join("; ") : v ?? "");

export function EditableField({ label, value, type = "text", options = [], onSave, testid, placeholder = "Pending — click to add", display }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(toStr(value));
  const ref = useRef(null);
  useEffect(() => { if (!editing) setDraft(toStr(value)); }, [value, editing]);
  useEffect(() => { if (editing) ref.current?.focus(); }, [editing]);

  const commit = () => {
    setEditing(false);
    let v = draft;
    if (type === "number") v = draft === "" ? null : Number(draft);
    if (type === "list") v = draft.split(/;|\n/).map((x) => x.trim()).filter(Boolean);
    if (JSON.stringify(v) !== JSON.stringify(value ?? (type === "list" ? [] : ""))) onSave(v);
  };

  if (type === "boolean") {
    return (
      <div className="flex items-center justify-between gap-3 py-1">
        {label && <div className="eyebrow">{label}</div>}
        <Switch checked={!!value} onCheckedChange={onSave} data-testid={testid} />
      </div>
    );
  }
  if (type === "select") {
    return (
      <div>
        {label && <div className="eyebrow mb-1.5">{label}</div>}
        <Select value={value || ""} onValueChange={(v) => { if (v && v !== value) onSave(v); }}>
          <SelectTrigger className="h-9 bg-background/40" data-testid={testid}><SelectValue placeholder="Select…" /></SelectTrigger>
          <SelectContent>{options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    );
  }
  const shown = display ? display(value) : type === "date" ? (value ? fmtDate(value) : "") : toStr(value);
  return (
    <div className="group">
      {label && <div className="eyebrow mb-1.5">{label}</div>}
      {editing ? (
        <div className="flex gap-2 items-start">
          {type === "textarea" || type === "list" ? (
            <Textarea ref={ref} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit} rows={type === "list" ? 3 : 4} className="bg-background/60 text-sm" data-testid={`${testid}-input`} />
          ) : (
            <Input ref={ref} type={type} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") setEditing(false); }}
              className="h-9 bg-background/60 text-sm" data-testid={`${testid}-input`} />
          )}
          <button onMouseDown={(e) => e.preventDefault()} onClick={commit} className="h-9 w-9 shrink-0 grid place-items-center rounded-md bg-[#FF5A00] text-white" data-testid={`${testid}-save`}><Check className="h-4 w-4" /></button>
        </div>
      ) : (
        <button onClick={() => setEditing(true)} data-testid={testid}
          className="w-full text-left text-sm rounded-lg px-2 py-1.5 -mx-2 hover:bg-foreground/5 transition-colors flex items-start gap-2">
          <span className={`flex-1 whitespace-pre-wrap ${shown === "" ? "text-muted-foreground/70 italic" : ""}`}>{shown === "" ? placeholder : shown}</span>
          <Pencil className="h-3.5 w-3.5 mt-0.5 opacity-0 group-hover:opacity-60 shrink-0" />
        </button>
      )}
    </div>
  );
}

export function FieldGrid({ fields, data, onSave, cols = 2, prefix = "field" }) {
  return (
    <div className={`grid gap-x-8 gap-y-5 ${cols === 3 ? "md:grid-cols-3" : cols === 1 ? "" : "md:grid-cols-2"}`}>
      {fields.map((f) => (
        <div key={f.key} className={f.wide ? "md:col-span-full" : ""}>
          <EditableField label={f.label} type={f.type} options={f.options} value={f.key.split(".").reduce((o, k) => o?.[k], data)}
            onSave={(v) => onSave(f.key, v)} testid={`${prefix}-${f.key.replace(/\./g, "-")}`} display={f.display} />
        </div>
      ))}
    </div>
  );
}
