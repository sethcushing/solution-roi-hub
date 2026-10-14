NON_DIRECT_CATEGORIES = {"Revenue Enablement", "Risk Reduction", "Working Capital Improvement"}


def _f(v):
    try:
        return float(v) if v not in (None, "") else 0.0
    except (TypeError, ValueError):
        return 0.0


def has_inputs(f):
    if not f:
        return False
    return bool(_f(f.get("users_impacted")) and _f(f.get("time_saved_minutes")) and _f(f.get("occurrences"))) or bool(
        _f(f.get("override_hours")) or _f(f.get("additional_benefits")) or _f(f.get("override_gross_benefit"))
    )


def compute(f):
    f = f or {}
    weeks = _f(f.get("working_weeks")) or 48
    period = f.get("occurrence_period") or "week"
    per_year = {"week": weeks, "month": 12, "day": weeks * 5, "year": 1}.get(period, weeks)
    adoption = (_f(f.get("adoption_pct")) if f.get("adoption_pct") not in (None, "") else 100) / 100
    overlap = _f(f.get("overlap_pct")) / 100
    hours = _f(f.get("users_impacted")) * (_f(f.get("time_saved_minutes")) / 60) * _f(f.get("occurrences")) * per_year
    hours = hours * adoption * (1 - overlap)
    if _f(f.get("override_hours")):
        hours = _f(f.get("override_hours"))
    rate = _f(f.get("hourly_rate"))
    labor = hours * rate
    gross = labor + _f(f.get("additional_benefits"))
    if _f(f.get("override_gross_benefit")):
        gross = _f(f.get("override_gross_benefit"))
    impl = _f(f.get("implementation_cost"))
    opex = _f(f.get("annual_maintenance_cost"))
    net = gross - opex
    realization = (_f(f.get("first_year_realization_pct")) if f.get("first_year_realization_pct") not in (None, "") else 100) / 100
    fy_gross = gross * realization
    fy_cost = impl + opex
    fy_net = fy_gross - impl - opex
    roi = (fy_net / fy_cost * 100) if fy_cost > 0 else None
    payback = (impl / (net / 12)) if net > 0 and impl > 0 else (0 if net > 0 else None)
    growth = _f(f.get("growth_pct")) / 100
    years, cum = [], 0
    for i in range(3):
        b = fy_gross if i == 0 else gross * ((1 + growth) ** i)
        c = fy_cost if i == 0 else opex
        cum += b - c
        years.append({"year": i + 1, "benefit": round(b, 2), "cost": round(c, 2), "net": round(b - c, 2), "cumulative": round(cum, 2)})
    return {
        "annual_hours": round(hours, 1),
        "labor_value": round(labor, 2),
        "gross_benefit": round(gross, 2),
        "net_annual_benefit": round(net, 2),
        "first_year_net": round(fy_net, 2),
        "first_year_roi": round(roi, 1) if roi is not None else None,
        "payback_months": round(payback, 1) if payback is not None else None,
        "three_year": years,
        "three_year_value": round(cum, 2),
        "implementation_cost": impl,
        "annual_cost": opex,
    }


def counts_as_savings(b):
    return b.get("category") not in NON_DIRECT_CATEGORIES or bool(b.get("monetized_defensible"))
