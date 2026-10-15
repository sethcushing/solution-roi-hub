from datetime import datetime, timezone

AS_OF = "2026-10-16"
SRC = "Source: RED Initiative Status deck, as of 10/16/2026"
REMOVED = [4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
CHILD = ["stakeholders", "deployments", "solution_kpis", "kpi_measurements", "benefits", "scenarios", "updates", "opportunities", "workflow_history"]
GREEN = {"overall": "Green", "scope": "Green", "schedule": "Green", "budget": "Green", "resource": "Green"}
LIFECYCLE_ADD = [
    {"name": "Design", "phase": "development"}, {"name": "Build Complete", "phase": "development"},
    {"name": "Rollout Planning", "phase": "development"}, {"name": "Pilot", "phase": "pilot"},
    {"name": "Scaling", "phase": "production"}, {"name": "Live · Scaling", "phase": "production"},
    {"name": "Moved to FORGE", "phase": "transferred"},
]


def M(name, status, due):
    return {"name": name, "status": status, "due": due}


def R(t, desc, impact, owner, status="Open"):
    return {"type": t, "description": desc, "impact": impact, "owner": owner, "status": status}


# n -> patch (applied once); new solutions 18-20 are created by the base seed
PATCHES = {
    1: dict(name="Program Command Center (PCC): Enablement Layer", lifecycle_status="Scaling",
            short_description="The application layer that gives PET one live view of schedule, risk and execution.",
            strategic_objective="The application layer that enables PET: one live, central place for program teams to run schedule, materials, engineering changes and risk end-to-end.",
            latest_progress="Live across Pelzer and Monterrey programs. Integrated with Oracle ERP (materials) and PD Cloud (EBOM changes); now the central layer for end-to-end execution. All Pelzer programs going live; all Monterrey programs live except QTS and EdgeConneX (plan underway to activate them). Major win with the operations tier process: live view of line progression across lines and builds (still rolling out).",
            next_steps="Expand into the Power BU; onboard NPDI programs across the board. Finalize Pelzer and Monterrey rollout of live line progress by station and activity, from start through wrap and ship.",
            systems_integrated="Oracle ERP (materials); PD Cloud (EBOM changes)", sites=["Pelzer", "Monterrey"], sites_impacted=2,
            owners_patch={"business_sponsor": "Global BU Leaders (led by Doug Banks), Greg Lassen, Sebastian Guery", "product_owner": "Seth Cushing"},
            milestones=[M("Monterrey pilot (Moses Lake)", "Completed", "Jun"), M("Monterrey go-live", "Completed", "Jul"), M("Oracle ERP integration", "Completed", "10/14"),
                        M("PD Cloud integration", "In Progress", "10/15"), M("Power BU expansion", "Planned", "11/1"), M("NPDI program onboarding", "Planned", "11/15")],
            raid=[R("D", "Power BU expansion follows PET site confirmation", "M", "All")]),
    2: dict(name="Program Execution Team (PET): Way of Working", lifecycle_status="Scaling",
            short_description="One standard Agile way of running programs across BUs, regions and plants.",
            strategic_objective="One standard Agile way of running programs across BUs, regions and plants: a consistent, scalable execution model, enabled digitally by the Program Command Center.",
            latest_progress="Buy-in secured from Mike Resha's leadership team. PET process now built into Tier 3, bringing accountability across organizational leaders. 18 core programs across Thermal and IS already operating with PET ways of working.",
            next_steps="Present to Mike Resha directly next week. Confirm Power BU launch site (likely Mexicali) with Mike Resha's team. Accelerated rollout via on-site workshops by global region (plan in progress).",
            program="18 core programs across Thermal and IS",
            owners_patch={"business_sponsor": "Greg Lassen, Sebastian Guery", "product_owner": "Jenny Strange (PET Playbook v2 Program)", "process_owner": "Seth Cushing (Agile Coaching)"},
            milestones=[M("Executive review with Mike Resha", "Planned", "10/21"), M("Operational and BU leadership buy-in", "In Progress", "10/23"), M("Regional workshop rollout plan", "In Progress", "End of Oct"),
                        M("Power BU launch", "Planned", "Early Nov"), M("PET Playbook v2", "In Progress", "TBD"), M("Playbook ready for regional workshops", "Planned", "TBD")],
            raid=[R("D", "Power BU site pending alignment with Mike Resha", "M", "All"), R("A", "Faster rollout relies on leader accountability via PCC", "M", "Greg, Seth, Sebastian")]),
    3: dict(name="Intelligent Intake Engine", lifecycle_status="Pilot",
            short_description="One consistent source of customer opportunity info, replacing scattered emails and files.",
            strategic_objective="One consistent way to capture customer opportunity information, replacing details scattered across emails and one-off files.",
            latest_progress="Chiller pilot underway with the Vertiv Chiller Sales team: 51 users onboarded, 83% have actively logged into the app, more than 10 chiller opportunities entered since the first one last week.",
            next_steps="Expand to LVOs for thermal opportunities; complete InfoSec review for external application access; review potential IS expansion with Doug Banks.",
            users_impacted=51, business_unit="Thermal", program="Chiller Sales pilot",
            owners_patch={"business_sponsor": "TBD; reviewing with Doug Banks for potential IS expansion", "product_owner": "Seth Cushing"},
            milestones=[M("Chiller Sales pilot launch", "Completed", "9/21"), M("50+ active pilot users", "Completed", "10/14"), M("InfoSec review for external access", "Planned", "10/21"), M("LVO expansion (thermal)", "Planned", "10/29")],
            raid=[R("D", "LVO expansion depends on InfoSec approval", "M", "Seth Cushing, John Holman"), R("I", "Business sponsor not yet confirmed", "M", "Seth Cushing, John Holman")]),
    5: dict(name="Data Center Installation Tracker (NVIDIA DS9 Pilot)", lifecycle_status="Live · Scaling",
            short_description="Replace Excel install schedules with one platform for install, inventory and risk visibility.",
            strategic_objective="Replace Excel installation micro-schedules with one digital execution platform: real-time visibility into install progress, inventory, material movement and risk across data center deployments.",
            latest_progress="Pilot live after NVIDIA leadership demo (strong feedback and active team adoption). Finalizing requirements with NVIDIA and DLR leadership teams; training GC and functional contractors on site. Compass onboarding in progress; Stack, Meta and Hut 8 in planning. Oracle ERP integrated for live material and end-to-end shipment tracking.",
            next_steps="Onboard Compass sites next: Phoenix, Jackson and Chicago. Finalize Oracle ERP integration for real-time material tracking and live shipment view.",
            systems_integrated="Oracle ERP (materials, shipment tracking)", customer="NVIDIA",
            owners_patch={"business_sponsor": "Doug Banks", "product_owner": "Seth Cushing"},
            milestones=[M("NVIDIA DS9 pilot go-live", "Completed", "10/16"), M("Oracle ERP and shipment tracking", "In Progress", "10/23"),
                        M("Compass: Phoenix, Jackson, Chicago", "In Progress", "11/13"), M("Stack and Meta onboarding", "In Planning", "TBD")],
            raid=[]),
    17: dict(name="Demand & Supply Management App", lifecycle_status="Design",
             short_description="Better demand and supply visibility with less manual tracking.",
             strategic_objective="Improve demand and supply visibility, planning coordination and decision-making, while reducing reliance on manual tracking and disconnected processes.",
             latest_progress="Initial discovery session held 10/13; proof of concept built and completed 10/14; initial solution design underway. Scope review with Alicia Hammersmith moved to Friday. Can ship quickly.",
             next_steps="Finalize requirements and direction by end of next week. Decide between a PCC module and a standalone app.",
             owners_patch={"business_sponsor": "Alicia Hammersmith", "product_owner": "Seth Cushing"},
             milestones=[M("Initial discovery session", "Completed", "10/13"), M("Proof of concept build", "Completed", "10/14"), M("Scope and plan review", "Planned", "10/15"), M("Requirements and final direction", "Planned", "10/23")],
             raid=[]),
    18: dict(latest_progress="Defining the rollout plan for the remaining users.", next_steps="Finalize rollout to remaining users.",
             strategic_objective="Replace fragmented systems and manual workarounds with clear readiness signals.",
             owners_patch={"business_sponsor": "Greg Lassen"}, milestones=[], raid=[]),
    19: dict(latest_progress="Now led by FORGE; full update provided in the FORGE status.", next_steps="See FORGE update.",
             strategic_objective="One human-centric app across ETO Workbench, Item Workbench and the EBOM/MBOM rules engine.",
             owners_patch={"business_sponsor": "Greg Lassen, Christian Scarpa", "delivery_lead": "FORGE"}, milestones=[], raid=[]),
    20: dict(latest_progress="MVP application completed 10/12, digitizing daily through quarterly SOC reviews. Reviewing with identified plant leaders; supported this week's live SOC review to hear directly from plant users.",
             next_steps="Close out plant leader reviews and apply adjustments by 10/21; demonstrate to global plant leadership; then training and onboarding across plants (timing TBD).",
             strategic_objective="Digitize and standardize daily, weekly, monthly and quarterly SOC reviews: less manual admin, better operational visibility and consistent reporting across plants.",
             owners_patch={"business_sponsor": "Dan Idings", "product_owner": "Seth Cushing"},
             milestones=[M("MVP application build", "Completed", "10/12"), M("Live SOC review with plant users", "Completed", "10/15"), M("Plant leader reviews and feedback", "In Progress", "TBD"),
                         M("Adjustments from feedback", "Planned", "10/21"), M("Global plant leadership demo", "Planned", "TBD"), M("Training and onboarding", "Planned", "TBD")],
             raid=[]),
}

# (n, dep_id or None, site, status, date, region, notes, actual_adoption)
DEPLOYMENTS = [
    (1, "dep-000", "Monterrey", "Live", None, "Americas", "All Monterrey programs live except QTS and EdgeConneX; plan underway to activate them.", None),
    (1, "dep-001", "Pelzer", "Active Rollout", None, "Americas", "All Pelzer programs going live.", None),
    (1, "dep-002", "Power BU", "Planned", "2026-11-01", "", "Launch PCC with the PET Power BU rollout.", None),
    (1, None, "NPDI programs", "Planned", "2026-11-15", "", "Onboard NPDI programs so new products run in PCC from day one.", None),
    (2, None, "Thermal & IS core programs (18)", "Active Rollout", None, "", "18 core programs across Thermal and IS operating with PET ways of working.", None),
    (2, None, "Power BU (likely Mexicali)", "Planned", None, "Americas", "Launch site to be confirmed with Mike Resha's team; target early November.", None),
    (3, None, "Chiller Sales pilot", "Pilot", "2026-09-21", "", "51 users onboarded; 83% have actively logged in.", 83),
    (3, None, "LVOs (thermal opportunities)", "Planned", "2026-10-29", "", "Depends on InfoSec approval for external access.", None),
    (5, "dep-006", "NVIDIA DS9", "Live", "2026-10-16", "", "Pilot live after NVIDIA leadership demo.", None),
    (5, None, "Compass — Phoenix", "Discovery", None, "Americas", "Onboarding in progress; target 11/13.", None),
    (5, None, "Compass — Jackson", "Discovery", None, "Americas", "Onboarding in progress; target 11/13.", None),
    (5, None, "Compass — Chicago", "Discovery", None, "Americas", "Onboarding in progress; target 11/13.", None),
    (5, None, "Stack", "Planned", None, "", "In planning.", None),
    (5, None, "Meta", "Planned", None, "", "In planning.", None),
    (5, None, "Hut 8", "Planned", None, "", "In planning.", None),
]

OPP_PATCH = {
    "opp-000": {"description": "Expand into the Power BU and onboard NPDI programs", "potential_sites": "Power BU; NPDI programs"},
    "opp-001": {"description": "Onboard additional data center customers and programs", "potential_sites": "Compass (Phoenix, Jackson, Chicago); Stack; Meta; Hut 8"},
    "opp-002": {"description": "Expand to LVOs for thermal opportunities and potential IS expansion", "potential_sites": "LVOs (thermal); Infrastructure Solutions"},
    "opp-003": {"description": "Power BU launch and on-site workshops by global region", "potential_sites": "Power BU (likely Mexicali); global regions"},
}
NEW_OPP = {"solution_id": "sol-020", "description": "Training and onboarding across plants after global plant leadership demo", "potential_sites": "All plants (timing TBD)",
           "reusability": "High", "technical_readiness": 4, "business_readiness": 3, "priority": "Medium", "incremental_value": None, "owner": "Seth Cushing"}

# (n, kpi name, current, note)
KPI_ACTUALS = [(3, "Active users", 51, "51 users onboarded in Chiller pilot"), (3, "Adoption percentage", 83, "83% of pilot users have actively logged in"),
               (3, "Opportunities processed", 10, "More than 10 chiller opportunities entered since the first one last week"),
               (2, "Number of active programs", 18, "18 core programs across Thermal and IS")]


CODE_ORDER = [18, 19, 2, 1, 5, 20, 17, 3]


async def apply_codes_v2(db, sid):
    if await db.seed_meta.find_one({"key": "migration:codes_v2"}):
        return
    for i, n in enumerate(CODE_ORDER):
        await db.solutions.update_one({"id": sid(n)}, {"$set": {"code": f"SVH-{i + 1:03d}"}})
    await db.deployments.delete_many({"id": {"$in": ["dep-003", "dep-004", "dep-005"]}})
    await db.seed_meta.insert_one({"key": "migration:codes_v2", "at": _now()})


def _now():
    return datetime.now(timezone.utc).isoformat()


async def apply_portfolio_v2(db, sid, kid):
    if await db.seed_meta.find_one({"key": "migration:portfolio_v2"}):
        return
    now = _now()
    for n in REMOVED:
        await db.solutions.delete_one({"id": sid(n)})
        for c in CHILD:
            await db[c].delete_many({"solution_id": sid(n)})
    cfg = await db.config.find_one({"key": "lifecycle_statuses"})
    if cfg:
        names = {x["name"] for x in cfg["items"]}
        await db.config.update_one({"key": "lifecycle_statuses"}, {"$set": {"items": cfg["items"] + [x for x in LIFECYCLE_ADD if x["name"] not in names]}})
    for n, p in PATCHES.items():
        p = dict(p)
        owners_patch = p.pop("owners_patch", {})
        doc = await db.solutions.find_one({"id": sid(n)})
        if not doc:
            continue
        owners = {**(doc.get("owners") or {}), **owners_patch}
        prov = {**(doc.get("provenance") or {}), "status": "Confirmed", "ownership": "Confirmed", "deployment": "Confirmed", "description": "Confirmed"}
        await db.solutions.update_one({"id": sid(n)}, {"$set": {**p, "owners": owners, "provenance": prov, "health": GREEN, "status_as_of": AS_OF,
                                                                  "featured": n in (1, 2, 3, 5), "updated_at": now}})
        await db.stakeholders.delete_many({"solution_id": sid(n), "name": "Pending Confirmation"})
        for role, who in (("Business Sponsor", owners.get("business_sponsor")), ("Lead", owners.get("product_owner"))):
            if who and not who.startswith("TBD"):
                await db.stakeholders.insert_one({"id": f"st-v2-{n:03d}-{role[:4].lower()}", "solution_id": sid(n), "name": who, "role": role,
                                                  "organization": "", "responsibility": "", "provenance": "Confirmed", "created_at": now, "updated_at": now})
        if p.get("latest_progress"):
            await db.updates.insert_one({"id": f"upd-v2-{n:03d}", "solution_id": sid(n), "type": "Progress", "date": AS_OF, "title": "Status update (RED Initiative Status)",
                                         "body": f"Latest progress: {p['latest_progress']}\n\nNext steps: {p.get('next_steps', '')}\n\n{SRC}", "created_at": now, "updated_at": now})
    for i, (n, did, site, status, d, region, notes, adopt) in enumerate(DEPLOYMENTS):
        fields = {"solution_id": sid(n), "site": site, "status": status, "deployment_date": d, "region": region, "notes": notes,
                  "actual_adoption": adopt, "provenance": "Confirmed", "updated_at": now}
        if did and await db.deployments.find_one({"id": did}):
            await db.deployments.update_one({"id": did}, {"$set": fields})
        else:
            await db.deployments.insert_one({"id": did or f"dep-v2-{i:03d}", "business_unit": "", "target_adoption": None, "local_owner": "",
                                             "milestones": "", "risks": "", "created_at": now, **fields})
    for oid, patch in OPP_PATCH.items():
        await db.opportunities.update_one({"id": oid}, {"$set": {**patch, "updated_at": now}})
    if not await db.opportunities.find_one({"id": "opp-v2-soc"}):
        await db.opportunities.insert_one({"id": "opp-v2-soc", **NEW_OPP, "provenance": "Working Assumption", "created_at": now, "updated_at": now})
    for n, name, cur, note in KPI_ACTUALS:
        k = kid(name)
        link = await db.solution_kpis.find_one({"solution_id": sid(n), "kpi_id": k})
        vals = {"current": cur, "provenance": "Confirmed", "notes": f"{note}. {SRC}", "updated_at": now}
        if link:
            await db.solution_kpis.update_one({"id": link["id"]}, {"$set": vals})
        else:
            await db.solution_kpis.insert_one({"id": f"sk-v2-{n:03d}-{k}", "solution_id": sid(n), "kpi_id": k, "baseline": None, "target": None,
                                               "attribution_pct": 100, "is_primary": False, "created_at": now, **vals})
        await db.kpi_measurements.insert_one({"id": f"m-v2-{n:03d}-{k}", "solution_id": sid(n), "kpi_id": k, "date": AS_OF, "value": cur, "note": note,
                                              "created_at": now, "updated_at": now})
    await db.seed_meta.insert_one({"key": "migration:portfolio_v2", "at": now})
