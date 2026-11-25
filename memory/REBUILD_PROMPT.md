# EMERGENT PROMPT — Rebuild "Vertiv Solution Value Hub" exactly as-is

Build a full-stack web app called **Vertiv Solution Value Hub**. Use React (JavaScript/JSX) + Tailwind + shadcn/ui + lucide-react + framer-motion + recharts + SWR + jsPDF/jspdf-autotable on the frontend, and FastAPI + MongoDB (motor) on the backend. All backend routes use the /api prefix. Do not ask me design or integration questions: use everything below as the spec. Don't fabricate any financial savings, owners, dates or KPI results.

It is Seth Cushing's (Vertiv) registry of the applications he is building personally for Vertiv Executive & Plant Leadership. It tracks status, owners, KPIs, deployments, ROI and opportunities to scale.

## 1. Access
- One shared password gate, with no user accounts, SSO or roles. The password is **vertiv2026**, stored in backend env `APP_PASSWORD` (plus `JWT_SECRET`).
- POST /api/auth/login compares the password with hmac.compare_digest. On success it sets an httpOnly, secure, samesite=none JWT cookie `svh_session` (12h). Also POST /api/auth/logout and GET /api/auth/me.
- Middleware returns 401 for every /api path except /api/auth/login and /api/health.
- Rate limit: 5 failed attempts per IP per 15 minutes returns 429 (stored in a `login_attempts` collection).
- Frontend: axios withCredentials. Any 401 sends the user back to the login screen.
- Login screen: split layout. Left side has the "VERTIV" wordmark, the headline "What we build. Why it matters. **What it delivers.**" (last line orange) and the note "Internal use only · Shared-access MVP". Right side has a glass card with a password field.

## 2. Design system ("Vertiv Enterprise Design System")
- Industrial glassmorphism: frosted cards (`.glass`: translucent bg, 18px backdrop blur, 1px subtle border, soft shadow, radius 1rem), an ambient orange radial glow and a faint 48px grid on the body background.
- Colors: Vertiv Orange #FF5A00 (accents only, with hover #E04F00), black #101114, charcoal #1B1D21, dark gray #30343A, medium gray #747981, light gray #F2F3F5, white.
- Fonts: **Manrope** for headings and numbers (tabular), **IBM Plex Sans** for body text, JetBrains Mono for IDs.
- Dark mode is the default. A light/dark toggle in the top bar is saved in localStorage.
- Pills and badges never overflow: they are inline-flex, max-w-full, min-w-0, with truncated text and a title tooltip. Rows of pills wrap.
- Badge colors:
  - Value: Estimated is sky, Validated is amber, Realized is emerald, Illustrative is fuchsia.
  - Provenance: Confirmed, Historical Context, Working Assumption, Illustrative, Pending Validation.
  - Lifecycle status badge: a colored dot by phase.
- Layout: a collapsible left sidebar (state saved) with the "VERTIV / Solution Value Hub" wordmark and an orange underline. The active item gets an orange bar. On mobile the sidebar becomes a sheet.
- Sticky glass top bar with a global search trigger (⌘K), a "Present" button, the theme toggle and logout.
- Page transitions, staggered card entrance, skeleton loaders, sonner toasts, polished empty states, and data-testid on every interactive element.

## 3. Navigation / pages
1. **Executive Overview**
   - Header "Solution portfolio, *at a glance.*" with Executive PDF, Present and New intake buttons.
   - 11 animated stat cards, all computed from the DB:
     - Total solutions, with the sub-label "20 applications + 1 design framework".
     - In development, In production, Process improvements, AI-enabled.
     - Est. annual savings, Validated annual savings (shown with a Pending Validation badge when 0).
     - Est. annual hours saved, Average ROI, Business units, Plants/sites.
   - Portfolio financial chart: a recharts ComposedChart with a monthly/quarterly/annual toggle. It shows Estimated, Validated and Implementation-cost bars plus Net and Cumulative-realized lines, built from dated benefit records. When there are no records it shows an empty state.
   - Distribution donut + bar list, switchable between **Area** (default), Category, Lifecycle, Business unit, Region, Function and Technology.
   - Featured solution cards (PET, PCC, DS9, IIE).
   - Executive insights panel, rule-based: highest value, recently deployed (Live), approaching launch (within 120 days), awaiting approval, high-priority scale opportunities, missing ROI/KPI.
