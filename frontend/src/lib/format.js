export const money = (v, compact = true) => {
  if (v === null || v === undefined || isNaN(v)) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: compact && Math.abs(v) >= 10000 ? "compact" : "standard", minimumFractionDigits: 0, maximumFractionDigits: compact && Math.abs(v) >= 10000 ? 1 : 0 }).format(v);
};
export const num = (v, d = 0) => (v === null || v === undefined || isNaN(v) ? "—" : new Intl.NumberFormat("en-US", { maximumFractionDigits: d, notation: Math.abs(v) >= 100000 ? "compact" : "standard" }).format(v));
export const pct = (v) => (v === null || v === undefined || isNaN(v) ? "—" : `${Number(v).toFixed(0)}%`);
export const date = (v) => (v ? new Date(v.length === 10 ? `${v}T00:00:00` : v).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—");
export const today = () => new Date().toISOString().slice(0, 10);

export const DEPLOY_ORDER = ["Planned", "Discovery", "Pilot", "Active Rollout", "Live", "Paused", "Retired"];
export const PROVENANCE = ["Confirmed", "Historical Context", "Working Assumption", "Illustrative", "Pending Validation"];
export const WORKFLOW = ["Draft", "Submitted for Review", "Returned for Clarification", "Approved", "Rejected", "Active"];

export const kpiProgress = (l) => {
  const b = Number(l?.baseline), t = Number(l?.target), c = Number(l?.current);
  if ([l?.baseline, l?.target, l?.current].some((x) => x === null || x === undefined || x === "") || b === t) return null;
  return Math.max(0, Math.min(100, ((c - b) / (t - b)) * 100));
};

export const setPath = (obj, path, value) => {
  const [head, ...rest] = path.split(".");
  if (!rest.length) return { [head]: value };
  return { [head]: { ...(obj?.[head] || {}), [rest.join(".")]: value } };
};
export const getPath = (obj, path) => path.split(".").reduce((o, k) => o?.[k], obj);
export const owner = (s) => s?.owners?.product_owner || s?.owners?.solution_architect || s?.owners?.technical_owner || s?.owners?.business_owner || "";
