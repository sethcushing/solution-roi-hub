from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).parent / ".env")

import os
import hmac
import uuid
import logging
from datetime import datetime, timezone, timedelta
from collections import Counter, defaultdict

import jwt
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel

from calc import compute, has_inputs, counts_as_savings
from seed import run_seed

client = AsyncIOMotorClient(os.environ["MONGO_URL"])
db = client[os.environ["DB_NAME"]]
JWT_SECRET = os.environ["JWT_SECRET"]
APP_PASSWORD = os.environ["APP_PASSWORD"]
COOKIE = "svh_session"
SESSION_HOURS = 12

app = FastAPI(title="Vertiv Solution Value Hub")
api = APIRouter(prefix="/api")
logger = logging.getLogger("svh")
logging.basicConfig(level=logging.INFO)

CHILD = ["stakeholders", "deployments", "solution_kpis", "kpi_measurements", "benefits", "scenarios", "updates",
         "opportunities", "workflow_history"]
COLLECTIONS = CHILD + ["kpis"]
BACKUP = ["solutions", "config"] + COLLECTIONS
PORTFOLIO_STATES = {"Active", "Approved"}
TRANSITIONS = {"save_draft": "Draft", "submit": "Submitted for Review", "approve": "Approved",
               "return": "Returned for Clarification", "reject": "Rejected", "activate": "Active"}


def now():
    return datetime.now(timezone.utc).isoformat()


async def find(coll, q=None, sort=None):
    cur = db[coll].find(q or {}, {"_id": 0})
    if sort:
        cur = cur.sort(sort, 1)
    return await cur.to_list(10000)


# ---------- auth ----------
@app.middleware("http")
async def auth_gate(request: Request, call_next):
    p = request.url.path
    if p.startswith("/api") and request.method != "OPTIONS" and p not in ("/api/auth/login", "/api/health"):
        token = request.cookies.get(COOKIE)
        try:
            jwt.decode(token or "", JWT_SECRET, algorithms=["HS256"])
        except jwt.PyJWTError:
            return JSONResponse({"detail": "Not authenticated"}, status_code=401)
    return await call_next(request)


class LoginIn(BaseModel):
    password: str


def client_ip(request: Request):
    return (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "unknown")).split(",")[0].strip()


@api.post("/auth/login")
async def login(body: LoginIn, request: Request, response: Response):
    ip = client_ip(request)
    since = (datetime.now(timezone.utc) - timedelta(minutes=15)).isoformat()
    fails = await db.login_attempts.count_documents({"ip": ip, "at": {"$gte": since}})
    if fails >= 5:
        raise HTTPException(429, "Too many attempts. Please wait 15 minutes and try again.")
    if not hmac.compare_digest(body.password.encode(), APP_PASSWORD.encode()):
        await db.login_attempts.insert_one({"ip": ip, "at": now()})
        raise HTTPException(401, "Incorrect password")
    await db.login_attempts.delete_many({"ip": ip})
    token = jwt.encode({"sub": "shared", "exp": datetime.now(timezone.utc) + timedelta(hours=SESSION_HOURS)}, JWT_SECRET, algorithm="HS256")
    response.set_cookie(COOKIE, token, httponly=True, secure=True, samesite="none", max_age=SESSION_HOURS * 3600, path="/")
    return {"ok": True}


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie(COOKIE, path="/", secure=True, samesite="none")
    return {"ok": True}


@api.get("/auth/me")
async def me():
    return {"authenticated": True}


@api.get("/health")
async def health():
    return {"ok": True}


# ---------- solutions ----------
async def next_code():
    docs = await db.solutions.find({}, {"code": 1}).to_list(10000)
    nums = [int(d["code"].split("-")[1]) for d in docs if d.get("code", "").startswith("SVH-")]
    return f"SVH-{(max(nums) + 1) if nums else 1:03d}"


async def history(solution_id, action, frm, to, note=""):
    await db.workflow_history.insert_one({"id": str(uuid.uuid4()), "solution_id": solution_id, "action": action,
                                          "from_state": frm, "to_state": to, "note": note, "at": now()})


@api.get("/solutions")
async def list_solutions():
    return await find("solutions", sort="code")