2. **Solution Portfolio**
   - Card view grouped into **area sections** (header + count + orange line), plus a Grid view: a sortable table with configurable columns and inline lifecycle/priority selects.
   - Search box and a Filters popover: area, category, BU, region, site, lifecycle, workflow state, AI, deployment maturity, owner contains, minimum estimated benefit.
   - CSV export and a New solution button.
   - Each card shows the code chip, AI chip, status badge, category, sponsor, owner, estimated benefit (or Pending Validation), key KPI, deployment footprint and last-updated date.
3. **New Solution Intake** — a simplified 4-step wizard with a left stepper, a progress bar and autosave (debounced 900ms; it creates a Draft on the first edit). An indicator shows "Saved hh:mm". Only the name is needed.
   1. *The basics*: name, portfolio area, type (category), and "what does it do" (short_description). A collapsible "More" holds business problem and expected outcome.
   2. *Who & where*: executive sponsor, business sponsor, lead/builder, BU, primary plant. "More" holds requestor, business owner, technical owner, function and region.
   3. *Value (optional)*: the ROI calculator. "More" holds provenance, notes and KPI linking.
   4. *Review & submit*: a summary card with "Save draft" and "Submit for review" buttons, plus a "More actions" dropdown (Approve, Return for clarification, Reject, Convert to active solution). Show the workflow history.
4. **Solution detail** (/solutions/:id)
   - Hero: code, category, domain and AI chips; the title; a lifecycle select badge; BU, sponsor, owner, launch status, workflow state and estimated annual value.
   - Hero buttons: PDF export, a workflow-actions dropdown, "open in intake" for non-active records, and delete (with a confirm dialog that cascades to children).
   - Every field is inline-editable: click the text, edit, save on Enter or blur.
   - Tabs:
     1. *Overview*: an "Initiative status" panel with five health selects (overall/scope/schedule/budget/resource: Green/Amber/Red), editable Latest progress and Next steps, a Key milestones table (name, status, due — free text) and a RAID log (type R/A/I/D, description, impact H/M/L, owner, status). Both tables support add/edit/delete in a dialog. Below that are core fields, with the rest under "More" collapsibles.
     2. *KPIs & Outcomes*: link KPIs from the library or create a custom one. Cards show baseline, target, current, a progress bar, provenance, a trend line (with a target reference line) and "add measurement", which also updates current.
     3. *Financial Impact*: estimated/validated/realized/payback cards; the ROI calculator autosaves to `solution.financials`, with a provenance select (Illustrative means excluded from totals); a benefit records table plus dialog; this solution's illustrative scenarios.
     4. *Ownership & Stakeholders*: 4 main roles plus "More roles"; stakeholder cards with CRUD.
     5. *Deployment & Adoption*: a vertical timeline with CRUD.
     6. *Technical Architecture*: solution type, AI-enabled, stack, data sources, systems integrated, dependencies, environment, support model.
     7. *Activity & Updates*: dated Progress/Decision/Risk/Note updates merged with the workflow history.
5. **Value & ROI Intelligence**
   - 6 total cards: estimated, validated, realized, implementation, ongoing, net. A note shows non-direct value tracked separately.
   - ROI and payback distribution bar charts.
   - Top value-generating solutions table with drill-down links.
   - Benefits-by-category horizontal bar chart.
   - Financial CSV export.
   - **Illustrative scenario workspace**: a list on the left and an editable ROI calculator on the right, autosaved, with a fuchsia banner "Illustrative Scenario — Not Validated Financial Savings" and a formula line. Supports new and delete.
