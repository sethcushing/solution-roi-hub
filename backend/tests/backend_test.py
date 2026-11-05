"""Backend API tests for Vertiv Solution Value Hub."""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://solution-roi-hub.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"
PASSWORD = "vertiv2026"


@pytest.fixture(scope="session")
def auth_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"password": PASSWORD})
    assert r.status_code == 200, f"Login failed: {r.status_code} {r.text}"
    assert s.cookies.get("svh_session"), "session cookie not set"
    return s


# ---------- Auth ----------
class TestAuth:
    def test_health_public(self):
        r = requests.get(f"{API}/health")
        assert r.status_code == 200
        assert r.json().get("ok") is True

    def test_login_wrong_password(self):
        r = requests.post(f"{API}/auth/login", json={"password": "wrong-pw"})
        assert r.status_code == 401

    def test_login_correct(self):
        r = requests.post(f"{API}/auth/login", json={"password": PASSWORD})
        assert r.status_code == 200
        assert r.cookies.get("svh_session")

    def test_protected_without_cookie(self):
        r = requests.get(f"{API}/solutions")
        assert r.status_code == 401

    def test_me_authenticated(self, auth_session):
        r = auth_session.get(f"{API}/auth/me")
        assert r.status_code == 200
        assert r.json().get("authenticated") is True

    def test_logout(self):
        s = requests.Session()
        s.post(f"{API}/auth/login", json={"password": PASSWORD})
        r = s.post(f"{API}/auth/logout")
        assert r.status_code == 200

    def test_rate_limit_fake_ip(self):
        fake_ip = f"203.0.113.{int(time.time()) % 250 + 1}"
        headers = {"X-Forwarded-For": fake_ip}
        last = None
        for _ in range(6):
            last = requests.post(f"{API}/auth/login", json={"password": "nope"}, headers=headers)
        assert last.status_code == 429, f"Expected 429 after 6 failures got {last.status_code}"