@api.post("/solutions")
async def create_solution(body: dict):
    body.pop("_id", None)
    doc = {**body, "id": str(uuid.uuid4()), "code": await next_code(), "workflow_state": body.get("workflow_state") or "Draft",
           "financials": body.get("financials") or {}, "owners": body.get("owners") or {}, "impact": body.get("impact") or {},
           "provenance": body.get("provenance") or {}, "sites": body.get("sites") or [], "created_at": now(), "updated_at": now()}
    await db.solutions.insert_one(doc)
    await history(doc["id"], "Created", None, doc["workflow_state"])
    doc.pop("_id", None)
    return doc


async def get_solution_or_404(sid):
    doc = await db.solutions.find_one({"id": sid}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Solution not found")
    return doc


@api.get("/solutions/{sid}")
async def get_solution(sid: str):
    return await get_solution_or_404(sid)


@api.put("/solutions/{sid}")
async def update_solution(sid: str, body: dict):
    await get_solution_or_404(sid)
    for k in ("_id", "id", "code", "created_at", "workflow_state"):
        body.pop(k, None)
    body["updated_at"] = now()
    await db.solutions.update_one({"id": sid}, {"$set": body})
    return await get_solution_or_404(sid)


@api.delete("/solutions/{sid}")
async def delete_solution(sid: str):
    await get_solution_or_404(sid)
    await db.solutions.delete_one({"id": sid})
    for c in CHILD:
        await db[c].delete_many({"solution_id": sid})
    return {"ok": True}


class TransitionIn(BaseModel):
    action: str
    note: str = ""


@api.post("/solutions/{sid}/transition")
async def transition(sid: str, body: TransitionIn):
    sol = await get_solution_or_404(sid)
    if body.action not in TRANSITIONS:
        raise HTTPException(400, "Unknown action")
    to = TRANSITIONS[body.action]
    upd = {"workflow_state": to, "updated_at": now()}
    if body.action == "activate" and not sol.get("lifecycle_status"):
        upd["lifecycle_status"] = "Solution Development"
    await db.solutions.update_one({"id": sid}, {"$set": upd})
    await history(sid, body.action, sol.get("workflow_state"), to, body.note)
    return await get_solution_or_404(sid)


# ---------- generic collections ----------
def check_coll(name):
    if name not in COLLECTIONS:
        raise HTTPException(404, "Unknown collection")


async def check_refs(name, body):
    if body.get("solution_id") and not await db.solutions.find_one({"id": body["solution_id"]}):
        raise HTTPException(400, "Referenced solution does not exist")
    if name in ("solution_kpis", "kpi_measurements") and not await db.kpis.find_one({"id": body.get("kpi_id")}):
        raise HTTPException(400, "Referenced KPI does not exist")


@api.get("/c/{name}")
async def list_items(name: str, solution_id: str = None, kpi_id: str = None):
    check_coll(name)
    q = {k: v for k, v in {"solution_id": solution_id, "kpi_id": kpi_id}.items() if v}
    return await find(name, q)


@api.post("/c/{name}")
async def create_item(name: str, body: dict):
    check_coll(name)
    if name == "workflow_history":
        raise HTTPException(400, "Read-only")
    body.pop("_id", None)
    await check_refs(name, body)
    doc = {**body, "id": str(uuid.uuid4()), "created_at": now(), "updated_at": now()}
    await db[name].insert_one(doc)
    doc.pop("_id", None)
    if doc.get("solution_id"):
        await db.solutions.update_one({"id": doc["solution_id"]}, {"$set": {"updated_at": now()}})
    return doc


@api.put("/c/{name}/{item_id}")
async def update_item(name: str, item_id: str, body: dict):
    check_coll(name)
    for k in ("_id", "id", "created_at"):
        body.pop(k, None)
    await check_refs(name, body)
    body["updated_at"] = now()
    res = await db[name].update_one({"id": item_id}, {"$set": body})
    if not res.matched_count:
        raise HTTPException(404, "Not found")
    return await db[name].find_one({"id": item_id}, {"_id": 0})


@api.delete("/c/{name}/{item_id}")
async def delete_item(name: str, item_id: str):
    check_coll(name)
    await db[name].delete_one({"id": item_id})
    if name == "kpis":
        await db.solution_kpis.delete_many({"kpi_id": item_id})
        await db.kpi_measurements.delete_many({"kpi_id": item_id})
    return {"ok": True}


# ---------- config ----------
@api.get("/config")
async def get_config():
    return {d["key"]: d["items"] for d in await find("config")}


@api.put("/config/{key}")
async def put_config(key: str, body: dict):
    await db.config.update_one({"key": key}, {"$set": {"items": body.get("items"), "updated_at": now()}}, upsert=True)
    return {"ok": True}


# ---------- analytics ----------
def solution_value(s, bens):
    f = s.get("financials") or {}
    fin = compute(f) if has_inputs(f) and f.get("provenance") != "Illustrative" else None
    direct = [b for b in bens if counts_as_savings(b)]
    num = lambda v: float(v or 0)
    est = fin["gross_benefit"] if fin else sum(num(b.get("estimated_value")) for b in direct)
    return {
        "id": s["id"], "code": s.get("code"), "name": s.get("name"), "category": s.get("category"),
        "lifecycle_status": s.get("lifecycle_status"), "business_unit": s.get("business_unit"),
        "estimated": round(est, 2), "validated": round(sum(num(b.get("validated_value")) for b in direct), 2),
        "realized": round(sum(num(b.get("realized_value")) for b in direct), 2),
        "non_direct_estimated": round(sum(num(b.get("estimated_value")) for b in bens if not counts_as_savings(b)), 2),
        "implementation_cost": fin["implementation_cost"] if fin else 0, "annual_cost": fin["annual_cost"] if fin else 0,
        "net_annual": round(est - (fin["annual_cost"] if fin else 0), 2), "roi": fin["first_year_roi"] if fin else None,
        "payback_months": fin["payback_months"] if fin else None, "hours": fin["annual_hours"] if fin else 0,
        "has_financials": bool(fin), "financial_provenance": (f.get("provenance") or "Pending Validation"),
    }


@api.get("/analytics/summary")
async def summary():
    sols = await find("solutions")
    portfolio = [s for s in sols if s.get("workflow_state") in PORTFOLIO_STATES]
    cfg = {d["key"]: d["items"] for d in await find("config")}
    phase = {x["name"]: x["phase"] for x in cfg.get("lifecycle_statuses", [])}
    bens, deps, links, opps = await find("benefits"), await find("deployments"), await find("solution_kpis"), await find("opportunities")
    by_sol = defaultdict(list)
    for b in bens:
        by_sol[b.get("solution_id")].append(b)
    rows = [solution_value(s, by_sol[s["id"]]) for s in portfolio]
    linked = {l["solution_id"] for l in links}
    for r in rows:
        r["has_kpis"] = r["id"] in linked
    tot = lambda k: round(sum(r[k] or 0 for r in rows), 2)
    rois = [r["roi"] for r in rows if r["roi"] is not None]
    pid = {s["id"] for s in portfolio}
    pdeps = [d for d in deps if d.get("solution_id") in pid]
    bus = {s.get("business_unit") for s in portfolio if s.get("business_unit")} | {d.get("business_unit") for d in pdeps if d.get("business_unit")}
    sites = {d.get("site") for d in pdeps if d.get("site") and d.get("status") not in ("Retired",)}
    for s in portfolio:
        sites |= set(s.get("sites") or [])
    dist = lambda key: [{"name": k or "Unassigned", "value": v} for k, v in Counter((s.get(key) or "") for s in portfolio).most_common()]
    month = defaultdict(lambda: {"estimated": 0, "validated": 0, "realized": 0, "implementation": 0})
    for b in bens:
        if b.get("solution_id") in pid and b.get("period_date") and counts_as_savings(b):
            m = month[b["period_date"][:7]]
            for k, f in (("estimated", "estimated_value"), ("validated", "validated_value"), ("realized", "realized_value")):
                m[k] += float(b.get(f) or 0)
    for s, r in zip(portfolio, rows):
        if s.get("actual_launch_date") and r["implementation_cost"]:
            month[s["actual_launch_date"][:7]]["implementation"] += r["implementation_cost"]
    cum, timeline = 0, []
    for k in sorted(month):
        cum += month[k]["realized"]
        timeline.append({"period": k, **month[k], "net": month[k]["validated"] - month[k]["implementation"], "cumulative_realized": cum})
    today = datetime.now(timezone.utc).date().isoformat()
    soon = (datetime.now(timezone.utc) + timedelta(days=120)).date().isoformat()
    month_ago = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
    brief = lambda s: {"id": s["id"], "code": s.get("code"), "name": s.get("name"), "lifecycle_status": s.get("lifecycle_status")}
    sname = {s["id"]: s.get("name") for s in sols}
    insights = {
        "highest_value": sorted([r for r in rows if r["estimated"] > 0], key=lambda r: -r["estimated"])[:5],
        "recently_deployed": sorted([{**d, "solution_name": sname.get(d["solution_id"])} for d in pdeps if d.get("status") == "Live"],
                                    key=lambda d: d.get("deployment_date") or "", reverse=True)[:5],
        "approaching_launch": [brief(s) | {"target_launch_date": s["target_launch_date"]} for s in portfolio
                               if s.get("target_launch_date") and not s.get("actual_launch_date") and today <= s["target_launch_date"] <= soon],
        "awaiting_approval": [brief(s) | {"workflow_state": s.get("workflow_state")} for s in sols if s.get("workflow_state") == "Submitted for Review"],
        "scale_opportunities": [{**o, "solution_name": sname.get(o["solution_id"])} for o in opps if o.get("priority") in ("High", "Critical")],
        "missing_roi": [brief(s) for s, r in zip(portfolio, rows) if not r["has_financials"] and not r["validated"]],
        "missing_kpi": [brief(s) for s in portfolio if s["id"] not in linked],
    }
    return {
        "counts": {
            "total": len(portfolio),
            "in_development": sum(1 for s in portfolio if phase.get(s.get("lifecycle_status")) in ("concept", "development", "pilot")),
            "in_production": sum(1 for s in portfolio if phase.get(s.get("lifecycle_status")) == "production"),
            "validation_required": sum(1 for s in portfolio if phase.get(s.get("lifecycle_status")) == "validation"),
            "frameworks": sum(1 for s in portfolio if s.get("solution_type") == "Design Framework"),
            "process_improvements": sum(1 for s in portfolio if s.get("category") in ("Business Process Improvement", "Operational Excellence") or s.get("solution_type") == "Operating Model"),
            "ai_enabled": sum(1 for s in portfolio if s.get("ai_enabled")),
            "business_units": len(bus), "sites": len(sites),
            "added_30d": sum(1 for s in portfolio if (s.get("created_at") or "") >= month_ago and not s.get("seeded")),
            "intake_pipeline": sum(1 for s in sols if s.get("workflow_state") not in PORTFOLIO_STATES),
            "with_financials": sum(1 for r in rows if r["has_financials"]),
        },
        "financial": {"estimated": tot("estimated"), "validated": tot("validated"), "realized": tot("realized"),
                      "implementation": tot("implementation_cost"), "ongoing": tot("annual_cost"), "net_annual": tot("net_annual"),
                      "hours": tot("hours"), "avg_roi": round(sum(rois) / len(rois), 1) if rois else None,
                      "non_direct": tot("non_direct_estimated")},
        "rows": rows, "timeline": timeline, "insights": insights,
        "distribution": {"category": dist("category"), "lifecycle": dist("lifecycle_status"), "business_unit": dist("business_unit"),
                         "region": dist("region"), "function": dist("business_function"), "technology": dist("solution_type"), "area": dist("portfolio_area")},
    }


@api.post("/calc")
async def calc(body: dict):
    return compute(body)


# ---------- backup ----------
@api.get("/backup")
async def backup():
    return {"exported_at": now(), "data": {c: await find(c) for c in BACKUP}}


@api.post("/restore")
async def restore(body: dict):
    data = body.get("data") or {}
    if not isinstance(data, dict) or "solutions" not in data:
        raise HTTPException(400, "Invalid backup file")
    for c in BACKUP:
        if c in data and isinstance(data[c], list):
            await db[c].delete_many({})
            if data[c]:
                await db[c].insert_many([{k: v for k, v in d.items() if k != "_id"} for d in data[c]])
    return {"ok": True}


app.include_router(api)

origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
                   **({"allow_origin_regex": ".*"} if origins == ["*"] else {"allow_origins": origins}))


@app.on_event("startup")
async def startup():
    for c in BACKUP:
        await db[c].create_index("id")
    await db.seed_meta.create_index("key", unique=True)
    await db.login_attempts.create_index("ip")
    await run_seed(db)


@app.on_event("shutdown")
async def shutdown():
    client.close()