6. **KPI Performance**
   - Library list with search and a category filter, sorted by link count.
   - Selected KPI: editable definition (name, category, unit, frequency, owner, data source, method, direction, definition).
   - Linked solutions table with editable attribution %. Show a **double-count warning** when the attribution of links that have measured values totals more than 100%.
   - Measurement history table plus a multi-series trend chart; add and delete measurements.
7. **Deployment & Adoption**: filters (region, plant, BU, solution); a Board view (7 columns: Planned, Discovery, Pilot, Active Rollout, Live, Paused, Retired; cards have a status-move select and an adoption bar) and a Timeline view; a create/edit dialog.
8. **Opportunities to Scale**
   - Recharts scatter matrix: x = technical readiness 1–5, y = business readiness 1–5, bubble size = incremental value, color = priority. Quadrant shading: "Scale now", "Build technical readiness", "Build business case".
   - Table: solution, current footprint, potential sites, reusability, incremental value, readiness scores, priority, owner, provenance. CRUD dialog.
9. **Settings**
   - Chip-list editors for business units, sites, programs, regions, functions, categories, priorities, value categories, deployment statuses and KPI categories.
   - Lifecycle statuses, each with a phase: concept, development, pilot, production, validation, transferred, retired.
   - Financial defaults (hourly rate 75, 48 weeks, adoption 100, first-year realization 100, growth 0) and labor rates.
   - JSON backup export, and import/restore (with confirmation).
   - Theme and logout buttons.
10. **Global search** (cmdk dialog): solutions, KPIs, owners/organizations, BUs, plants/sites/programs, technologies.
11. **Presentation mode** (/present, full screen, dark)
    - 7 slides: "Vertiv Application Portfolio" (Applications, Design framework, Live/scaling/piloting, Plants & sites); "Portfolio by area" (4 columns of names with phase dots, truncated, with a fixed header height); "Live & scaling" (max 5, with latest-progress snippets); "Where we're deployed" (counts per status plus max 4 rows); "Upcoming milestones" (non-completed, In Progress first, max 5); "Portfolio value" (estimated/validated/realized, with the note that nothing is assumed); "Opportunities to scale" (max 5).
    - Controls: arrow keys, nav dots, prev/next and an exit button. The header and nav sit at z-20 so they stay clickable. Content starts at pt-32 / pb-24 and never overlaps the header or dots.
12. **Exports**:
    - Portfolio CSV and Financial CSV.
    - Solution PDF and Executive PDF, generated in the browser with jsPDF. Black header band with an orange rule and the "VERTIV | SOLUTION VALUE HUB" label. Sections: overview (including latest progress and next steps), financials with provenance, benefits, KPIs, deployments. Footer: "Illustrative and pending values are not validated financial savings."

## 4. ROI engine (same formula in backend calc.py and frontend roi.js)
- **Inputs.**
  - *Basic:* users_impacted, time_saved_minutes, occurrences, occurrence_period (day/week/month/year), hourly_rate, implementation_cost, annual_maintenance_cost.
  - *Advanced (collapsible):* working_weeks, adoption_pct, overlap_pct, additional_benefits, first_year_realization_pct, growth_pct, override_hours, override_gross_benefit.
- **Annual occurrences per period:** week = weeks; month = 12; day = weeks × 5; year = 1.
- **Formulas:**
  - hours = users × minutes/60 × occurrences × annual occurrences × adoption × (1 − overlap)
  - labor = hours × rate
  - gross = labor + additional
  - net = gross − annual cost
  - first-year net = gross × realization − implementation − annual cost
  - ROI = first-year net / (implementation + annual cost) × 100
  - payback = implementation / (net / 12), only when net > 0 and implementation > 0; otherwise "—"
  - 3-year view uses growth.
- **Counting rules:**
  - A solution's estimated value = gross from financials, only if inputs exist and provenance ≠ Illustrative. Otherwise it is the sum of estimated values on its direct benefit records.
  - Validated and realized totals come only from benefit records.
  - Benefit categories Revenue Enablement, Risk Reduction and Working Capital Improvement are excluded from savings unless `monetized_defensible` is true.
  - Scenarios never count toward any total.

