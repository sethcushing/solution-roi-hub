from datetime import datetime, timezone
from portfolio_v2 import apply_portfolio_v2, apply_codes_v2
from portfolio_v3 import apply_portfolio_v3, rename_unconfirmed

PV = "Pending Validation"

CONFIG = {
    "categories": ["Web Application", "AI Agent", "AI Automation", "Business Process Improvement", "Data & Analytics",
                   "Workflow Automation", "Enterprise Integration", "Operational Excellence", "Digital Transformation", "Other"],
    "lifecycle_statuses": [
        {"name": "Concept / Development", "phase": "concept"},
        {"name": "Discovery / Prototype", "phase": "concept"},
        {"name": "Solution Development", "phase": "development"},
        {"name": "Solution Development / Validation Required", "phase": "development"},
        {"name": "Pilot / Expansion", "phase": "pilot"},
        {"name": "Production / Enhancement", "phase": "production"},
        {"name": "Rollout / Expansion", "phase": "production"},
        {"name": "Active / Expanding", "phase": "production"},
        {"name": "Existing Solution / Validation Required", "phase": "validation"},
        {"name": "Existing Solution / Expansion Opportunity", "phase": "validation"},
        {"name": "Retired", "phase": "retired"},
    ],
    "business_units": ["Thermal", "Power", "Infrastructure Solutions", "Global Processes", "Enterprise-wide"],
    "sites": ["Monterrey", "Pelzer", "Moses Lake"],
    "programs": ["NVIDIA DS9", "Moses Lake Program", "Stack Miner"],
    "regions": ["Americas", "EMEA", "APAC", "Global"],
    "functions": ["Operations", "Manufacturing", "Engineering", "Supply Chain", "Sales", "Finance", "Program Management",
                  "Product Development", "IT / Digital", "Data Governance"],
    "priorities": ["Critical", "High", "Medium", "Low"],
    "value_categories": ["Labor Productivity", "Process Efficiency", "Cost Avoidance", "External Vendor Replacement",
                         "Working Capital Improvement", "Quality Improvement", "Scrap / Rework Reduction",
                         "Schedule Acceleration", "Revenue Enablement", "Risk Reduction", "Capacity Improvement"],
    "deployment_statuses": ["Planned", "Discovery", "Pilot", "Active Rollout", "Live", "Paused", "Retired"],
    "kpi_categories": ["Operational Execution", "Process Efficiency", "Application Performance", "Business Value"],
    "labor_rates": [{"name": "Default loaded rate (illustrative)", "rate": 75}],
    "financial_defaults": {"hourly_rate": 75, "working_weeks": 48, "adoption_pct": 100, "first_year_realization_pct": 100, "growth_pct": 0},
}

