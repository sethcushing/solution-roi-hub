from datetime import datetime, timezone

AREAS = ["Manufacturing & Plant Operations", "Installation & Data Center Operations", "Enterprise Transformation & Governance", "Shared Design Framework"]
MFG, DC, ENT, FW = AREAS
UNCONFIRMED = "Status to Confirm"
OLD_UNCONFIRMED = "Developed / Scoped — Status to Confirm"
LEAD = "Seth Cushing"
REQ_ORG = "Vertiv Executive & Plant Leadership"
CHILD = ["stakeholders", "deployments", "solution_kpis", "kpi_measurements", "benefits", "scenarios", "updates", "opportunities", "workflow_history"]

# number, existing seed n (or None), name, area, category, description, kpis, extra
APPS = [
    (1, None, "Vertiv Plant Atlas", MFG, "Web Application", "Digital plant ID cards containing facility size, products, employees, leadership, KPI owners, expansion projects, launches, and PET team members. Designed to integrate with SharePoint and organizational data.", ["Adoption percentage", "Active users", "Data accuracy"], {"systems_integrated": "SharePoint; organizational data"}),
    (2, None, "Pelzer Capacity Command Center", MFG, "Web Application", "Interactive manufacturing floor-space planning for Pelzer 1–3. Visualizes bays, program assignments, space utilization, capacity forecasts, and production constraints.", ["Capacity utilization", "Manual planning hours"], {"sites": ["Pelzer"]}),
    (3, None, "Vertiv Warehouse & Inventory Management", MFG, "Web Application", "Tracks materials, components, equipment, inventory locations, and program assignments across Pelzer 1–4, including interactive warehouse maps.", ["Data accuracy", "Material readiness", "Manual processing hours"], {"sites": ["Pelzer"]}),
    (4, None, "Pelzer Truck Logistics Tracker", MFG, "Web Application", "Manages incoming trucks, shipment contents, plant assignments, unloading bays, and truck diversions across Pelzer facilities.", ["On-time delivery", "Manual coordination hours"], {"sites": ["Pelzer"]}),
    (5, 2, "Program Execution Team (PET)", MFG, "Web Application", "Agile-based manufacturing execution platform for program tracking, daily standups, issue management, material readiness, change orders, and production milestones.", [], {"solution_type": "Application"}),
    (6, 1, "Program Command Center (PCC)", MFG, "Web Application", "Centralized operational visibility across plants, programs, production schedules, material readiness, risks, issues, and execution KPIs.", [], {}),
    (7, 18, "Vertiv BOM Studio", MFG, "Web Application", "Engineering bill-of-materials management connecting product configurations, components, drawings, procurement, revisions, and manufacturing release.", [], {}),
    (8, None, "Plant Revenue Recognition Command Center", MFG, "Data & Analytics", "Tracks plant-level revenue forecasts, pull-ins, push-outs, revenue risks, dependencies, and recovery actions.", ["Revenue forecast accuracy", "Revenue timing changes", "Manual reporting hours"], {"roi_drivers": "Reduced manual reporting effort. Tracked revenue is Revenue Enablement and is never counted as savings."}),
    (9, 20, "SOC Revenue Operations Command Center", MFG, "Workflow Automation", "Digitalizes SOC reviews with backlog tracking, revenue outlooks, forecast changes, operational risks, and executive reporting.", [], {}),
    (10, 17, "Demand & Supply Capacity Planning", MFG, "Data & Analytics", "Compares production demand against manufacturing capacity across plants and business units to identify bottlenecks, shortages, and allocation opportunities.", [], {}),
    (11, 5, "DS9 SmartRun Installation Tracker", DC, "Web Application", "Tracks SmartRun and Power Skid installations by customer site, suite, data hall, equipment unit, activity, milestone, and completion status.", [], {}),
    (12, None, "Vertiv Installation Intelligence (VII)", DC, "AI Automation", "Automates electrical panel-schedule generation using equipment data, load lists, drawings, containment assignments, and validation rules.", ["Manual processing hours", "Error rate"], {"ai_enabled": True}),
    (13, None, "Data Center Installation Portfolio Tracker", DC, "Web Application", "Enterprise-wide visibility across data center installation projects, including schedules, equipment counts, progress, milestones, and risks.", ["Schedule variance", "Installation completion percentage", "Manual reporting hours"], {}),
    (14, None, "Work Instruction Extraction Engine", DC, "AI Automation", "AI-powered extraction of manufacturing steps, product numbers, components, and instructions from PDF work instructions into structured CSV datasets.", ["Manual processing hours", "Data accuracy"], {"ai_enabled": True}),
    (15, 3, "Intelligent Intake Engine (IIE)", ENT, "Workflow Automation", "Oracle Sales Cloud-integrated intake platform providing opportunity visibility, intelligent search, notifications, and sales-to-operations coordination.", [], {}),
    (16, None, "MPDI / NPDI Gating Platform", ENT, "Web Application", "Manages product development from intake through prototype, pilot, and production, including approvals, documentation, governance, and AI assistance.", ["Gate approval cycle time", "Documentation completeness", "Manual coordination hours"], {"ai_enabled": True}),
    (17, None, "Vertiv Solution Value Hub", ENT, "Web Application", "Centralized digital solution registry tracking applications, sponsors, owners, KPIs, investment, ROI, implementation status, and business value.", ["Documentation completeness", "Adoption percentage"], {}),
    (18, None, "Vertiv AI Center of Excellence", ENT, "Digital Transformation", "Enterprise AI governance and enablement platform managing AI initiatives, applications, agents, adoption, standards, and organizational capabilities.", ["AI solutions inventoried", "Governance completion", "AI adoption"], {}),
    (19, None, "Vertiv Project Management Platform", ENT, "Web Application", "Modern project execution application supporting Agile boards, milestones, schedules, dependencies, risks, reporting, and portfolio visibility.", ["Program milestone adherence", "Manual reporting hours"], {}),
    (20, None, "Vertiv Team Travel Tracker", ENT, "Web Application", "Coordinates employee travel, plant visits, PTO, site presence, scheduling conflicts, and leadership visibility.", ["Manual coordination hours"], {}),
    (21, None, "Vertiv Enterprise Design System", FW, "Other", "Reusable industrial glassmorphism styling with Vertiv orange, black, charcoal, gray, and white; Manrope and IBM Plex Sans typography; modern dashboard tiles; responsive layouts; and light/dark themes.", ["Adoption percentage"], {"solution_type": "Design Framework"}),
]


