import { PROVENANCE, DEPLOY_ORDER } from "./format";

const solOpts = (sols) => sols.map((s) => ({ value: s.id, label: `${s.code} · ${s.name}` }));

export const DEPLOY_FIELDS = (cfg, sols) => [
  ...(sols ? [{ key: "solution_id", label: "Solution", type: "select", options: solOpts(sols), wide: true }] : []),
  { key: "site", label: "Site / plant / program", required: true }, { key: "status", label: "Deployment status", type: "select", options: cfg.deployment_statuses || DEPLOY_ORDER },
  { key: "business_unit", label: "Business unit", type: "select", options: cfg.business_units || [] }, { key: "region", label: "Region", type: "select", options: cfg.regions || [] },
  { key: "deployment_date", label: "Deployment date", type: "date" }, { key: "local_owner", label: "Local business owner" },
  { key: "target_adoption", label: "Target adoption (%)", type: "number" }, { key: "actual_adoption", label: "Actual adoption (%)", type: "number" },
  { key: "provenance", label: "Provenance", type: "select", options: PROVENANCE }, { key: "milestones", label: "Key milestones", type: "textarea" },
  { key: "risks", label: "Open risks", type: "textarea" }, { key: "notes", label: "Notes", type: "textarea" },
];

export const BENEFIT_FIELDS = (cfg) => [
  { key: "category", label: "Value category", type: "select", options: cfg.value_categories || [], required: true },
  { key: "period_date", label: "Benefit period (date)", type: "date", hint: "Used for monthly / quarterly / annual charts" },
  { key: "estimated_value", label: "Estimated value ($/yr)", type: "number" }, { key: "validated_value", label: "Validated value ($/yr)", type: "number" },
  { key: "realized_value", label: "Realized value ($)", type: "number" }, { key: "confidence", label: "Confidence rating", type: "select", options: ["High", "Medium", "Low"] },
  { key: "financial_owner", label: "Financial owner" }, { key: "last_validation_date", label: "Last validation date", type: "date" },
  { key: "provenance", label: "Provenance", type: "select", options: PROVENANCE },
  { key: "monetized_defensible", label: "Defensibly monetized (counts as savings)", type: "boolean", hint: "Revenue enablement, risk reduction and working capital are excluded from savings unless this is on" },
  { key: "method", label: "Calculation method", type: "textarea" }, { key: "assumptions", label: "Assumptions", type: "textarea" }, { key: "evidence", label: "Evidence", type: "textarea" },
];

export const STAKE_FIELDS = [
  { key: "name", label: "Name", required: true }, { key: "role", label: "Role" }, { key: "organization", label: "Organization" },
  { key: "provenance", label: "Provenance", type: "select", options: PROVENANCE }, { key: "responsibility", label: "Responsibility", type: "textarea" },
];

export const UPDATE_FIELDS = [
  { key: "type", label: "Type", type: "select", options: ["Progress", "Decision", "Risk", "Note"], required: true }, { key: "date", label: "Date", type: "date", required: true },
  { key: "title", label: "Title", required: true, wide: true }, { key: "body", label: "Details", type: "textarea" },
];

export const OPP_FIELDS = (sols) => [
  { key: "solution_id", label: "Solution", type: "select", options: solOpts(sols), wide: true }, { key: "description", label: "Opportunity", wide: true, required: true },
  { key: "potential_sites", label: "Potential additional sites / BUs / customers", wide: true },
  { key: "reusability", label: "Reusability rating", type: "select", options: ["High", "Medium", "Low"] }, { key: "priority", label: "Expansion priority", type: "select", options: ["Critical", "High", "Medium", "Low"] },
  { key: "technical_readiness", label: "Technical readiness (1–5)", type: "number" }, { key: "business_readiness", label: "Business readiness (1–5)", type: "number" },
  { key: "incremental_value", label: "Est. incremental value ($/yr)", type: "number" }, { key: "owner", label: "Expansion owner" },
  { key: "provenance", label: "Provenance", type: "select", options: PROVENANCE },
];