# name: (category, unit, definition)
KPIS = {
    "CO / CCO cycle time": ("Operational Execution", "days", "Elapsed time from change order / customer change order initiation to closure."),
    "Purchase order readiness": ("Operational Execution", "%", "Share of required purchase orders placed and ready by the needed date."),
    "Schedule adherence": ("Operational Execution", "%", "Share of scheduled activities completed on plan."),
    "On-time delivery": ("Operational Execution", "%", "Share of deliveries completed on or before the committed date."),
    "Issue resolution time": ("Operational Execution", "days", "Average time from issue logging to resolution."),
    "Program milestone adherence": ("Operational Execution", "%", "Share of program milestones achieved on the planned date."),
    "Manufacturing lead time": ("Operational Execution", "days", "Time from order release to manufacturing completion."),
    "Open action aging": ("Operational Execution", "days", "Average age of open action items."),
    "Number of escalations": ("Operational Execution", "count", "Escalations raised during the measurement period."),
    "Number of active programs": ("Application Performance", "count", "Programs actively managed in the solution."),
    "Backlog throughput": ("Operational Execution", "items/week", "Backlog items completed per week."),
    "Blocker resolution time": ("Operational Execution", "days", "Average time to clear a blocker."),
    "Sprint completion": ("Operational Execution", "%", "Share of committed sprint items completed."),
    "Program delivery performance": ("Operational Execution", "%", "Share of programs delivered to plan."),
    "Manual reporting hours": ("Process Efficiency", "hours/month", "Hours spent manually preparing status and reporting."),
    "Manual processing hours": ("Process Efficiency", "hours/month", "Hours spent on manual processing steps."),
    "Workflow cycle time": ("Process Efficiency", "days", "End-to-end time to complete the workflow."),
    "Automation rate": ("Process Efficiency", "%", "Share of process steps executed automatically."),
    "Approval turnaround": ("Process Efficiency", "days", "Average time to complete an approval."),
    "Rework rate": ("Process Efficiency", "%", "Share of items requiring rework."),
    "Intake cycle time": ("Process Efficiency", "days", "Time from intake submission to completed processing."),
    "Manual entry minutes saved": ("Process Efficiency", "minutes/intake", "Data-entry minutes avoided per intake through prepopulation."),
    "Intake completion rate": ("Process Efficiency", "%", "Share of intakes submitted complete on first pass."),
    "Opportunities processed": ("Application Performance", "count", "Opportunities processed through the intake workflow."),
    "Active users": ("Application Performance", "users", "Distinct users active in the period."),
    "Adoption percentage": ("Application Performance", "%", "Active users divided by targeted users."),
    "Transactions processed": ("Application Performance", "count", "Transactions processed in the period."),
    "Application uptime": ("Application Performance", "%", "Share of time the application is available."),
    "Response time": ("Application Performance", "ms", "Median page or API response time."),
    "Error rate": ("Application Performance", "%", "Share of transactions resulting in an error."),
    "Gate approval cycle time": ("Process Efficiency", "days", "Time from gate submission to gate decision."),
    "Initiatives by gate": ("Operational Execution", "count", "Number of initiatives currently in each gate."),
    "Delayed approvals": ("Process Efficiency", "count", "Gate approvals past their target decision date."),
    "Documentation completeness": ("Process Efficiency", "%", "Share of required documents/fields completed."),
    "Time to production readiness": ("Operational Execution", "days", "Time from Gate 1 to production readiness."),
    "Manual coordination hours": ("Process Efficiency", "hours/month", "Hours spent coordinating handoffs manually."),
    "Installation completion percentage": ("Operational Execution", "%", "Installed scope divided by total planned scope."),
    "Schedule variance": ("Operational Execution", "days", "Difference between planned and actual milestone dates."),
    "Open blockers": ("Operational Execution", "count", "Unresolved blockers at period end."),
    "Data update frequency": ("Application Performance", "updates/week", "How often field status data is refreshed."),
    "Number of active sites": ("Application Performance", "count", "Sites actively tracked in the solution."),
    "BOM reconciliation time": ("Process Efficiency", "hours", "Time to reconcile engineering and production BOMs."),
    "Data accuracy": ("Process Efficiency", "%", "Share of records without discrepancies."),
    "Engineering change visibility": ("Operational Execution", "%", "Share of engineering changes visible to downstream teams."),
    "Material readiness": ("Operational Execution", "%", "Share of required material available when needed."),
    "Time spent by approval stage": ("Process Efficiency", "days", "Average dwell time per approval stage."),
    "Overdue changes": ("Process Efficiency", "count", "Changes past their target completion date."),
    "Manual follow-up hours": ("Process Efficiency", "hours/month", "Hours spent chasing status manually."),
    "Change processing throughput": ("Process Efficiency", "changes/week", "Changes completed per week."),
    "Number of critical issues": ("Operational Execution", "count", "Critical (Code Red) issues logged."),
    "Overdue issues": ("Operational Execution", "count", "Issues past their target resolution date."),
    "Escalation aging": ("Operational Execution", "days", "Average age of open escalations."),
    "Repeated issue frequency": ("Operational Execution", "count", "Issues recurring after closure."),
    "PO processing cycle time": ("Process Efficiency", "days", "Time from requisition to issued purchase order."),
    "Material shortage aging": ("Operational Execution", "days", "Average age of open material shortages."),
    "Supplier on-time delivery": ("Operational Execution", "%", "Share of supplier deliveries on time."),
    "Shortage resolution time": ("Operational Execution", "days", "Time from shortage identification to resolution."),
    "BOM creation time": ("Process Efficiency", "hours", "Time to create an engineering BOM."),
    "BOM accuracy": ("Process Efficiency", "%", "Share of BOM lines without corrections."),
    "Change incorporation time": ("Process Efficiency", "days", "Time to incorporate an engineering change into the BOM."),
    "Revenue forecast accuracy": ("Business Value", "%", "Accuracy of plant revenue forecasts vs. actual recognition (visibility metric, not savings)."),
    "Revenue timing changes": ("Operational Execution", "count", "Pull-in / push-out changes in the period."),
    "Risk resolution time": ("Operational Execution", "days", "Time to resolve identified risks."),
    "Action completion rate": ("Operational Execution", "%", "Share of action items closed on time."),
    "Production schedule adherence": ("Operational Execution", "%", "Share of production units completed on schedule."),
    "Units completed": ("Operational Execution", "units", "Production units completed in the period."),
    "Material shortage rate": ("Operational Execution", "%", "Share of units affected by material shortages."),
    "Procurement readiness": ("Operational Execution", "%", "Share of procurement items ready by need date."),
    "Manual scheduling hours": ("Process Efficiency", "hours/month", "Hours spent manually maintaining schedules."),
    "Charter preparation time": ("Process Efficiency", "hours", "Time to prepare a project charter."),
    "Approval cycle time": ("Process Efficiency", "days", "Time from submission to approval."),
    "Manual document creation hours": ("Process Efficiency", "hours/month", "Hours spent creating documents manually."),
    "Charter adoption": ("Application Performance", "%", "Share of new programs initiated with a digital charter."),
    "Action closure rate": ("Operational Execution", "%", "Share of Tier actions closed by due date."),
    "Escalation resolution time": ("Operational Execution", "days", "Time to resolve escalations."),
    "Meeting preparation time": ("Process Efficiency", "hours/week", "Time spent preparing Tier meetings."),
    "Tier meeting adoption": ("Application Performance", "%", "Share of Tier meetings run digitally."),
    "Production issue aging": ("Operational Execution", "days", "Average age of open production issues."),
    "Integration documentation coverage": ("Process Efficiency", "%", "Share of integrations documented in the hub."),
    "Data quality issue rate": ("Process Efficiency", "%", "Share of records with data quality issues."),
    "Integration onboarding time": ("Process Efficiency", "days", "Time to onboard a new integration."),
    "Data reconciliation hours": ("Process Efficiency", "hours/month", "Hours spent reconciling data across systems."),
    "Reusable integration count": ("Business Value", "count", "Integrations reused by more than one application."),
    "AI solutions inventoried": ("Application Performance", "count", "AI solutions recorded in the inventory."),
    "Governance completion": ("Process Efficiency", "%", "Share of AI solutions with completed governance review."),
    "AI adoption": ("Application Performance", "%", "Share of targeted teams actively using AI solutions."),
    "AI platform spending": ("Business Value", "USD/year", "Annual spend on AI platforms and contracts."),
    "Duplicated tools avoided": ("Business Value", "count", "Duplicate AI tools avoided through inventory visibility."),
    "Value realized": ("Business Value", "USD", "Realized financial benefit (validated by finance)."),
    "AI use-case delivery time": ("Process Efficiency", "days", "Time from AI use-case intake to delivery."),
    "Forecast accuracy": ("Business Value", "%", "Accuracy of demand forecast vs. actual demand."),
    "Demand / supply variance": ("Operational Execution", "%", "Variance between demand requirements and supply capacity."),
    "Planning cycle time": ("Process Efficiency", "days", "Time to complete a planning cycle."),
    "Capacity utilization": ("Operational Execution", "%", "Used capacity divided by available capacity."),
    "Manual planning hours": ("Process Efficiency", "hours/month", "Hours spent on manual planning activities."),
    "Shortage identification lead time": ("Operational Execution", "days", "Days of advance notice before a shortage impacts production."),
    "Hours saved": ("Business Value", "hours/year", "Annual hours saved, net of overlap."),
    "Cost avoidance": ("Business Value", "USD/year", "Costs avoided that would otherwise have been incurred."),
    "Productivity improvement": ("Business Value", "%", "Improvement in output per labor hour."),
    "ROI": ("Business Value", "%", "First-year net value divided by first-year total cost."),
    "Payback": ("Business Value", "months", "Months to recover implementation cost from net benefit."),
    "Financial benefit realized": ("Business Value", "USD", "Benefit confirmed as realized by the financial owner."),
}