## 5. Backend data model / API
- **Collections** (string uuid `id`; never return `_id`; created_at/updated_at ISO UTC):
  - solutions
  - Child collections, all keyed by solution_id: stakeholders, deployments, solution_kpis (kpi_id, baseline, target, current, attribution_pct, is_primary, frequency, owner, data_source, method, provenance, notes), kpi_measurements (kpi_id, solution_id, date, value, note), benefits, scenarios (inputs dict, label, notes), updates, opportunities, workflow_history
  - kpis (library)
  - config (key + items)
  - seed_meta
  - login_attempts
- **Solution fields:**
  - Identity and description: code SVH-###, name, short_description, description, category, domain, portfolio_area, business_problem, proposed_solution, strategic_objective, expected_outcomes, business_value, capabilities[], roi_drivers, historical_context, deployment_context.
  - Status and dates: lifecycle_status, workflow_state (Draft, Submitted for Review, Returned for Clarification, Approved, Rejected, Active), priority, progress_pct, date_requested, target_launch_date, actual_launch_date.
  - People: owners{executive_sponsor, business_sponsor, business_owner, product_owner, solution_architect, delivery_lead, technical_owner, process_owner, supporting_team, requesting_org, requestor}.
  - Organization and reach: business_unit, business_function, region, sites[], program, customer, users_impacted, sites_impacted, enterprise_applicability, target_users.
  - Technical: solution_type, technology_stack, ai_enabled, data_sources, systems_integrated, deployment_environment, dependencies, support_model.
  - Value and status reporting: value_confidence, financials{}, impact{}, featured, provenance{description, status, ownership, organization, deployment, financials, kpis}, health{overall, scope, schedule, budget, resource}, latest_progress, next_steps, milestones[{name, status, due}], raid[{type, description, impact, owner, status}], status_as_of.
- **Endpoints:**
  - GET/POST /api/solutions; GET/PUT/DELETE /api/solutions/{id}. Delete cascades to children. PUT ignores id, code and workflow_state.
  - POST /api/solutions/{id}/transition {action: save_draft|submit|approve|return|reject|activate}. Transitions are permissive and logged in workflow_history.
  - Generic CRUD /api/c/{collection} (GET with ?solution_id= and ?kpi_id=). Referential checks for solution_id and kpi_id. Deleting a KPI cascades to its links and measurements.
  - GET /api/config; PUT /api/config/{key}.
  - GET /api/analytics/summary: counts (including frameworks = solution_type "Design Framework"), financial totals, per-solution rows, monthly timeline, insights, distributions (including area).
  - POST /api/calc.
  - GET /api/backup; POST /api/restore.
- **Portfolio scope:** solutions with workflow_state Active or Approved; other states form the intake pipeline.
- **Seeding:** idempotent. Each seeded record is recorded once in seed_meta so user edits and deletions are never overwritten or resurrected.

## 6. Config seed
- **Portfolio areas:** Manufacturing & Plant Operations; Installation & Data Center Operations; Enterprise Transformation & Governance; Shared Design Framework.
- **Categories:** Web Application, AI Agent, AI Automation, Business Process Improvement, Data & Analytics, Workflow Automation, Enterprise Integration, Operational Excellence, Digital Transformation, Other.
- **Lifecycle statuses (phase):**
  - Status to Confirm (validation); Design (development); Build Complete (development); Rollout Planning (development); Solution Development (development)
  - Pilot (pilot); Scaling (production); Live · Scaling (production)
  - Moved to FORGE (transferred); Concept / Development (concept); Discovery / Prototype (concept); Retired (retired)