# ---------- Seed verification ----------
class TestSeed:
    # Portfolio v3: 21 active seeded solutions SVH-001..021 (+ user drafts)
    EXPECTED = ["Vertiv Plant Atlas", "Pelzer Capacity Command Center", "Vertiv Warehouse & Inventory Management", "Pelzer Truck Logistics Tracker",
                "Program Execution Team (PET)", "Program Command Center (PCC)", "Vertiv BOM Studio", "Plant Revenue Recognition Command Center",
                "SOC Revenue Operations Command Center", "Demand & Supply Capacity Planning", "DS9 SmartRun Installation Tracker",
                "Vertiv Installation Intelligence (VII)", "Data Center Installation Portfolio Tracker", "Work Instruction Extraction Engine",
                "Intelligent Intake Engine (IIE)", "MPDI / NPDI Gating Platform", "Vertiv Solution Value Hub", "Vertiv AI Center of Excellence",
                "Vertiv Project Management Platform", "Vertiv Team Travel Tracker", "Vertiv Enterprise Design System"]

    def test_solutions_count(self, auth_session):
        r = auth_session.get(f"{API}/solutions")
        assert r.status_code == 200
        active = [s for s in r.json() if s.get("workflow_state") == "Active"]
        assert len(active) == 21, len(active)
        by_code = {s["code"]: s for s in active}
        for i, name in enumerate(self.EXPECTED, 1):
            assert by_code[f"SVH-{i:03d}"]["name"] == name

    def test_solution_areas_and_carryover(self, auth_session):
        by_code = {s["code"]: s for s in auth_session.get(f"{API}/solutions").json()}
        areas = {range(1, 11): "Manufacturing & Plant Operations", range(11, 15): "Installation & Data Center Operations",
                 range(15, 21): "Enterprise Transformation & Governance", range(21, 22): "Shared Design Framework"}
        for rg, area in areas.items():
            for i in rg:
                assert by_code[f"SVH-{i:03d}"]["portfolio_area"] == area, i
        assert by_code["SVH-005"]["id"] == "sol-002" and len(by_code["SVH-005"]["milestones"]) >= 1
        assert by_code["SVH-006"]["id"] == "sol-001" and by_code["SVH-006"]["lifecycle_status"] == "Scaling"
        assert by_code["SVH-007"]["id"] == "sol-018"
        assert by_code["SVH-009"]["id"] == "sol-020"
        assert by_code["SVH-010"]["id"] == "sol-017"
        assert by_code["SVH-011"]["id"] == "sol-005" and by_code["SVH-011"]["lifecycle_status"] == "Live · Scaling"
        assert by_code["SVH-015"]["id"] == "sol-003"
        # user draft untouched
        assert by_code["SVH-022"]["name"] == "Vertiv Logistics Enginer" and by_code["SVH-022"]["workflow_state"] == "Draft"

    def test_removed_solutions_absent(self, auth_session):
        r = auth_session.get(f"{API}/solutions")
        names = " ".join(s.get("name", "") for s in r.json())
        for banned in ["APEX", "Global BOM Command Center", "BOM Grid", "Code Red"]:
            assert banned not in names, f"found removed solution: {banned}"

    def test_sol_001_exists(self, auth_session):
        r = auth_session.get(f"{API}/solutions/sol-001")
        assert r.status_code == 200
        data = r.json()
        assert "Program Command Center" in data.get("name", "")
        assert "_id" not in data
        assert len(data.get("milestones", [])) >= 1

    def test_status_report_persistence(self, auth_session):
        """Verify health/milestones/raid/latest_progress persist via PUT."""
        r = auth_session.get(f"{API}/solutions/sol-001")
        orig = r.json()
        new_milestones = (orig.get("milestones") or []) + [{"name": "TEST_milestone", "status": "Planned", "due": "TBD"}]
        new_raid = (orig.get("raid") or []) + [{"type": "R", "description": "TEST_risk", "impact": "L", "owner": "QA", "status": "Open"}]
        try:
            rp = auth_session.put(f"{API}/solutions/sol-001", json={
                "health": {"overall": "Amber", "scope": "Green", "schedule": "Green", "budget": "Green", "resource": "Green"},
                "milestones": new_milestones, "raid": new_raid, "latest_progress": "TEST_progress"
            })
            assert rp.status_code == 200
            r2 = auth_session.get(f"{API}/solutions/sol-001")
            d = r2.json()
            assert d["health"]["overall"] == "Amber"
            assert any(m["name"] == "TEST_milestone" for m in d["milestones"])
            assert any(x["description"] == "TEST_risk" for x in d["raid"])
            assert d["latest_progress"] == "TEST_progress"
        finally:
            auth_session.put(f"{API}/solutions/sol-001", json={
                "health": orig.get("health"), "milestones": orig.get("milestones"),
                "raid": orig.get("raid"), "latest_progress": orig.get("latest_progress")
            })

    def test_kpis_seeded(self, auth_session):
        r = auth_session.get(f"{API}/c/kpis")
        assert r.status_code == 200
        assert len(r.json()) >= 90

    def test_scenarios_seeded(self, auth_session):
        r = auth_session.get(f"{API}/c/scenarios")
        assert r.status_code == 200
        scns = r.json()
        assert len(scns) == 3
        assert any(s["id"] == "scn-000" for s in scns)

    def test_config(self, auth_session):
        r = auth_session.get(f"{API}/config")
        assert r.status_code == 200
        cfg = r.json()
        assert "categories" in cfg and "lifecycle_statuses" in cfg


# ---------- Analytics ----------
class TestAnalytics:
    def test_summary(self, auth_session):
        r = auth_session.get(f"{API}/analytics/summary")
        assert r.status_code == 200
        d = r.json()
        assert d["counts"]["total"] == 21
        assert d["counts"]["frameworks"] == 1
        assert "financial" in d and "rows" in d and "insights" in d and "distribution" in d

    def test_calc_pcc(self, auth_session):
        # 50 users, 120 min, 1/week, 48 weeks, $75 -> 4,800 hours, $360,000
        r = auth_session.post(f"{API}/calc", json={
            "users_impacted": 50, "time_saved_minutes": 120, "occurrences": 1,
            "occurrence_period": "week", "working_weeks": 48, "hourly_rate": 75,
            "adoption_pct": 100, "overlap_pct": 0
        })
        assert r.status_code == 200
        d = r.json()
        assert d["annual_hours"] == 4800.0, d
        assert d["gross_benefit"] == 360000.0, d