def S(n, name, category, domain, status, desc, caps, value, kpis, drivers="", solution_type="Application", ai=False,
      sites=None, program="", bu="", region="", function="", context="", historical="", data_sources="", systems="",
      featured=False, owners=None, short=""):
    return dict(n=n, name=name, category=category, domain=domain, lifecycle_status=status, description=desc,
                capabilities=caps, business_value=value, kpis=kpis, roi_drivers=drivers, solution_type=solution_type,
                ai_enabled=ai, sites=sites or [], program=program, business_unit=bu, region=region,
                business_function=function, deployment_context=context, historical_context=historical,
                data_sources=data_sources, systems_integrated=systems, featured=featured, owners=owners or {}, short=short)


SOLUTIONS = [
    S(1, "Program Command Center (PCC)", "Web Application", "Enterprise Web Application / Operational Execution", "Rollout / Expansion",
      "A centralized digital environment for managing end-to-end program execution, daily operational visibility, Tier meetings, project issues, risks, dependencies, material readiness, and leadership reporting. Originally developed as the Plant Command Center and expanded conceptually into the Program Command Center to support execution across plants, business units, and major programs.",
      ["Program portfolio visibility", "Program execution boards", "Kanban workflows", "Action tracking", "Risk and issue management", "Material readiness visibility", "Tier meeting support", "Program performance dashboards", "Cross-functional escalation", "Executive reporting"],
      "Standardized execution, increased visibility, improved accountability, faster issue resolution, and reduced manual reporting.",
      ["Program milestone adherence", "Issue resolution time", "Open action aging", "Number of escalations", "Manual reporting hours", "Adoption percentage", "Number of active programs"],
      "Reduction in manual status preparation, meeting follow-up effort, issue management delays, and duplicated tracking.",
      sites=["Monterrey", "Pelzer"], bu="Power", function="Program Management", context="Initial deployment context: Monterrey, Pelzer. Additional Power BU expansion planned.",
      featured=True, owners={"business_sponsor": "Global Processes / BU Leadership", "solution_architect": "AI Practice / Solution Architecture"},
      short="Centralized program execution, Tier meetings, risks and leadership reporting."),
    S(2, "Program Execution Team (PET) Operating Model", "Business Process Improvement", "Business Process Improvement / Operational Excellence", "Active / Expanding",
      "A standardized Agile-inspired operating model for managing programs from initiation through completion, supported by daily standups, visible backlogs, cross-functional execution, escalation management, and measurable operational outcomes. This is a process improvement initiative, distinct from the Program Command Center application.",
      ["Daily standups", "Visible backlogs", "Cross-functional execution", "Escalation management", "Tier meeting integration"],
      "Increased execution discipline, reduced coordination delays, earlier risk identification, and improved program predictability.",
      ["CO / CCO cycle time", "Purchase order readiness", "Backlog throughput", "Blocker resolution time", "Sprint completion", "Program milestone adherence", "Program delivery performance"],
      "Reduced administrative coordination; less manual follow-up; reduced rework; faster decision-making; avoided schedule disruption.",
      solution_type="Operating Model", sites=["Monterrey", "Moses Lake", "Pelzer"], program="Moses Lake Program", function="Program Management",
      context="Monterrey pilot; Moses Lake program; Pelzer rollout; Tier meeting integration; expansion into additional business units.",
      historical="The Monterrey initiative demonstrated material improvement in CO / CCO cycle times, including reductions from multiweek cycles to approximately two days in reported examples. Historical observation — requires validation before it becomes a formal measured baseline.",
      featured=True, short="Agile-inspired program operating model with standups, backlogs and escalation."),
    S(3, "Intelligent Intake Engine (IIE)", "Workflow Automation", "Enterprise Application / Workflow Automation", "Production / Enhancement",
      "A centralized intelligent intake and opportunity management platform integrated with Oracle Sales Cloud. The application standardizes intake, captures opportunity information, improves process consistency, and provides a structured digital workflow.",
      ["Oracle Sales Cloud integration", "Opportunity lookup by unique ID", "Opportunity data prepopulation", "Structured intake workflows", "Dashboard reporting", "Messaging and collaboration", "Feedback collection", "Okta SSO integration", "Business rules and validation"],
      "Reduced manual opportunity data entry, improved intake quality, faster processing, greater transparency, and standardized workflows.",
      ["Intake cycle time", "Manual entry minutes saved", "Intake completion rate", "Rework rate", "Opportunities processed", "Adoption percentage", "Response time"],
      "Manual labor savings, reduced rework, and faster processing.", function="Sales",
      systems="Oracle Sales Cloud; Okta SSO", data_sources="Oracle Sales Cloud opportunity data", featured=True,
      short="Standardized opportunity intake integrated with Oracle Sales Cloud."),
    S(4, "NPDI / MPDI Gating & Governance Tool", "Web Application", "Enterprise Application / Process Governance", "Solution Development",
      "A centralized digital platform for managing new and modified product development initiatives through structured lifecycle gates: Gate 1 Intake, Prototype, Pilot, Production Readiness, Production, Sales / Commercialization.",
      ["Digital gate submissions", "Governance approvals", "Supporting documentation", "Product readiness tracking", "Business unit reviews", "Governance dashboards", "AI-assisted summaries", "Decision history"],
      "Standardized product development governance, improved accountability, increased visibility, and faster gate decisions.",
      ["Gate approval cycle time", "Initiatives by gate", "Delayed approvals", "Documentation completeness", "Time to production readiness", "Manual coordination hours"],
      "Reduced administrative work, shorter approval cycles, fewer missed handoffs, and improved process consistency.", ai=True, function="Product Development",
      short="Digital lifecycle gates and governance for product development initiatives."),
    S(5, "Data Center Installation Tracker", "Web Application", "Enterprise Application / Field Execution", "Pilot / Expansion",
      "A digital field execution and installation tracking solution originally developed for the NVIDIA DS9 program. Expanded conceptually to additional data center programs and customers, including Compass, Stack, Meta, and Hut 8.",
      ["Site-level installation tracking", "Data hall visibility", "Installation milestone management", "Mobile-friendly updates", "Installation completion status", "Project schedule tracking", "Contractor coordination", "Executive dashboards", "Risk and dependency management"],
      "Replacement of fragmented Excel micro-schedules, increased field visibility, improved installation coordination, and reduced manual status consolidation.",
      ["Installation completion percentage", "Schedule variance", "Open blockers", "Issue resolution time", "Manual reporting hours", "Data update frequency", "Number of active sites"],
      "Reduced spreadsheet management, reporting labor, coordination delays, and schedule-risk exposure.", program="NVIDIA DS9", function="Operations",
      featured=True, short="Field installation tracking replacing fragmented Excel micro-schedules."),
    S(6, "BOM Grid", "Web Application", "Enterprise Application / Manufacturing Data", "Existing Solution / Validation Required",
      "A centralized bill-of-materials visibility and management interface that consolidates engineering and production information to support program execution.",
      ["BOM visibility", "Engineering and production consolidation", "Material readiness visibility", "Manufacturing execution visibility"],
      "Improved BOM visibility, reduced manual reconciliation, faster identification of discrepancies, and stronger cross-functional coordination.",
      ["BOM reconciliation time", "Data accuracy", "Manual processing hours", "Engineering change visibility", "Material readiness"],
      "Reduced reconciliation labor, avoided rework, and improved data accuracy.", function="Engineering",
      data_sources="Product lifecycle management; ERP; Engineering BOM data; Material readiness; Manufacturing execution visibility"),
    S(7, "CO / CCO Management Dashboard", "Workflow Automation", "Workflow Automation / Process Improvement", "Existing Solution / Validation Required",
      "A centralized change order and customer change order tracking application providing process visibility, ownership, cycle-time tracking, and escalation management.",
      ["Change request tracking", "Stage timers", "Approval workflow visibility", "Aging alerts", "Bottleneck identification", "Executive reporting"],
      "Faster change processing, greater accountability, reduced administrative effort, and improved downstream readiness.",
      ["CO / CCO cycle time", "Time spent by approval stage", "Overdue changes", "Manual follow-up hours", "Change processing throughput"],
      "Reduced processing effort, rework, and avoidable delays.", function="Program Management"),
    S(8, "Code Red Tracker", "Operational Excellence", "Operational Execution / Risk Management", "Existing Solution / Validation Required",
      "A centralized escalation and critical issue management tool for high-priority operational challenges affecting program execution.",
      ["Critical issue logging", "Ownership assignment", "Priority management", "Escalation tracking", "Aging visibility", "Resolution monitoring", "Leadership dashboards"],
      "Improved issue visibility, faster escalation, reduced coordination effort, and more effective leadership intervention.",
      ["Issue resolution time", "Number of critical issues", "Overdue issues", "Escalation aging", "Manual reporting hours", "Repeated issue frequency"],
      "Reduced coordination effort and escalation delays.", function="Operations"),
    S(9, "Procurement & Material Readiness Tracker", "Web Application", "Manufacturing Application / Supply Chain", "Existing Solution / Expansion Opportunity",
      "A centralized platform for monitoring procurement status, supplier readiness, material availability, shortages, and dependencies affecting manufacturing programs.",
      ["Purchase order tracking", "Supplier status", "Material shortage management", "On-hand quantity visibility", "Procurement milestones", "Delivery risk monitoring", "Program-level material readiness"],
      "Improved supply chain visibility, faster shortage identification, reduced manual reconciliation, and better manufacturing readiness.",
      ["PO processing cycle time", "Material shortage aging", "Supplier on-time delivery", "Purchase order readiness", "Shortage resolution time", "Manual reporting hours"],
      "Reduced manual reconciliation and faster shortage resolution.", function="Supply Chain"),
    S(10, "Engineering BOM Builder", "Workflow Automation", "Engineering Application / Automation", "Existing Solution / Validation Required",
      "A digital engineering BOM creation and management capability intended to streamline engineering workflows and improve consistency of manufacturing data.",
      ["Digital BOM creation", "BOM management", "Engineering workflow streamlining"],
      "Reduced engineering administrative effort, faster BOM preparation, improved accuracy, and better downstream manufacturing readiness.",
      ["BOM creation time", "Manual processing hours", "BOM accuracy", "Rework rate", "Change incorporation time"],
      "Reduced engineering administrative effort and rework.", function="Engineering"),
    S(11, "Revenue Recognition Plant Management Board", "Data & Analytics", "Financial Operations / Enterprise Dashboard", "Solution Development / Validation Required",
      "A centralized plant-level revenue visibility and execution board used to monitor revenue recognition readiness, timing changes, dependencies, and operational risks. Important: total tracked revenue is not classified as savings.",
      ["Revenue tracking by plant", "Weekly reporting", "Pull-in / push-out monitoring", "Risks and dependencies", "Action item tracking", "Plant comparison", "Executive visibility"],
      "Improved revenue visibility, earlier risk detection, standardized reporting, and reduced manual coordination.",
      ["Revenue forecast accuracy", "Revenue timing changes", "Risk resolution time", "Manual reporting hours", "Action completion rate"],
      "Reduced manual reporting effort only. Revenue visibility is categorized as Revenue Enablement and is not treated as direct savings.", function="Finance"),
    S(12, "Production & Procurement Scheduling Tracker", "Web Application", "Manufacturing Operations / Enterprise Application", "Solution Development",
      "An integrated production and procurement tracking environment for data center infrastructure products including SmartRuns, PowerSkids, switchgear, and thermal systems.",
      ["Production unit tracking", "Procurement visibility", "Material shortage tracking", "Supplier dependencies", "Production schedule management", "Building allocation", "Project schedule visualization", "Unit-level traceability"],
      "Improved production visibility, reduced manual coordination, and earlier detection of schedule risks.",
      ["Production schedule adherence", "Units completed", "Material shortage rate", "Procurement readiness", "On-time delivery", "Manual scheduling hours"],
      "Reduced manual coordination and earlier schedule-risk detection.", program="Stack Miner", function="Manufacturing",
      context="Initial program context: Stack Miner and other data center programs."),
    S(13, "Project Charter Management Module", "Workflow Automation", "Project Governance / Workflow Automation", "Solution Development",
      "A structured digital project charter module supporting program initiation, scope definition, organization, governance, and exportable documentation.",
      ["Project overview", "Strategic objectives", "Scope of work", "Work breakdown structure", "Project organization", "Risk documentation", "Stakeholder ownership", "PDF export"],
      "Standardized project initiation, improved governance, reduced document preparation effort, and increased consistency.",
      ["Charter preparation time", "Documentation completeness", "Approval cycle time", "Manual document creation hours", "Charter adoption"],
      "Reduced document preparation effort.", function="Program Management"),
    S(14, "VOS Digital Tier Management", "Operational Excellence", "Process Improvement / Operational Excellence", "Concept / Development",
      "A digital enablement layer supporting the Vertiv Operating System and Tier management processes.",
      ["Digital Tier meetings", "Standup-style action management", "Production metrics", "Escalation visibility", "Action ownership", "Historical performance", "Cross-location visibility", "Program Command Center integration"],
      "Standardized operational management, improved visibility, reduced manual reporting, and faster issue resolution.",
      ["Action closure rate", "Escalation resolution time", "Meeting preparation time", "Tier meeting adoption", "Production issue aging", "Manual reporting hours"],
      "Reduced meeting preparation and manual reporting.", function="Operations", systems="Program Command Center"),
    S(15, "Manufacturing Data Governance Hub", "Enterprise Integration", "Data Governance / Enterprise Integration", "Concept / Development",
      "A lightweight data governance and integration inventory platform for documenting data sources, APIs, transformations, ownership, definitions, and usage across enterprise applications.",
      ["Data source inventory", "Data ownership", "API documentation", "Field definitions", "Data lineage", "Transformation tracking", "Data quality controls", "Application-to-data mapping"],
      "Improved data trust, reduced duplicated integration effort, faster application development, and stronger governance.",
      ["Integration documentation coverage", "Data quality issue rate", "Integration onboarding time", "Data reconciliation hours", "Reusable integration count"],
      "Reduced duplicated integration effort and reconciliation hours.", function="Data Governance",
      systems="Oracle ERP; Oracle Sales Cloud; Product lifecycle management systems; Manufacturing data feeds; Enterprise application APIs",
      data_sources="Oracle ERP; Oracle Sales Cloud; PLM; Manufacturing data feeds"),
    S(16, "AI Center of Excellence Platform", "Web Application", "AI Governance / Enterprise Application", "Concept / Development",
      "An enterprise AI Center of Excellence platform for tracking AI agents, AI applications, AI platforms, business ownership, investments, contracts, governance, and value realization.",
      ["AI solution inventory", "AI agent tracking", "Platform inventory", "Cost tracking", "Business sponsorship", "Governance lifecycle", "AI use-case intake", "Risk and control documentation", "AI portfolio analytics"],
      "Increased AI governance visibility, reduced duplication, improved investment management, and standardized enterprise AI adoption.",
      ["AI solutions inventoried", "Governance completion", "AI adoption", "AI platform spending", "Duplicated tools avoided", "Value realized", "AI use-case delivery time"],
      "Duplicated tool avoidance and improved investment management.", function="IT / Digital", bu="Enterprise-wide"),
    S(17, "Demand & Supply Planning Prototype", "Data & Analytics", "Supply Chain / Planning Analytics", "Discovery / Prototype",
      "An emerging demand and supply planning solution intended to improve visibility into demand requirements, supply capacity, constraints, and planning decisions.",
      ["Demand visibility", "Supply availability", "Capacity constraints", "Scenario planning", "Shortage identification", "Planning dashboards", "Demand versus supply variance"],
      "Reduced planning effort, improved decision-making, and earlier identification of capacity or supply constraints.",
      ["Forecast accuracy", "Demand / supply variance", "Planning cycle time", "Capacity utilization", "Manual planning hours", "Shortage identification lead time"],
      "Reduced planning effort and earlier constraint identification.", function="Supply Chain"),
    S(18, "BOM Command Center (Current)", "Web Application", "Engineering / Manufacturing Data", "Rollout Planning",
      "Replace fragmented systems and manual workarounds with clear readiness signals for BOM data.",
      ["BOM readiness signals", "Consolidated BOM visibility"],
      "Clear readiness signals in place of fragmented systems and manual workarounds.",
      ["BOM reconciliation time", "Material readiness", "Manual processing hours"],
      "Reduced manual workarounds and reconciliation effort.", function="Engineering",
      short="Replace fragmented systems and manual workarounds with clear readiness signals."),
    S(19, "Global BOM Command Center (APEX)", "Web Application", "Engineering / Manufacturing Data", "Moved to FORGE",
      "One human-centric app across ETO Workbench, Item Workbench and the EBOM/MBOM rules engine. Now led by FORGE.",
      ["ETO Workbench", "Item Workbench", "EBOM/MBOM rules engine"],
      "A single human-centric experience across engineering BOM tools.",
      ["BOM creation time", "BOM accuracy", "Manual processing hours"],
      "Reduced engineering administrative effort.", function="Engineering",
      systems="ETO Workbench; Item Workbench; EBOM/MBOM rules engine",
      short="One human-centric app across ETO Workbench, Item Workbench and the EBOM/MBOM rules engine."),
    S(20, "SOC Review Process: Digital Enablement", "Workflow Automation", "Operations / Process Digitization", "Build Complete",
      "Digitize and standardize daily, weekly, monthly and quarterly SOC reviews: less manual admin, better operational visibility and consistent reporting across plants.",
      ["Daily SOC reviews", "Weekly SOC reviews", "Monthly SOC reviews", "Quarterly SOC reviews", "Consistent plant reporting"],
      "Standardized SOC reviews, reduced admin effort and improved visibility.",
      ["Meeting preparation time", "Manual reporting hours", "Action completion rate"],
      "Reduced manual admin for SOC review preparation and reporting.", function="Operations",
      short="Standardize SOC reviews, cut admin effort and improve visibility."),
]

