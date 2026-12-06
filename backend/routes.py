import os
import re

import requests
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, field_validator

from db import (
    ens_lookups_col,
    ens_updates_col,
    events_col,
    iso_now,
    jobs_col,
    receipts_col,
    runtime_a_messages,
    runtime_b_messages,
    serialize,
    serialize_list,
    settings_col,
    utcnow,
)
from ens_util import (
    ENS_REGISTRY_SEPOLIA,
    ENSError,
    ENSNotFound,
    get_tx_block,
    get_w3,
    normalize_name,
    resolve_ens,
    validate_inbox_url,
)
from runtime_service import RUNTIMES
from worker import (
    add_event,
    deliver_result,
    run_research,
    start_job_thread,
)
from research import DEFAULT_TASK, GitHubError, parse_repo
from crypto import verify_text

import crypto

api_router = APIRouter()

MAX_ACTIVE_JOBS = 5


# ---------- helpers ----------

def _runtime_by_id(agent_id: str):
    for rt in RUNTIMES:
        if rt["id"] == agent_id:
            return rt
    raise HTTPException(status_code=404, detail="Runtime not found")


def live_runtime_status(rt: dict) -> dict:
    url = f"http://127.0.0.1:{rt['port']}/health"
    try:
        resp = requests.get(url, timeout=3)
        data = resp.json()
        status = data.get("status", "offline")
    except Exception:
        data = {}
        status = "offline"
    collection = runtime_a_messages if rt["id"] == "runtime-a" else runtime_b_messages
    public_base = (os.environ.get("POSTBOX_PUBLIC_API_URL") or "").rstrip("/")
    public_endpoint = f"{public_base}/api/inboxes/{rt['id']}" if public_base else None
    return {
        "id": rt["id"],
        "name": rt["name"],
        "role": rt["role"],
        "endpoint": f"http://127.0.0.1:{rt['port']}",
        "public_endpoint": public_endpoint,
        "status": status,
        "online": status == "online",
        "received_count": collection.count_documents({}),
        "last_checked": iso_now(),
        "signer_address": crypto.signer_address(),
    }


def get_setting(key: str, default=None):
    doc = settings_col.find_one({"key": key})
    return doc["value"] if doc else default


def set_setting(key: str, value):
    settings_col.update_one({"key": key}, {"$set": {"value": value}}, upsert=True)


# ---------- health ----------

@api_router.get("/version")
def version():
    return {
        "service": "postbox-api",
        "version": "1.1.0",
        "features": {
            "ens_resolution": True,
            "signed_acknowledgments": True,
            "public_inboxes": True,
            "receipts": True,
        },
        "time": iso_now(),
    }


@api_router.get("/health")
def health():
    rpc_ok = False
    try:
        rpc_ok = get_w3().is_connected()
    except Exception:
        rpc_ok = False
    return {
        "ok": True,
        "service": "postbox-api",
        "network": "sepolia",
        "ens_universal_resolver": "0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe",
        "rpc_ok": rpc_ok,
        "ai_provider_configured": bool(os.environ.get("OPENROUTER_API_KEY")),
        "public_api_url": os.environ.get("POSTBOX_PUBLIC_API_URL") or None,
        "runtimes": {rt["id"]: live_runtime_status(rt)["status"] for rt in RUNTIMES},
        "time": iso_now(),
    }


# ---------- jobs ----------


class CreateJobRequest(BaseModel):
    repo_url: str
    task: str = DEFAULT_TASK
    ens_name: str
    hold_delivery: bool = False

    @field_validator("task")
    @classmethod
    def task_not_empty(cls, v: str):
        v = (v or "").strip()
        if not v:
            v = DEFAULT_TASK
        if len(v) > 300:
            raise ValueError("Task is too long (max 300 characters)")
        return v


