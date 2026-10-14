const n = (v) => (v === null || v === undefined || v === "" || isNaN(Number(v)) ? 0 : Number(v));
const orDefault = (v, d) => (v === null || v === undefined || v === "" ? d : Number(v));

export const hasInputs = (f) =>
  !!f && ((n(f.users_impacted) && n(f.time_saved_minutes) && n(f.occurrences)) || n(f.override_hours) || n(f.additional_benefits) || n(f.override_gross_benefit));

export function compute(f = {}) {
  const weeks = n(f.working_weeks) || 48;
  const perYear = { week: weeks, month: 12, day: weeks * 5, year: 1 }[f.occurrence_period || "week"] ?? weeks;
  const adoption = orDefault(f.adoption_pct, 100) / 100;
  const overlap = n(f.overlap_pct) / 100;
  let hours = n(f.users_impacted) * (n(f.time_saved_minutes) / 60) * n(f.occurrences) * perYear * adoption * (1 - overlap);
  if (n(f.override_hours)) hours = n(f.override_hours);
  const labor = hours * n(f.hourly_rate);
  let gross = labor + n(f.additional_benefits);
  if (n(f.override_gross_benefit)) gross = n(f.override_gross_benefit);
  const impl = n(f.implementation_cost);
  const opex = n(f.annual_maintenance_cost);
  const net = gross - opex;
  const fyGross = gross * (orDefault(f.first_year_realization_pct, 100) / 100);
  const fyCost = impl + opex;
  const fyNet = fyGross - impl - opex;
  const roi = fyCost > 0 ? (fyNet / fyCost) * 100 : null;
  const payback = net > 0 && impl > 0 ? impl / (net / 12) : net > 0 ? 0 : null;
  const growth = n(f.growth_pct) / 100;
  let cum = 0;
  const years = [0, 1, 2].map((i) => {
    const b = i === 0 ? fyGross : gross * (1 + growth) ** i;
    const c = i === 0 ? fyCost : opex;
    cum += b - c;
    return { year: `Year ${i + 1}`, benefit: b, cost: c, net: b - c, cumulative: cum };
  });
  return { hours, labor, gross, net, fyNet, roi, payback, years, threeYear: cum, impl, opex };
}