DEPLOYMENTS = [
    (1, "Monterrey", "Active Rollout", "Americas"), (1, "Pelzer", "Active Rollout", "Americas"), (1, "Additional Power BU sites", "Planned", ""),
    (2, "Monterrey", "Pilot", "Americas"), (2, "Moses Lake", "Active Rollout", "Americas"), (2, "Pelzer", "Active Rollout", "Americas"),
    (5, "NVIDIA DS9 Program", "Pilot", ""), (12, "Stack Miner Program", "Planned", ""),
]

OPPORTUNITIES = [
    (1, "Expansion across Thermal, Power, and Infrastructure Solutions", "Thermal; Power; Infrastructure Solutions", "High", 4, 3, "High"),
    (5, "Expansion across additional customers and data center construction programs", "Compass; Stack; Meta; Hut 8", "High", 3, 3, "High"),
    (3, "Expansion across additional sales organizations and regions", "Additional sales organizations and regions", "High", 4, 2, "Medium"),
    (2, "Operating model expansion into additional business units", "Additional business units", "Medium", 3, 3, "Medium"),
    (9, "Expansion to additional manufacturing programs", "Additional manufacturing programs", "Medium", 2, 2, "Medium"),
]

# solution n, name, users, minutes, occurrences, period
SCENARIOS = [
    (1, "PCC — status preparation time reduction", 50, 120, 1, "week"),
    (3, "IIE — opportunity data entry reduction", 30, 15, 10, "week"),
    (5, "DC Installation Tracker — status consolidation reduction", 20, 180, 1, "week"),
    (4, "NPDI / MPDI — gate coordination reduction", 25, 90, 1, "week"),
    (9, "Procurement Tracker — manual reconciliation reduction", 40, 60, 1, "week"),
]


