import { DEPLOY_ORDER } from "./format";

export function derive({ config, links, kpis, deployments, summary }) {
  const phase = Object.fromEntries((config.lifecycle_statuses || []).map((x) => [x.name, x.phase]));
  const rowById = Object.fromEntries((summary?.rows || []).map((r) => [r.id, r]));
  const kpiName = Object.fromEntries(kpis.map((k) => [k.id, k.name]));
  const depsBy = {};
  deployments.forEach((d) => { (depsBy[d.solution_id] ||= []).push(d); });
  const keyKpi = (s) => {
    const ls = links.filter((l) => l.solution_id === s.id);
    const l = ls.find((x) => x.is_primary) || ls[0];
    return l ? kpiName[l.kpi_id] : "";
  };
  const footprint = (s) => {
    const ds = depsBy[s.id] || [];
    if (!ds.length) return "";
    const live = ds.filter((d) => ["Live", "Active Rollout", "Pilot"].includes(d.status)).length;
    return `${ds.length} deployment${ds.length > 1 ? "s" : ""} · ${live} active`;
  };
  const maturity = (s) => {
    const ds = (depsBy[s.id] || []).filter((d) => !["Paused", "Retired"].includes(d.status));
    if (!ds.length) return "None";
    return ds.map((d) => d.status).sort((a, b) => DEPLOY_ORDER.indexOf(b) - DEPLOY_ORDER.indexOf(a))[0];
  };
  return { phase, rowById, keyKpi, footprint, maturity, depsBy };
}