- **Business units:** Thermal, Power, Infrastructure Solutions, Global Processes, Enterprise-wide.
- **Sites:** Monterrey, Pelzer, Moses Lake.
- **Programs:** NVIDIA DS9, Moses Lake Program, Stack Miner.
- **Regions:** Americas, EMEA, APAC, Global.
- **Functions:** Operations, Manufacturing, Engineering, Supply Chain, Sales, Finance, Program Management, Product Development, IT / Digital, Data Governance.
- **Priorities:** Critical, High, Medium, Low.
- **Value categories:** Labor Productivity, Process Efficiency, Cost Avoidance, External Vendor Replacement, Working Capital Improvement, Quality Improvement, Scrap / Rework Reduction, Schedule Acceleration, Revenue Enablement, Risk Reduction, Capacity Improvement.
- **KPI categories:** Operational Execution, Process Efficiency, Application Performance, Business Value.
- **KPI library:** about 100 reusable KPIs with category, unit and a one-line definition. Include:
  - Execution: cycle times (CO/CCO, intake, gate approval, PO), adoption/active users, manual reporting, processing, coordination and planning hours.
  - Data and BOM: data accuracy, BOM metrics, capacity utilization.
  - Installation and schedule: installation completion %, schedule variance, open blockers, on-time delivery.
  - Revenue: revenue forecast accuracy (a visibility metric, not savings).
  - AI governance: AI governance KPIs.
  - Business value: hours saved, cost avoidance, ROI, payback, financial benefit realized.

## 7. Portfolio seed (21 records, all workflow_state Active, lead/builder Seth Cushing, requesting_org "Vertiv Executive & Plant Leadership"; all financials {} = Pending Validation)
Default for items 1–4, 8, 12–14 and 16–21: lifecycle "Status to Confirm", provenance description/ownership Confirmed, a stakeholder card "Seth Cushing — Lead / Builder", and 1–3 relevant KPI links with null values (Pending Validation).

**Manufacturing & Plant Operations**
1. SVH-001 **Vertiv Plant Atlas** (Web Application): digital plant ID cards (facility size, products, employees, leadership, KPI owners, expansion projects, launches, PET team members). Designed to integrate with SharePoint and organizational data.
2. SVH-002 **Pelzer Capacity Command Center**: interactive floor-space planning for Pelzer 1–3 (bays, program assignments, space utilization, capacity forecasts, production constraints). Site: Pelzer.
3. SVH-003 **Vertiv Warehouse & Inventory Management**: materials, components, equipment, inventory locations and program assignments across Pelzer 1–4, with interactive warehouse maps.
4. SVH-004 **Pelzer Truck Logistics Tracker**: incoming trucks, shipment contents, plant assignments, unloading bays, truck diversions across Pelzer.
5. SVH-005 **Program Execution Team (PET)**: Agile-based manufacturing execution platform (program tracking, daily standups, issue management, material readiness, change orders, production milestones).
   - Lifecycle: Scaling. Sponsor: Greg Lassen, Sebastian Guery. Lead: Jenny Strange (PET Playbook v2 Program). Process owner: Seth Cushing (Agile Coaching).
   - Progress: buy-in from Mike Resha's leadership team; PET built into Tier 3; 18 core programs across Thermal and IS already on PET.
   - Next steps: present to Mike Resha; confirm the Power BU launch site (likely Mexicali); on-site regional workshops.
   - Milestones: Executive review with Mike Resha (Planned 10/21); Operational & BU leadership buy-in (In Progress 10/23); Regional workshop rollout plan (In Progress, End of Oct); Power BU launch (Planned, Early Nov); PET Playbook v2 (In Progress, TBD); Playbook ready for regional workshops (Planned, TBD).
   - RAID: D "Power BU site pending alignment with Mike Resha" (M, All); A "Faster rollout relies on leader accountability via PCC" (M, Greg, Seth, Sebastian).
   - Deployments: "Thermal & IS core programs (18)" Active Rollout; "Power BU (likely Mexicali)" Planned.
   - KPI: Number of active programs, current 18 (Confirmed).