async def rename_unconfirmed(db):
    await db.solutions.update_many({"lifecycle_status": OLD_UNCONFIRMED}, {"$set": {"lifecycle_status": UNCONFIRMED}})
    cfg = await db.config.find_one({"key": "lifecycle_statuses"})
    if cfg and any(x["name"] == OLD_UNCONFIRMED for x in cfg["items"]):
        items = [{**x, "name": UNCONFIRMED} if x["name"] == OLD_UNCONFIRMED else x for x in cfg["items"]]
        await db.config.update_one({"key": "lifecycle_statuses"}, {"$set": {"items": items}})


async def apply_portfolio_v3(db, sid, kid, build_solution, S):
    if await db.seed_meta.find_one({"key": "migration:portfolio_v3"}):
        return
    now = datetime.now(timezone.utc).isoformat()
    keep = {n for _, n, *_ in APPS if n}
    for doc in await db.solutions.find({"seeded": True}, {"id": 1}).to_list(1000):
        if doc["id"] not in {sid(n) for n in keep}:
            await db.solutions.delete_one({"id": doc["id"]})
            for c in CHILD:
                await db[c].delete_many({"solution_id": doc["id"]})
    for key, items in (("portfolio_areas", AREAS),):
        await db.config.update_one({"key": key}, {"$set": {"key": key, "items": items, "updated_at": now}}, upsert=True)
    cfg = await db.config.find_one({"key": "lifecycle_statuses"})
    if cfg and UNCONFIRMED not in {x["name"] for x in cfg["items"]}:
        await db.config.update_one({"key": "lifecycle_statuses"}, {"$set": {"items": cfg["items"] + [{"name": UNCONFIRMED, "phase": "validation"}]}})
    for num, n, name, area, cat, desc, kpis, extra in APPS:
        code = f"SVH-{num:03d}"
        if n:
            doc = await db.solutions.find_one({"id": sid(n)})
            if not doc:
                continue
            owners = {**(doc.get("owners") or {}), "product_owner": doc.get("owners", {}).get("product_owner") or LEAD, "requesting_org": REQ_ORG}
            await db.solutions.update_one({"id": sid(n)}, {"$set": {"code": code, "name": name, "portfolio_area": area, "category": cat, "short_description": desc,
                                                                      "description": desc, "proposed_solution": desc, "owners": owners, "updated_at": now, **extra}})
            continue
        new_id = f"sol-{100 + num}"
        if await db.solutions.find_one({"id": new_id}):
            continue
        base = build_solution(S(100 + num, name, cat, area, UNCONFIRMED, desc, [], "", kpis, owners={"product_owner": LEAD, "requesting_org": REQ_ORG}, short=desc))
        base.update({"id": new_id, "code": code, "portfolio_area": area, "featured": False, **extra})
        base["provenance"].update({"description": "Confirmed", "ownership": "Confirmed", "status": "Pending Validation"})
        await db.solutions.insert_one(base)
        for i, k in enumerate(kpis):
            await db.solution_kpis.insert_one({"id": f"sk-{new_id}-{i}", "solution_id": new_id, "kpi_id": kid(k), "baseline": None, "target": None, "current": None,
                                               "attribution_pct": 100, "is_primary": i == 0, "provenance": "Pending Validation", "notes": "", "created_at": now, "updated_at": now})
        await db.stakeholders.insert_one({"id": f"st-{new_id}-lead", "solution_id": new_id, "name": LEAD, "role": "Lead / Builder", "organization": REQ_ORG,
                                          "responsibility": "Designs and builds the application", "provenance": "Confirmed", "created_at": now, "updated_at": now})
    await db.seed_meta.insert_one({"key": "migration:portfolio_v3", "at": now})
