import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronLeft, ChevronRight, CloudCheck, Loader2, CircleDashed } from "lucide-react";
import { toast } from "sonner";
import { api, useData, refreshAll, errMsg } from "@/lib/api";
import { Glass, PageHeader } from "@/components/common";
import { Button } from "@/components/ui/button";
import { StepWhat, StepWho, StepImpact, StepKpi, StepFinance, StepReview } from "./IntakeSteps";

const STEPS = ["What are we building?", "Who owns it?", "Expected impact", "KPI definition", "Financial value", "Review & submit"];

function SaveStatus({ status, at }) {
  const map = { idle: [CircleDashed, "Not saved yet"], saving: [Loader2, "Saving…"], saved: [CloudCheck, `Saved ${at ? at.toLocaleTimeString() : ""}`], error: [CircleDashed, "Save failed"] };
  const [Icon, label] = map[status];
  return <span className={`flex items-center gap-1.5 text-xs ${status === "error" ? "text-red-500" : "text-muted-foreground"}`} data-testid="autosave-status"><Icon className={`h-3.5 w-3.5 ${status === "saving" ? "animate-spin" : ""}`} />{label}</span>;
}

export default function Intake() {
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const { data: cfg = {} } = useData("/config");
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ owners: {}, impact: {}, financials: {}, sites: [] });
  const [id, setId] = useState(params.get("id"));
  const [status, setStatus] = useState("idle");
  const [savedAt, setSavedAt] = useState(null);
  const dirty = useRef(false);
  const creating = useRef(false);

  useEffect(() => {
    const pid = params.get("id");
    if (pid) api.get(`/solutions/${pid}`).then((r) => { setForm(r.data); setId(pid); setStatus("saved"); }).catch(() => toast.error("Draft not found"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!form.financials?.hourly_rate && cfg.financial_defaults && !id) {
      setForm((f) => ({ ...f, financials: { ...cfg.financial_defaults, occurrence_period: "week", provenance: "Working Assumption", ...f.financials } }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg.financial_defaults]);

  const save = useCallback(async (data) => {
    if (!id && creating.current) { dirty.current = true; return null; }
    setStatus("saving");
    try {
      if (!id) {
        creating.current = true;
        const { data: created } = await api.post("/solutions", { ...data, name: data.name || "Untitled intake", workflow_state: "Draft" });
        setId(created.id);
        setForm((f) => ({ ...f, id: created.id, code: created.code, workflow_state: created.workflow_state }));
        setParams({ id: created.id }, { replace: true });
        setStatus("saved"); setSavedAt(new Date()); refreshAll();
        return created.id;
      } else {
        const { workflow_state, ...rest } = data;
        await api.put(`/solutions/${id}`, rest);
      }
      setStatus("saved"); setSavedAt(new Date()); refreshAll();
      return id;
    } catch (e) { setStatus("error"); toast.error(errMsg(e)); return null; } finally { creating.current = false; }
  }, [id, setParams]);

  useEffect(() => {
    if (!dirty.current) return undefined;
    const t = setTimeout(() => { dirty.current = false; save(form); }, 900);
    return () => clearTimeout(t);
  }, [form, save]);

  const update = (patch) => { dirty.current = true; setForm((f) => ({ ...f, ...patch })); };
  const transition = async (action, note = "") => {
    const sid = id || (await save(form));
    if (!sid) return toast.error("Could not save the intake yet — try again");
    try {
      if (dirty.current) { dirty.current = false; await api.put(`/solutions/${sid}`, (({ workflow_state, ...r }) => r)(form)); }
      const { data } = await api.post(`/solutions/${sid}/transition`, { action, note });
      setForm((f) => ({ ...f, workflow_state: data.workflow_state }));
      toast.success(`Workflow state: ${data.workflow_state}`); refreshAll();
      if (action === "activate") nav(`/solutions/${sid}`);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const props = { form, update, cfg, id };
  const Steps = [StepWhat, StepWho, StepImpact, StepKpi, StepFinance, StepReview];
  const Current = Steps[step];
  return (
    <div className="max-w-6xl mx-auto">
      <PageHeader eyebrow={form.code ? `New solution intake · ${form.code}` : "New solution intake"} title={form.name || "Tell us what you're building"}
        description="A guided, conversational intake. Nothing is required — save partially and come back anytime." actions={<SaveStatus status={status} at={savedAt} />} />
      <div className="grid lg:grid-cols-[240px_1fr] gap-6">
        <Glass className="p-3 h-fit lg:sticky lg:top-24" data-testid="intake-stepper">
          {STEPS.map((s, i) => (
            <button key={s} onClick={() => setStep(i)} data-testid={`intake-step-${i + 1}`} className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-left transition-colors ${i === step ? "bg-[#FF5A00]/10 text-foreground" : "text-muted-foreground hover:bg-foreground/5"}`}>
              <span className={`h-7 w-7 shrink-0 rounded-full grid place-items-center text-xs num border ${i < step ? "bg-[#FF5A00] border-[#FF5A00] text-white" : i === step ? "border-[#FF5A00] text-[#FF5A00]" : "border-border"}`}>{i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}</span>{s}
            </button>
          ))}
          <div className="px-3 pt-3"><div className="h-1 rounded-full bg-foreground/10"><div className="h-full rounded-full bg-[#FF5A00] transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div></div>
        </Glass>
        <div>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.25 }}>
              <Glass className="p-6 md:p-8">
                <div className="eyebrow text-[#FF5A00] mb-1">Step {step + 1} of {STEPS.length}</div>
                <h2 className="text-2xl font-semibold mb-6">{STEPS[step]}</h2>
                <Current {...props} transition={transition} />
              </Glass>
            </motion.div>
          </AnimatePresence>
          <div className="flex justify-between mt-5">
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)} data-testid="intake-back-button"><ChevronLeft className="h-4 w-4 mr-1" />Back</Button>
            {step < STEPS.length - 1 && <Button onClick={() => setStep(step + 1)} className="bg-[#FF5A00] hover:bg-[#E04F00] text-white" data-testid="intake-next-button">Continue<ChevronRight className="h-4 w-4 ml-1" /></Button>}
          </div>
        </div>
      </div>
    </div>
  );
}