6. SVH-006 **Program Command Center (PCC)**: centralized operational visibility across plants, programs, schedules, material readiness, risks, issues and execution KPIs.
   - Lifecycle: Scaling. Sponsor: Global BU Leaders (led by Doug Banks), Greg Lassen, Sebastian Guery. Lead: Seth Cushing. Systems: Oracle ERP (materials); PD Cloud (EBOM changes).
   - Progress: live across Pelzer and Monterrey; all Pelzer programs going live; all Monterrey programs live except QTS and EdgeConneX; live line progression for the ops tier process.
   - Next steps: expand into the Power BU; onboard NPDI programs.
   - Milestones: Monterrey pilot (Moses Lake) Completed Jun; Monterrey go-live Completed Jul; Oracle ERP integration Completed 10/14; PD Cloud integration In Progress 10/15; Power BU expansion Planned 11/1; NPDI program onboarding Planned 11/15.
   - RAID: D "Power BU expansion follows PET site confirmation" (M, All).
   - Deployments: Monterrey Live; Pelzer Active Rollout; Power BU Planned 2026-11-01; NPDI programs Planned 2026-11-15.
   - Featured.
7. SVH-007 **Vertiv BOM Studio**: engineering BOM management (product configurations, components, drawings, procurement, revisions, manufacturing release).
   - Lifecycle: Rollout Planning. Sponsor: Greg Lassen.
   - Progress: defining the rollout plan for the remaining users. Next step: finalize rollout to the remaining users.
8. SVH-008 **Plant Revenue Recognition Command Center** (Data & Analytics): plant-level revenue forecasts, pull-ins, push-outs, revenue risks, dependencies, recovery actions. Tracked revenue is never counted as savings.
9. SVH-009 **SOC Revenue Operations Command Center** (Workflow Automation): digitalizes SOC reviews (backlog tracking, revenue outlooks, forecast changes, operational risks, executive reporting).
   - Lifecycle: Build Complete. Sponsor: Dan Idings.
   - Progress: MVP done 10/12; reviewing with plant leaders; supported a live SOC review.
   - Milestones: MVP application build (Completed 10/12); Live SOC review with plant users (Completed 10/15); Plant leader reviews & feedback (In Progress, TBD); Adjustments from feedback (Planned 10/21); Global plant leadership demo (Planned, TBD); Training & onboarding (Planned, TBD).
10. SVH-010 **Demand & Supply Capacity Planning** (Data & Analytics): compares production demand with manufacturing capacity across plants and BUs to find bottlenecks, shortages and allocation opportunities.
    - Lifecycle: Design. Sponsor: Alicia Hammersmith.
    - Milestones: Initial discovery session (Completed 10/13); Proof of concept build (Completed 10/14); Scope & plan review (Planned 10/15); Requirements & final direction (Planned 10/23).
    - Next step: decide PCC module vs. standalone app.

**Installation & Data Center Operations**

11. SVH-011 **DS9 SmartRun Installation Tracker**: SmartRun and Power Skid installations by customer site, suite, data hall, equipment unit, activity, milestone, completion.
    - Lifecycle: Live · Scaling. Sponsor: Doug Banks. Customer: NVIDIA. Systems: Oracle ERP (materials, shipment tracking).
    - Milestones: NVIDIA DS9 pilot go-live (Completed 10/16); Oracle ERP & shipment tracking (In Progress 10/23); Compass: Phoenix, Jackson, Chicago (In Progress 11/13); Stack & Meta onboarding (In Planning, TBD).
    - Deployments: NVIDIA DS9 Live 2026-10-16; Compass — Phoenix, Compass — Jackson and Compass — Chicago in Discovery; Stack, Meta and Hut 8 Planned.
    - Featured.
12. SVH-012 **Vertiv Installation Intelligence (VII)** (AI Automation, AI-enabled): automates electrical panel-schedule generation from equipment data, load lists, drawings, containment assignments and validation rules.
13. SVH-013 **Data Center Installation Portfolio Tracker**: enterprise-wide visibility across DC installation projects (schedules, equipment counts, progress, milestones, risks).
14. SVH-014 **Work Instruction Extraction Engine** (AI Automation, AI-enabled): AI extraction of manufacturing steps, product numbers, components and instructions from PDF work instructions into structured CSV.