# ---------- Solutions CRUD ----------
class TestSolutionsCRUD:
    def test_create_update_delete(self, auth_session):
        name = f"TEST_sol_{uuid.uuid4().hex[:8]}"
        r = auth_session.post(f"{API}/solutions", json={"name": name, "category": "Web Application"})
        assert r.status_code == 200
        sol = r.json()
        sid = sol["id"]
        assert sol["code"].startswith("SVH-")
        assert sol["workflow_state"] == "Draft"

        # Update
        r2 = auth_session.put(f"{API}/solutions/{sid}", json={"priority": "High"})
        assert r2.status_code == 200
        assert r2.json()["priority"] == "High"

        # GET
        r3 = auth_session.get(f"{API}/solutions/{sid}")
        assert r3.json()["priority"] == "High"

        # Transition submit -> approve
        r4 = auth_session.post(f"{API}/solutions/{sid}/transition", json={"action": "submit"})
        assert r4.status_code == 200 and r4.json()["workflow_state"] == "Submitted for Review"
        r5 = auth_session.post(f"{API}/solutions/{sid}/transition", json={"action": "approve"})
        assert r5.json()["workflow_state"] == "Approved"
        r6 = auth_session.post(f"{API}/solutions/{sid}/transition", json={"action": "activate"})
        assert r6.json()["workflow_state"] == "Active"

        # Workflow history
        rh = auth_session.get(f"{API}/c/workflow_history", params={"solution_id": sid})
        assert rh.status_code == 200
        assert len(rh.json()) >= 4

        # Delete
        rd = auth_session.delete(f"{API}/solutions/{sid}")
        assert rd.status_code == 200
        rg = auth_session.get(f"{API}/solutions/{sid}")
        assert rg.status_code == 404

    def test_update_sol001_financials_and_restore(self, auth_session):
        # Set financials -> check analytics includes estimated value -> restore {}
        inputs = {"users_impacted": 50, "time_saved_minutes": 120, "occurrences": 1,
                  "occurrence_period": "week", "working_weeks": 48, "hourly_rate": 75,
                  "adoption_pct": 100, "overlap_pct": 0, "provenance": "Working Assumption"}
        orig_fin = auth_session.get(f"{API}/solutions/sol-001").json().get("financials") or {}
        try:
            r = auth_session.put(f"{API}/solutions/sol-001", json={"financials": inputs})
            assert r.status_code == 200
            r2 = auth_session.get(f"{API}/analytics/summary")
            rows = r2.json()["rows"]
            pcc = next((x for x in rows if x["id"] == "sol-001"), None)
            assert pcc is not None
            assert pcc["estimated"] == 360000.0, pcc
            assert pcc["hours"] == 4800.0

            # Illustrative excludes
            inputs2 = dict(inputs, provenance="Illustrative")
            auth_session.put(f"{API}/solutions/sol-001", json={"financials": inputs2})
            r3 = auth_session.get(f"{API}/analytics/summary")
            rows2 = r3.json()["rows"]
            pcc2 = next((x for x in rows2 if x["id"] == "sol-001"), None)
            assert pcc2["estimated"] == 0 or not pcc2["has_financials"]
        finally:
            auth_session.put(f"{API}/solutions/sol-001", json={"financials": orig_fin})


# ---------- Generic collections ----------
class TestCollections:
    def test_create_deployment(self, auth_session):
        r = auth_session.post(f"{API}/c/deployments", json={
            "solution_id": "sol-001", "site": "TEST_site", "status": "Planned"
        })
        assert r.status_code == 200
        dep_id = r.json()["id"]
        try:
            r2 = auth_session.put(f"{API}/c/deployments/{dep_id}", json={"status": "Live"})
            assert r2.json()["status"] == "Live"
            r3 = auth_session.get(f"{API}/c/deployments", params={"solution_id": "sol-001"})
            assert any(d["id"] == dep_id for d in r3.json())
        finally:
            auth_session.delete(f"{API}/c/deployments/{dep_id}")

    def test_bad_solution_ref(self, auth_session):
        r = auth_session.post(f"{API}/c/deployments", json={"solution_id": "sol-does-not-exist", "site": "X"})
        assert r.status_code == 400

    def test_workflow_history_readonly(self, auth_session):
        r = auth_session.post(f"{API}/c/workflow_history", json={"solution_id": "sol-001"})
        assert r.status_code == 400

    def test_unknown_collection(self, auth_session):
        r = auth_session.get(f"{API}/c/bogus")
        assert r.status_code == 404


# ---------- Backup ----------
class TestBackup:
    def test_backup_download(self, auth_session):
        r = auth_session.get(f"{API}/backup")
        assert r.status_code == 200
        d = r.json()
        assert "data" in d and "solutions" in d["data"]
        assert len(d["data"]["solutions"]) >= 22
