import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function CrudDialog({ open, onOpenChange, title, description, fields, initial, onSubmit, testid = "crud-dialog" }) {
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setForm(initial || {}); }, [open, initial]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const out = { ...form };
    fields.forEach((f) => { if (f.type === "number") out[f.key] = out[f.key] === "" || out[f.key] === undefined || out[f.key] === null ? null : Number(out[f.key]); });
    try { await onSubmit(out); onOpenChange(false); } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-strong max-w-2xl max-h-[88vh] overflow-y-auto scrollbar-thin" data-testid={testid}>
        <DialogHeader><DialogTitle className="font-display">{title}</DialogTitle>{description && <DialogDescription>{description}</DialogDescription>}</DialogHeader>
        <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
          {fields.map((f) => (
            <div key={f.key} className={f.wide || f.type === "textarea" ? "sm:col-span-2" : ""}>
              <label className="eyebrow block mb-1.5">{f.label}{f.required && <span className="text-[#FF5A00]"> *</span>}</label>
              {f.type === "textarea" ? (
                <Textarea value={form[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} rows={3} data-testid={`${testid}-${f.key}`} />
              ) : f.type === "select" ? (
                <Select value={form[f.key] ?? ""} onValueChange={(v) => set(f.key, v)}>
                  <SelectTrigger data-testid={`${testid}-${f.key}`}><SelectValue placeholder="Select…" /></SelectTrigger>
                  <SelectContent>{f.options.map((o) => (typeof o === "string" ? <SelectItem key={o} value={o}>{o}</SelectItem> : <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>))}</SelectContent>
                </Select>
              ) : f.type === "boolean" ? (
                <div className="h-10 flex items-center"><Switch checked={!!form[f.key]} onCheckedChange={(v) => set(f.key, v)} data-testid={`${testid}-${f.key}`} /></div>
              ) : (
                <Input type={f.type || "text"} value={form[f.key] ?? ""} required={f.required} step="any" onChange={(e) => set(f.key, e.target.value)} data-testid={`${testid}-${f.key}`} />
              )}
              {f.hint && <p className="text-[11px] text-muted-foreground mt-1">{f.hint}</p>}
            </div>
          ))}
          <DialogFooter className="sm:col-span-2 mt-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} data-testid={`${testid}-cancel`}>Cancel</Button>
            <Button type="submit" disabled={busy} className="bg-[#FF5A00] hover:bg-[#E04F00] text-white" data-testid={`${testid}-submit`}>Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