**Enterprise Transformation & Governance**

15. SVH-015 **Intelligent Intake Engine (IIE)** (Workflow Automation): Oracle Sales Cloud-integrated intake (opportunity visibility, intelligent search, notifications, sales-to-operations coordination).
    - Lifecycle: Pilot. BU: Thermal. Sponsor: "TBD; reviewing with Doug Banks for potential IS expansion". Users impacted: 51.
    - Progress: Chiller Sales pilot; 51 users onboarded; 83% logged in; more than 10 opportunities entered.
    - Milestones: Chiller Sales pilot launch (Completed 9/21); 50+ active pilot users (Completed 10/14); InfoSec review for external access (Planned 10/21); LVO expansion (thermal) (Planned 10/29).
    - RAID: D "LVO expansion depends on InfoSec approval" (M, Seth Cushing, John Holman); I "Business sponsor not yet confirmed" (M, Seth Cushing, John Holman).
    - Deployments: Chiller Sales pilot, Pilot 2026-09-21, 83% adoption; LVOs (thermal) Planned 2026-10-29.
    - KPIs (Confirmed): Active users 51, Adoption percentage 83, Opportunities processed 10.
    - Featured.
16. SVH-016 **MPDI / NPDI Gating Platform** (AI-enabled): product development from intake through prototype, pilot and production (approvals, documentation, governance, AI assistance).
17. SVH-017 **Vertiv Solution Value Hub**: centralized solution registry (applications, sponsors, owners, KPIs, investment, ROI, status, value).
18. SVH-018 **Vertiv AI Center of Excellence** (Digital Transformation): enterprise AI governance and enablement (initiatives, applications, agents, adoption, standards, capabilities).
19. SVH-019 **Vertiv Project Management Platform**: Agile boards, milestones, schedules, dependencies, risks, reporting, portfolio visibility.
20. SVH-020 **Vertiv Team Travel Tracker**: employee travel, plant visits, PTO, site presence, scheduling conflicts, leadership visibility.

**Shared Design Framework**

21. SVH-021 **Vertiv Enterprise Design System** (Other; solution_type "Design Framework"): reusable industrial glassmorphism styling (Vertiv orange, black, charcoal, gray, white; Manrope and IBM Plex Sans; dashboard tiles; responsive; light/dark).

**Health and source.** All deck-sourced items (5, 6, 7, 9, 10, 11, 15) have health = all Green and status_as_of 2026-10-16. Each also has one Progress update dated 2026-10-16 containing the progress text, the next steps and the line "Source: RED Initiative Status deck, as of 10/16/2026".

**Opportunities to Scale** (provenance Working Assumption):
- PCC: "Expand into the Power BU and onboard NPDI programs". Potential: Power BU; NPDI programs. High reuse, tech 4, business 3, High.
- DS9: "Onboard additional data center customers and programs". Potential: Compass (Phoenix, Jackson, Chicago); Stack; Meta; Hut 8. High, 3, 3, High.
- IIE: "Expand to LVOs for thermal opportunities and potential IS expansion". High, 4, 2, Medium.
- PET: "Power BU launch and on-site workshops by global region". Medium, 3, 3, Medium.
- SOC: "Training and onboarding across plants after global plant leadership demo". Potential: All plants. High, 4, 3, Medium, owner Seth Cushing.

**Illustrative scenarios** (labeled "Illustrative Scenario — Not Validated Financial Savings"; 48 weeks; $75/h):
- PCC: 50 users × 120 min × 1/week, giving 4,800 h and $360,000.
- IIE: 30 users × 15 min × 10/week.
- DS9: 20 users × 180 min × 1/week.

## 8. Quality bar
No dead buttons. Every edit persists. All metrics are calculated from the database. Responsive from 390px to large displays. No overlapping pills. After building, run end-to-end tests of login, CRUD, intake autosave, ROI math, exports and presentation.