@api_router.post("/jobs")
def create_job(body: CreateJobRequest):
    try:
        owner, repo = parse_repo(body.repo_url)
    except GitHubError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    ens_name = normalize_name(body.ens_name)
    try:
        resolution = resolve_ens(ens_name, persist=True)
    except ENSError as exc:
        raise HTTPException(status_code=400, detail=f"ENS resolution failed: {exc}")

    active = jobs_col.count_documents({"state": {"$nin": ["delivered", "failed"]}})
    if active >= MAX_ACTIVE_JOBS:
        raise HTTPException(status_code=429, detail="Too many active deliveries, finish one first")

    job_id = "job_" + os.urandom(4).hex()
    now = iso_now()
    job = {
        "job_id": job_id,
        "repo_url": f"{owner}/{repo}",
        "repo_full_name": f"{owner}/{repo}",
        "task": body.task,
        "ens_name": ens_name,
        "hold_delivery": bool(body.hold_delivery),
        "state": "queued",
        "original_inbox": resolution.get("inbox"),
        "resolved_inbox": resolution.get("inbox"),
        "resolved_at": None,
        "result": None,
        "result_hash": None,
        "delivery_attempts": 0,
        "error": None,
        "ack": None,
        "ens_tx_hash": None,
        "created_at": now,
        "updated_at": now,
        "delivered_at": None,
    }
    jobs_col.insert_one(job)
    add_event(job_id, "task_created", f"Task dispatched to research worker with return address {ens_name}")
    start_job_thread(run_research, job_id)
    return {"job": serialize(jobs_col.find_one({"job_id": job_id})), "resolution": {k: v for k, v in resolution.items() if k != "block"}}


@api_router.get("/jobs")
def list_jobs(status: str = None, search: str = None, limit: int = 100, offset: int = 0):
    query = {}
    if status and status != "all":
        if status == "in_progress":
            query["state"] = {"$in": ["queued", "researching", "result_ready", "resolving", "delivering", "awaiting_acknowledgment"]}
        elif status == "rerouted":
            query["ens_tx_hash"] = {"$ne": None}
        else:
            query["state"] = status
    if search:
        rx = {"$regex": re.escape(search), "$options": "i"}
        query["$or"] = [{"task": rx}, {"job_id": rx}, {"repo_full_name": rx}, {"ens_name": rx}]
    total = jobs_col.count_documents(query)
    jobs = serialize_list(
        jobs_col.find(
            query,
            {"result.summary_markdown": 0, "result.release.body": 0, "ack": 0},
            sort=[("created_at", -1)],
        ).skip(offset).limit(min(limit, 200))
    )
    by_state = {d["_id"]: d["n"] for d in jobs_col.aggregate([{"$group": {"_id": "$state", "n": {"$sum": 1}}}])}
    in_progress_states = {"queued", "researching", "result_ready", "resolving", "delivering", "awaiting_acknowledgment"}
    counts = {
        "total": sum(by_state.values()),
        "delivered": by_state.get("delivered", 0),
        "rerouted": jobs_col.count_documents({"ens_tx_hash": {"$ne": None}}),
        "failed": by_state.get("failed", 0),
        "in_progress": sum(n for s, n in by_state.items() if s in in_progress_states),
        "held": by_state.get("delivery_held", 0),
    }
    return {"jobs": jobs, "total": total, "counts": counts}


@api_router.get("/jobs/{job_id}")
def get_job(job_id: str):
    job = jobs_col.find_one({"job_id": job_id})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    events = serialize_list(events_col.find({"job_id": job_id}, sort=[("timestamp", 1), ("_id", 1)]))
    receipt = receipts_col.find_one({"job_id": job_id})
    return {
        "job": serialize(job),
        "events": events,
        "receipt_id": receipt["receipt_id"] if receipt else None,
    }


@api_router.post("/jobs/{job_id}/hold")
def hold_job(job_id: str):
    job = jobs_col.find_one({"job_id": job_id})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["state"] not in ("queued", "researching", "result_ready"):
        raise HTTPException(status_code=400, detail=f"Cannot hold a job in state '{job['state']}'")
    if job["state"] == "result_ready":
        set_state = "delivery_held"
    else:
        set_state = job["state"]
    jobs_col.update_one({"job_id": job_id}, {"$set": {"hold_delivery": True, "state": set_state, "updated_at": iso_now()}})
    if set_state == "delivery_held":
        add_event(job_id, "delivery_held", "Delivery intentionally held by researcher")
    return {"job": serialize(jobs_col.find_one({"job_id": job_id}))}


