import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { money, num, date, owner } from "./format";
import { compute, hasInputs } from "./roi";

const download = (name, content, type) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};
const esc = (v) => {
  const s = Array.isArray(v) ? v.join("; ") : v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCSV = (name, headers, rows) =>
  download(name, [headers.join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n"), "text/csv;charset=utf-8");

export function exportPortfolioCSV(solutions, rows = []) {
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  toCSV(`vertiv-portfolio-${new Date().toISOString().slice(0, 10)}.csv`,
    ["Solution ID", "Name", "Category", "Lifecycle Status", "Workflow State", "Priority", "Business Unit", "Function", "Region", "Sites", "Program",
      "Business Sponsor", "Solution Owner", "AI-Enabled", "Solution Type", "Estimated Annual Benefit", "Validated", "Realized", "Financial Provenance", "Last Updated"],
    solutions.map((s) => [s.code, s.name, s.category, s.lifecycle_status, s.workflow_state, s.priority, s.business_unit, s.business_function, s.region,
      s.sites, s.program, s.owners?.business_sponsor, owner(s), s.ai_enabled ? "Yes" : "No", s.solution_type,
      byId[s.id]?.estimated ?? "", byId[s.id]?.validated ?? "", byId[s.id]?.realized ?? "", byId[s.id]?.financial_provenance ?? "", s.updated_at]));
}

export function exportFinancialCSV(rows) {
  toCSV(`vertiv-financial-summary-${new Date().toISOString().slice(0, 10)}.csv`,
    ["Solution ID", "Name", "Estimated Annual Benefit", "Validated Annual Benefit", "Realized Benefit", "Non-direct (not savings)", "Implementation Cost",
      "Annual Ongoing Cost", "Net Annual Benefit", "First-Year ROI %", "Payback (months)", "Annual Hours Saved", "Financial Provenance"],
    rows.map((r) => [r.code, r.name, r.estimated, r.validated, r.realized, r.non_direct_estimated, r.implementation_cost, r.annual_cost, r.net_annual,
      r.roi ?? "", r.payback_months ?? "", r.hours, r.financial_provenance]));
}

const ORANGE = [255, 90, 0];
const header = (doc, title, subtitle) => {
  doc.setFillColor(16, 17, 20);
  doc.rect(0, 0, 210, 34, "F");
  doc.setFillColor(...ORANGE);
  doc.rect(0, 34, 210, 1.2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("VERTIV  |  SOLUTION VALUE HUB", 14, 12);
  doc.setFontSize(17);
  doc.text(title, 14, 23, { maxWidth: 180 });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(180, 183, 189);
  doc.text(subtitle, 14, 30);
};
const footer = (doc) => {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(116, 121, 129);
    doc.text(`Generated ${new Date().toLocaleString()} · Illustrative and pending values are not validated financial savings.`, 14, 290);
    doc.text(`${i} / ${pages}`, 196, 290, { align: "right" });
  }
};
const section = (doc, y, t) => {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...ORANGE);
  doc.text(t.toUpperCase(), 14, y);
  doc.setTextColor(30, 30, 30);
  return y + 3;
};
const table = (doc, startY, head, body) => {
  autoTable(doc, { startY, head: head ? [head] : undefined, body, theme: "grid", styles: { fontSize: 8.5, cellPadding: 2, lineColor: [225, 227, 230] },
    headStyles: { fillColor: [27, 29, 33], textColor: 255 }, columnStyles: head ? {} : { 0: { fontStyle: "bold", cellWidth: 52, fillColor: [242, 243, 245] } }, margin: { left: 14, right: 14 } });
  return doc.lastAutoTable.finalY + 8;
};

export function exportSolutionPDF(s, { links = [], kpis = [], deployments = [], benefits = [] } = {}) {
  const doc = new jsPDF();
  header(doc, s.name, `${s.code} · ${s.category || "Uncategorized"} · ${s.lifecycle_status || "No status"} · Workflow: ${s.workflow_state}`);
  const f = s.financials || {};
  const c = hasInputs(f) ? compute(f) : null;
  let y = section(doc, 46, "Overview");
  y = table(doc, y, null, [["Description", s.description || "—"], ["Business problem", s.business_problem || "—"], ["Proposed solution", s.proposed_solution || "—"],
    ["Business value", s.business_value || s.expected_outcomes || "—"], ["Business unit", s.business_unit || "Pending Validation"], ["Function / Region", `${s.business_function || "—"} / ${s.region || "—"}`],
    ["Business sponsor", s.owners?.business_sponsor || "Pending Confirmation"], ["Solution owner", owner(s) || "Pending Confirmation"], ["Latest progress", s.latest_progress || "—"], ["Next steps", s.next_steps || "—"], ["Historical context", s.historical_context || "—"]]);
  y = section(doc, y, `Financial impact (${f.provenance || "Pending Validation"})`);
  y = table(doc, y, null, c ? [["Annual hours saved", num(c.hours)], ["Gross annual benefit", money(c.gross, false)], ["Net annual benefit", money(c.net, false)],
    ["First-year ROI", c.roi === null ? "—" : `${c.roi.toFixed(0)}%`], ["Payback", c.payback === null ? "—" : `${c.payback.toFixed(1)} months`], ["Three-year value", money(c.threeYear, false)], ["Assumption notes", f.notes || "—"]]
    : [["Status", "Pending Validation — no financial assumptions captured"]]);
  if (benefits.length) y = table(doc, y, ["Value category", "Estimated", "Validated", "Realized", "Confidence"], benefits.map((b) => [b.category, money(b.estimated_value, false), money(b.validated_value, false), money(b.realized_value, false), b.confidence || "—"]));
  const km = Object.fromEntries(kpis.map((k) => [k.id, k]));
  y = section(doc, y, "KPIs");
  y = table(doc, y, ["KPI", "Unit", "Baseline", "Target", "Current", "Provenance"], links.length ? links.map((l) => [km[l.kpi_id]?.name, km[l.kpi_id]?.unit, l.baseline ?? "—", l.target ?? "—", l.current ?? "—", l.provenance || "—"]) : [["No KPIs linked", "", "", "", "", ""]]);
  y = section(doc, y, "Deployments");
  table(doc, y, ["Site / Program", "Status", "Region", "Date", "Adoption"], deployments.length ? deployments.map((d) => [d.site, d.status, d.region || "—", date(d.deployment_date), d.actual_adoption ? `${d.actual_adoption}%` : "—"]) : [["No deployments recorded", "", "", "", ""]]);
  footer(doc);
  doc.save(`${s.code}-${s.name.replace(/[^a-z0-9]+/gi, "-")}.pdf`);
}

export function exportExecutivePDF(summary, solutions) {
  const doc = new jsPDF();
  const { counts, financial: fi, rows, insights } = summary;
  header(doc, "Executive Portfolio Summary", `As of ${new Date().toLocaleDateString()} · ${counts.total} solutions in portfolio`);
  let y = section(doc, 46, "Portfolio at a glance");
  y = table(doc, y, null, [["Total solutions", String(counts.total)], ["In development / In production", `${counts.in_development} / ${counts.in_production}`],
    ["Validation required", String(counts.validation_required)], ["Process improvements · AI-enabled", `${counts.process_improvements} · ${counts.ai_enabled}`],
    ["Business units · Sites impacted", `${counts.business_units} · ${counts.sites}`]]);
  y = section(doc, y, "Value (estimated vs validated vs realized)");
  y = table(doc, y, null, [["Estimated annual benefit", money(fi.estimated, false)], ["Validated annual benefit", money(fi.validated, false)], ["Realized benefit", money(fi.realized, false)],
    ["Implementation investment", money(fi.implementation, false)], ["Ongoing annual cost", money(fi.ongoing, false)], ["Net annual benefit", money(fi.net_annual, false)],
    ["Solutions with financial assumptions", `${counts.with_financials} of ${counts.total}`]]);
  const top = [...rows].sort((a, b) => b.realized - a.realized || b.validated - a.validated || b.estimated - a.estimated).slice(0, 8);
  y = section(doc, y, "Top solutions by value");
  y = table(doc, y, ["Solution", "Status", "Estimated", "Validated", "Realized"], top.map((r) => [`${r.code} ${r.name}`, r.lifecycle_status || "—", money(r.estimated), money(r.validated), money(r.realized)]));
  y = section(doc, y, "Opportunities to scale");
  table(doc, y, ["Solution", "Opportunity", "Priority"], insights.scale_opportunities.length ? insights.scale_opportunities.map((o) => [o.solution_name, o.description, o.priority]) : [["None flagged", "", ""]]);
  doc.addPage();
  y = section(doc, 18, "Full portfolio");
  table(doc, y, ["ID", "Solution", "Category", "Status", "Business unit"], solutions.map((s) => [s.code, s.name, s.category, s.lifecycle_status, s.business_unit || "—"]));
  footer(doc);
  doc.save(`vertiv-executive-summary-${new Date().toISOString().slice(0, 10)}.pdf`);
}