def _now():
    return datetime.now(timezone.utc).isoformat()


def sid(n):
    return f"sol-{n:03d}"


def kid(name):
    return "kpi-" + "".join(c.lower() if c.isalnum() else "-" for c in name).strip("-")


def build_solution(s):
    now = _now()
    owners = {k: "" for k in ["executive_sponsor", "business_sponsor", "business_owner", "product_owner", "solution_architect",
                              "delivery_lead", "process_owner", "technical_owner", "supporting_team", "requesting_org", "requestor"]}
    owners.update(s["owners"])
    return {
        "id": sid(s["n"]), "code": f"SVH-{s['n']:03d}", "name": s["name"], "short_description": s["short"] or s["description"][:140],
        "description": s["description"], "category": s["category"], "domain": s["domain"],
        "business_problem": "", "proposed_solution": s["description"], "strategic_objective": "", "expected_outcomes": s["business_value"],
        "business_value": s["business_value"], "capabilities": s["capabilities"], "roi_drivers": s["roi_drivers"],
        "historical_context": s["historical_context"], "deployment_context": s["deployment_context"],
        "lifecycle_status": s["lifecycle_status"], "workflow_state": "Active", "priority": "", "progress_pct": None,
        "date_requested": None, "target_launch_date": None, "actual_launch_date": None,
        "owners": owners, "business_unit": s["business_unit"], "business_function": s["business_function"], "region": s["region"],
        "sites": s["sites"], "program": s["program"], "customer": "", "users_impacted": None, "sites_impacted": len(s["sites"]) or None,
        "enterprise_applicability": "", "target_users": "",
        "solution_type": s["solution_type"], "technology_stack": "", "ai_enabled": s["ai_enabled"], "data_sources": s["data_sources"],
        "systems_integrated": s["systems_integrated"], "deployment_environment": "", "dependencies": "", "support_model": "",
        "value_confidence": "", "financials": {}, "impact": {}, "featured": s["featured"],
        "provenance": {"description": "Confirmed", "status": "Historical Context", "ownership": PV, "organization": "Working Assumption",
                       "deployment": PV, "financials": PV, "kpis": PV},
        "seeded": True, "created_at": now, "updated_at": now,
    }