@api_router.post("/jobs/{job_id}/release")
def release_job(job_id: str):
    job = jobs_col.find_one({"job_id": job_id})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["state"] != "delivery_held":
        raise HTTPException(status_code=400, detail=f"Cannot release a job in state '{job['state']}'")
    jobs_col.update_one({"job_id": job_id}, {"$set": {"hold_delivery": False, "updated_at": iso_now()}})
    add_event(job_id, "delivery_released", "Hold released - worker will resolve the return address fresh and deliver")
    if job.get("result"):
        start_job_thread(deliver_result, job_id)
    else:
        start_job_thread(run_research, job_id)
    return {"job": serialize(jobs_col.find_one({"job_id": job_id}))}


@api_router.post("/jobs/{job_id}/retry")
def retry_job(job_id: str):
    job = jobs_col.find_one({"job_id": job_id})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["state"] == "delivered":
        raise HTTPException(status_code=400, detail="Job already delivered - refusing to duplicate delivery")
    if not job.get("result"):
        start_job_thread(run_research, job_id)
        add_event(job_id, "research_retry", "Research restarted for the same job")
    else:
        start_job_thread(deliver_result, job_id)
        add_event(job_id, "delivery_retry", "Delivery retried for the same job (same job ID preserved)")
    return {"job": serialize(jobs_col.find_one({"job_id": job_id}))}


# ---------- agents / runtimes ----------


@api_router.get("/agents")
def list_agents():
    agents = [live_runtime_status(rt) for rt in RUNTIMES]
    default_ens = get_setting("default_ens")
    destination = None
    if default_ens:
        try:
            res = resolve_ens(default_ens, persist=False)
            destination = {"ens_name": default_ens, "inbox": res.get("inbox"), "timestamp": res.get("timestamp")}
        except ENSError:
            destination = {"ens_name": default_ens, "inbox": None, "timestamp": None}
    return {"agents": agents, "destination": destination, "network": "sepolia"}


@api_router.get("/agents/{agent_id}/health")
def agent_health(agent_id: str):
    rt = _runtime_by_id(agent_id)
    return live_runtime_status(rt)


class InboxControlResponse(BaseModel):
    status: str = None


@api_router.post("/agents/{agent_id}/disable")
def agent_disable(agent_id: str):
    rt = _runtime_by_id(agent_id)
    resp = requests.post(f"http://127.0.0.1:{rt['port']}/disable", headers={"X-Postbox-Token": os.environ.get("RUNTIME_INTERNAL_TOKEN", "")}, timeout=5)
    resp.raise_for_status()
    return resp.json()


@api_router.post("/agents/{agent_id}/enable")
def agent_enable(agent_id: str):
    rt = _runtime_by_id(agent_id)
    resp = requests.post(f"http://127.0.0.1:{rt['port']}/enable", headers={"X-Postbox-Token": os.environ.get("RUNTIME_INTERNAL_TOKEN", "")}, timeout=5)
    resp.raise_for_status()
    return resp.json()


# ---------- ENS ----------


@api_router.get("/ens/resolve")
def ens_resolve(name: str):
    try:
        return resolve_ens(name, persist=True)
    except ENSError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@api_router.get("/ens/history")
def ens_history(limit: int = 25):
    return {"history": serialize_list(ens_lookups_col.find({}, sort=[("timestamp", -1)]).limit(min(limit, 100)))}


@api_router.get("/ens/updates")
def ens_updates():
    return {"updates": serialize_list(ens_updates_col.find({}, sort=[("confirmed_at", -1)]).limit(50))}


class ENSUpdateConfirmation(BaseModel):
    name: str
    tx_hash: str
    new_value: str
    old_value: str = None


