# Vertiv Solution Value Hub — PRD

## Original problem statement
"EMERGENT BUILDER MASTER PROMPT — VERTIV SOLUTION VALUE HUB: Enterprise Solution Intake, Portfolio Management & ROI Intelligence Platform." The full brief from the user (sections 1–17) covers: a shared password gate; Executive Overview; Solution Portfolio (card and grid views); a 6-step intake wizard; solution detail pages with 7 tabs; Value & ROI Intelligence; KPI Performance Center; Deployment & Adoption; Opportunities to Scale; Settings; 17 seeded Vertiv solutions with no invented financial figures; data provenance labels; illustrative ROI scenarios that are excluded from totals; global search; filters; CSV and PDF exports; presentation mode; light and dark mode.
User choices: React JSX, PDFs generated in the browser, dark mode by default, password "vertiv2026".

## Architecture
- Backend: FastAPI (`server.py`, `calc.py` ROI engine, `seed.py` idempotent seed tracked in `seed_meta`). MongoDB collections: solutions, stakeholders, deployments, kpis, solution_kpis, kpi_measurements, benefits, scenarios, updates, opportunities, workflow_history, config, login_attempts.
- Auth: APP_PASSWORD env var, hmac compare, JWT httpOnly cookie `svh_session` (12h), middleware protects all /api routes, rate limit 5 failures / 15 min per IP.
- Frontend: React + Tailwind + shadcn + framer-motion + recharts + SWR + jsPDF.

## Implemented (2026-10-14)
- All 8 navigation areas, the solution detail page (7 tabs, inline editing, autosave), the intake wizard with workflow states and history, the ROI engine (hours, labor value, gross/net, first-year ROI, payback, 3-year value, adoption/overlap, overrides), benefit records with estimated/validated/realized values, exclusion of non-direct value, illustrative scenarios, KPI library with attribution, double-count warning and measurement trends, deployment board and timeline, opportunity matrix, settings, backup and restore, global search, CSV/PDF exports, presentation mode.
- Testing: iteration_1 had 21/21 backend tests and all core frontend flows passing.

## Update (2026-10-15): portfolio replaced from the RED Initiative Status deck
- One-time migration `backend/portfolio_v2.py`. It removed the 12 solutions not in the deck. 8 remain, coded SVH-001…008 in deck order: BOM CC, APEX, PET, PCC, DC Tracker, SOC Review, Demand & Supply, IIE. Their sponsors, leads, stages, progress, next steps, milestones, RAID items, Green health, deployments, opportunities and IIE/PET KPI actuals all come from the deck.
- New "Initiative status" panel on the solution Overview tab: health, progress / next steps, milestones and RAID log, all editable.
- Pill and badge overflow fixed: content truncates, rows wrap, and containers use min-w-0. Testing (iteration_2) found no overflow at 1920, 768 or 390 px.

## Backlog
- P1: Seed real owners, dates and financials once validated
- P1: Per-KPI attribution balancing helper
- P2: Role-based access / SSO (explicitly out of scope for v1)
- P2: Attachments for evidence (object storage)