async def run_seed(db):
    async def once(key, coll, doc):
        if await db.seed_meta.find_one({"key": key}):
            return
        await db[coll].update_one({"id": doc["id"]}, {"$setOnInsert": doc}, upsert=True)
        await db.seed_meta.insert_one({"key": key, "at": _now()})

    now = _now()
    for key, items in CONFIG.items():
        if not await db.seed_meta.find_one({"key": f"config:{key}"}):
            await db.config.update_one({"key": key}, {"$setOnInsert": {"key": key, "items": items, "updated_at": now}}, upsert=True)
            await db.seed_meta.insert_one({"key": f"config:{key}", "at": now})
    for name, (cat, unit, d) in KPIS.items():
        await once(f"kpi:{name}", "kpis", {"id": kid(name), "name": name, "category": cat, "unit": unit, "definition": d,
                                            "frequency": "Monthly", "owner": "", "data_source": "", "method": "", "direction": "",
                                            "created_at": now, "updated_at": now})
    for s in SOLUTIONS:
        await once(f"solution:{s['n']}", "solutions", build_solution(s))
        for i, k in enumerate(s["kpis"]):
            await once(f"link:{s['n']}:{k}", "solution_kpis", {
                "id": f"sk-{s['n']:03d}-{i}", "solution_id": sid(s["n"]), "kpi_id": kid(k), "baseline": None, "target": None,
                "current": None, "attribution_pct": 100, "is_primary": i == 0, "provenance": PV,
                "notes": s["historical_context"] if (k == "CO / CCO cycle time" and s["historical_context"]) else "",
                "created_at": now, "updated_at": now})
        if s["owners"]:
            for i, (role, org) in enumerate(s["owners"].items()):
                await once(f"stake:{s['n']}:{role}", "stakeholders", {
                    "id": f"st-{s['n']:03d}-{i}", "solution_id": sid(s["n"]), "name": "Pending Confirmation",
                    "role": role.replace("_", " ").title(), "organization": org, "responsibility": "", "provenance": "Confirmed",
                    "created_at": now, "updated_at": now})
    for i, (n, site, status, region) in enumerate(DEPLOYMENTS):
        await once(f"dep:{i}", "deployments", {
            "id": f"dep-{i:03d}", "solution_id": sid(n), "site": site, "business_unit": "", "region": region, "status": status,
            "deployment_date": None, "target_adoption": None, "actual_adoption": None, "local_owner": "", "milestones": "",
            "risks": "", "notes": "Status from initial business context — Pending Validation.", "provenance": PV,
            "created_at": now, "updated_at": now})
    for i, (n, desc, targets, reuse, tech, biz, prio) in enumerate(OPPORTUNITIES):
        await once(f"opp:{i}", "opportunities", {
            "id": f"opp-{i:03d}", "solution_id": sid(n), "description": desc, "potential_sites": targets, "reusability": reuse,
            "incremental_value": None, "technical_readiness": tech, "business_readiness": biz, "priority": prio, "owner": "",
            "provenance": "Working Assumption", "created_at": now, "updated_at": now})
    for i, (n, name, users, mins, occ, period) in enumerate(SCENARIOS):
        await once(f"scn:{i}", "scenarios", {
            "id": f"scn-{i:03d}", "solution_id": sid(n), "name": name, "label": "Illustrative Scenario — Not Validated Financial Savings",
            "inputs": {"users_impacted": users, "time_saved_minutes": mins, "occurrences": occ, "occurrence_period": period,
                       "working_weeks": 48, "hourly_rate": 75, "adoption_pct": 100, "overlap_pct": 0, "implementation_cost": 0,
                       "annual_maintenance_cost": 0, "additional_benefits": 0, "growth_pct": 0, "first_year_realization_pct": 100},
            "notes": "Illustrative assumptions for demonstrating the ROI engine. Not a claimed Vertiv result.",
            "created_at": now, "updated_at": now})
    await apply_portfolio_v2(db, sid, kid)
    await apply_codes_v2(db, sid)
    await apply_portfolio_v3(db, sid, kid, build_solution, S)
    await rename_unconfirmed(db)