@api_router.post("/ens/update-confirmed")
def ens_update_confirmed(body: ENSUpdateConfirmation):
    """Only records a migration after a LIVE re-resolution sees the new value."""
    try:
        resolution = resolve_ens(body.name, persist=True)
    except ENSError as exc:
        raise HTTPException(status_code=400, detail=f"Re-resolution failed: {exc}")
    resolved_inbox = resolution.get("inbox") or ""
    if resolved_inbox.rstrip("/") != normalize_url(body.new_value):
        raise HTTPException(
            status_code=400,
            detail={
                "confirmed": False,
                "message": "Live ENS resolution does not show the new value yet",
                "resolved_inbox": resolved_inbox or None,
            },
        )
    block = get_tx_block(body.tx_hash)
    doc = {
        "name": normalize_name(body.name),
        "tx_hash": body.tx_hash,
        "old_value": body.old_value,
        "new_value": resolved_inbox,
        "block": block,
        "confirmed_at": iso_now(),
        "network": "sepolia",
        "re_resolved": True,
    }
    ens_updates_col.insert_one(doc)

    active = list(
        jobs_col.find(
            {"state": {"$in": ["queued", "researching", "result_ready", "delivery_held"]}},
            {"job_id": 1, "ens_name": 1},
        )
    )
    if active:
        events_col.insert_many(
            [
                {
                    "job_id": job["job_id"],
                    "event_type": "ens_record_update_confirmed",
                    "detail": f"ENS record update confirmed on-chain (tx {body.tx_hash[:16]}...) -> {resolved_inbox}",
                    "extra": {"tx_hash": body.tx_hash, "new_value": resolved_inbox, "block": block},
                    "timestamp": iso_now(),
                }
                for job in active
            ]
        )
        matching = [job["job_id"] for job in active if job.get("ens_name") == normalize_name(body.name)]
        if matching:
            jobs_col.update_many({"job_id": {"$in": matching}}, {"$set": {"ens_tx_hash": body.tx_hash}})

    return {"confirmed": True, "resolved_inbox": resolved_inbox, "block": block, "tx_hash": body.tx_hash}


def normalize_url(u: str) -> str:
    return (u or "").strip().rstrip("/")


# ---------- inbox ----------


@api_router.get("/inbox")
def inbox_list(box: str = "all", search: str = None, runtime: str = None, limit: int = 200):
    docs = []
    total_unread = 0
    for label, coll in [("Runtime A", runtime_a_messages), ("Runtime B", runtime_b_messages)]:
        if runtime and runtime not in label.lower():
            continue
        q = {}
        if box == "unread":
            q["read"] = False
        if search:
            rx = {"$regex": re.escape(search), "$options": "i"}
            q["$or"] = [{"task": rx}, {"job_id": rx}, {"repo_full_name": rx}]
        total_unread += coll.count_documents({"read": False})
        docs.extend(serialize_list(coll.find(q, {"result_markdown": 0}, sort=[("received_at", -1)]).limit(min(limit, 500))))
    docs.sort(key=lambda d: d.get("received_at") or "", reverse=True)
    return {"messages": docs, "unread": total_unread}


@api_router.get("/inbox/message")
def inbox_message(runtime: str, job_id: str):
    coll = runtime_a_messages if (runtime or "").lower().startswith("runtime a") else runtime_b_messages
    m = coll.find_one({"job_id": job_id})
    if not m:
        raise HTTPException(status_code=404, detail="Message not found")
    return {"message": serialize(m)}


@api_router.get("/inbox/summary")
def inbox_summary():
    total = runtime_a_messages.count_documents({}) + runtime_b_messages.count_documents({})
    unread = runtime_a_messages.count_documents({"read": False}) + runtime_b_messages.count_documents({"read": False})
    return {"total": total, "unread": unread}


class MarkReadRequest(BaseModel):
    runtime: str
    job_id: str


@api_router.post("/inbox/read")
def inbox_mark_read(body: MarkReadRequest):
    coll = runtime_a_messages if body.runtime.lower().startswith("runtime a") else runtime_b_messages
    coll.update_one({"job_id": body.job_id}, {"$set": {"read": True}})
    return {"ok": True}


# ---------- receipts ----------


@api_router.get("/receipts")
def receipts_list():
    return {"receipts": serialize_list(receipts_col.find({}, sort=[("delivered_at", -1)]).limit(200))}


@api_router.get("/receipts/{receipt_id}")
def receipt_detail(receipt_id: str):
    receipt = receipts_col.find_one({"receipt_id": receipt_id})
    if not receipt:
        raise HTTPException(status_code=404, detail="Receipt not found")
    job = jobs_col.find_one({"job_id": receipt["job_id"]})
    out = serialize(receipt)
    out["job"] = serialize(job) if job else None
    return out


@api_router.post("/receipts/{receipt_id}/verify")
def receipt_verify(receipt_id: str):
    receipt = receipts_col.find_one({"receipt_id": receipt_id})
    if not receipt:
        raise HTTPException(status_code=404, detail="Receipt not found")
    if not receipt.get("signature"):
        return {"verified": False, "reason": "No acknowledgment signature stored for this receipt", "recovered_address": None}
    recovered, valid = verify_text(receipt["ack_message"], receipt["signature"], receipt["signer_address"])
    return {"verified": valid, "recovered_address": recovered, "expected_address": receipt["signer_address"], "verified_at": iso_now()}


@api_router.get("/public/receipts/{receipt_id}")
def public_receipt(receipt_id: str):
    receipt = receipts_col.find_one({"receipt_id": receipt_id})
    if not receipt:
        raise HTTPException(status_code=404, detail="Receipt not found")
    job = jobs_col.find_one({"job_id": receipt["job_id"]})
    return {
        "receipt_id": receipt["receipt_id"],
        "job_id": receipt["job_id"],
        "ens_name": receipt["ens_name"],
        "delivered_at": receipt["delivered_at"],
        "created_at": receipt["created_at"],
        "result_hash": receipt["result_hash"],
        "signer_address": receipt["signer_address"],
        "verified": receipt.get("verified", False),
        "network": receipt["network"],
        "repository": job.get("repo_full_name") if job else None,
        "task_title": job.get("task") if job else None,
    }


# ---------- settings & integrations ----------


@api_router.get("/settings")
def get_settings():
    doc = settings_col.find_one({"key": "app"})
    defaults = {
        "display_name": "",
        "default_ens": "",
        "default_task": DEFAULT_TASK,
        "hold_delivery_default": False,
        "retry_policy": "manual",
        "delivery_timeout": 20,
        "health_interval": 30,
    }
    if doc:
        defaults.update(doc.get("value", {}))
    return {"settings": defaults}


class SettingsUpdate(BaseModel):
    display_name: str = None
    default_ens: str = None
    default_task: str = None
    hold_delivery_default: bool = None
    retry_policy: str = None
    delivery_timeout: int = None
    health_interval: int = None
    runtime_a_endpoint: str = None
    runtime_b_endpoint: str = None


@api_router.put("/settings")
def put_settings(body: SettingsUpdate):
    current = settings_col.find_one({"key": "app"})
    value = (current or {}).get("value", {})
    for k, v in body.model_dump(exclude_none=True).items():
        value[k] = v
    settings_col.update_one({"key": "app"}, {"$set": {"value": value}}, upsert=True)
    if body.default_ens:
        set_setting("default_ens", normalize_name(body.default_ens))
    return {"settings": value}


@api_router.get("/integrations")
def integrations():
    for rt in RUNTIMES:
        pass
    statuses = {
        "github": {
            "label": "GitHub",
            "status": "configured" if os.environ.get("GITHUB_TOKEN") else "configured",
            "detail": "Public GitHub API (unauthenticated)" if not os.environ.get("GITHUB_TOKEN") else "Public GitHub API with token",
        },
        "ai": {
            "label": "AI research provider (OpenRouter)",
            "status": "configured" if os.environ.get("OPENROUTER_API_KEY") else "not_configured",
            "detail": "Set OPENROUTER_API_KEY to enable release research" if not os.environ.get("OPENROUTER_API_KEY") else "OpenRouter chat completions",
        },
        "ens_rpc": {
            "label": "ENS RPC (Sepolia)",
            "status": "configured" if os.environ.get("SEPOLIA_RPC_URL") else "not_configured",
            "detail": os.environ.get("SEPOLIA_RPC_URL", ""),
        },
    }
    agents = [live_runtime_status(rt) for rt in RUNTIMES]
    for a in agents:
        statuses[a["id"]] = {
            "label": a["name"],
            "status": "configured" if a["online"] else "connection_failed",
            "detail": f"{a['endpoint']} - {a['status']}",
        }
    return {"integrations": statuses}
