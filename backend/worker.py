import hashlib
import os
import threading

import httpx

from db import events_col, iso_now, jobs_col, receipts_col, serialize
from ens_util import ENSError, get_tx_block, resolve_ens, validate_inbox_url
from research import (
    AIError,
    GitHubError,
    NoReleasesError,
    fetch_latest_release,
    parse_repo,
    summarize_release,
)


class JobNotFound(Exception):
    pass


def add_event(job_id: str, event_type: str, detail: str = "", extra: dict = None):
    doc = {
        "job_id": job_id,
        "event_type": event_type,
        "detail": detail,
        "extra": extra or {},
        "timestamp": iso_now(),
    }
    events_col.insert_one(doc)
    return serialize(doc)


def set_job_state(job_id: str, state: str, **fields):
    update = {"state": state, "updated_at": iso_now()}
    update.update(fields)
    jobs_col.update_one({"job_id": job_id}, {"$set": update})


def result_hash(text: str) -> str:
    return "0x" + hashlib.sha256(text.encode()).hexdigest()


def maybe_auto_retry(job_id: str, attempts: int):
    from db import settings_col

    doc = settings_col.find_one({"key": "app"})
    policy = ((doc or {}).get("value") or {}).get("retry_policy", "manual")
    if policy == "auto" and attempts < 3:
        t = threading.Timer(15.0, deliver_result, args=(job_id,))
        t.daemon = True
        t.start()
        add_event(job_id, "delivery_retry", f"Automatic retry {attempts}/3 scheduled in 15s (same job ID preserved)")


def start_job_thread(target, job_id: str):
    t = threading.Thread(target=target, args=(job_id,), daemon=True)
    t.start()
    return t


def run_research(job_id: str):
    job = jobs_col.find_one({"job_id": job_id})
    if not job:
        return
    try:
        owner, repo = parse_repo(job["repo_url"])
        set_job_state(job_id, "researching")
        add_event(job_id, "research_worker_started", f"Research worker picked up job for {owner}/{repo}")

        release = fetch_latest_release(owner, repo)
        add_event(
            job_id,
            "github_release_fetched",
            f"Fetched release {release['tag']} of {owner}/{repo}",
            {"tag": release["tag"], "url": release["url"], "published_at": release["published_at"]},
        )

        ai = summarize_release(owner, repo, release)
        add_event(job_id, "ai_result_generated", f"Research result generated with {ai['model']}", {"model": ai["model"]})

        rh = result_hash(ai["summary_markdown"])
        result = {
            "repo_full_name": f"{owner}/{repo}",
            "release": release,
            "summary_markdown": ai["summary_markdown"],
            "model": ai["model"],
            "result_hash": rh,
        }
        if job.get("hold_delivery"):
            set_job_state(
                job_id,
                "delivery_held",
                result=result,
                result_hash=rh,
                error=None,
            )
            add_event(job_id, "delivery_held", "Delivery intentionally held by researcher for the migration demo")
        else:
            set_job_state(job_id, "result_ready", result=result, result_hash=rh, error=None)
            start_job_thread(deliver_result, job_id)
    except NoReleasesError as exc:
        set_job_state(job_id, "failed", error=str(exc))
        add_event(job_id, "job_failed", str(exc))
    except (GitHubError, AIError) as exc:
        set_job_state(job_id, "failed", error=str(exc))
        add_event(job_id, "job_failed", str(exc))
    except Exception as exc:
        set_job_state(job_id, "failed", error=f"Unexpected research error: {exc}")
        add_event(job_id, "job_failed", f"Unexpected research error: {exc}")


def deliver_result(job_id: str):
    job = jobs_col.find_one({"job_id": job_id})
    if not job or not job.get("result"):
        return
    try:
        set_job_state(job_id, "resolving")
        resolution = resolve_ens(job["ens_name"], persist=False)
        inbox = resolution.get("inbox")
        add_event(
            job_id,
            "fresh_ens_resolution",
            f"Resolved {job['ens_name']} -> {inbox or 'no postbox.inbox record'}",
            {
                "inbox": inbox,
                "block": resolution.get("block"),
                "timestamp": resolution.get("timestamp"),
                "ens_name": job["ens_name"],
            },
        )
        if not inbox:
            set_job_state(job_id, "failed", error="ENS return address has no postbox.inbox record")
            add_event(job_id, "job_failed", "No postbox.inbox record found on the ENS name")
            return
        inbox = validate_inbox_url(inbox)

        set_job_state(job_id, "delivering", resolved_inbox=inbox, resolved_at=iso_now())
        attempts = (job.get("delivery_attempts") or 0) + 1
        jobs_col.update_one({"job_id": job_id}, {"$set": {"delivery_attempts": attempts}})
        add_event(job_id, "delivery_attempted", f"Delivering signed result envelope to {inbox}", {"endpoint": inbox})

        import crypto

        envelope = {
            "job_id": job_id,
            "task": job["task"],
            "repo_full_name": job["result"].get("repo_full_name", ""),
            "ens_name": job["ens_name"],
            "result_markdown": job["result"]["summary_markdown"],
            "result_hash": job["result_hash"],
            "created_at": job["created_at"],
        }
        sender_key = crypto.get_sender_key()
        headers = {"X-Postbox-Token": os.environ.get("RUNTIME_INTERNAL_TOKEN", "")}
        if sender_key:
            sig, addr = crypto.sign_text(crypto.result_envelope_message(job_id, envelope["result_hash"]), sender_key)
            envelope["envelope_signature"] = sig
            envelope["sender_address"] = addr

        with httpx.Client(timeout=20) as client:
            resp = client.post(inbox.rstrip("/") + "/deliver", json=envelope, headers=headers)

        if resp.status_code == 503:
            detail = resp.json().get("detail", "inbox disabled")
            set_job_state(job_id, "failed", error=f"Receiving inbox unavailable: {detail}")
            add_event(job_id, "original_runtime_unavailable", f"{inbox} reported unavailable: {detail}")
            maybe_auto_retry(job_id, attempts)
            return
        if resp.status_code == 401:
            set_job_state(job_id, "failed", error="Inbox rejected the delivery credentials")
            add_event(job_id, "job_failed", "Inbox rejected internal delivery credentials")
            return
        resp.raise_for_status()
        ack = resp.json()

        set_job_state(job_id, "awaiting_acknowledgment")
        add_event(job_id, "result_received", f"Result received by {ack.get('runtime')}", {"runtime": ack.get("runtime"), "duplicate": ack.get("duplicate", False)})
        add_event(job_id, "acknowledgment_signed", f"Acknowledgment signed by {ack.get('signer_address')}", {"signer_address": ack.get("signer_address")})

        expected_msg = ack.get("message", "")
        recovered, valid = crypto.verify_text(expected_msg, ack.get("signature") or "", ack.get("signer_address"))
        if not (ack.get("signature") and valid):
            set_job_state(job_id, "failed", error="Acknowledgment signature could not be verified")
            add_event(job_id, "signature_verification_failed", "Signature verification failed - no receipt issued")
            return
        add_event(job_id, "signature_verified", f"Signature verified for {recovered}", {"recovered_address": recovered})

        receipt_id = "rcpt_" + hashlib.sha256(f"{job_id}:{ack['received_at']}".encode()).hexdigest()[:10]
        existing_receipt = receipts_col.find_one({"job_id": job_id})
        if not existing_receipt:
            receipts_col.insert_one(
                {
                    "receipt_id": receipt_id,
                    "job_id": job_id,
                    "ens_name": job["ens_name"],
                    "original_inbox": job.get("original_inbox"),
                    "final_inbox": inbox,
                    "created_at": job["created_at"],
                    "delivered_at": ack.get("received_at"),
                    "ens_tx_hash": job.get("ens_tx_hash"),
                    "result_hash": job["result_hash"],
                    "signer_address": ack.get("signer_address"),
                    "signature": ack.get("signature"),
                    "ack_message": ack.get("message"),
                    "network": "sepolia",
                    "verified": True,
                }
            )
        delivered_at = ack.get("received_at")
        set_job_state(
            job_id,
            "delivered",
            delivered_at=delivered_at,
            error=None,
            ack={
                "message": ack.get("message"),
                "signature": ack.get("signature"),
                "signer_address": ack.get("signer_address"),
                "received_at": delivered_at,
                "runtime": ack.get("runtime"),
            },
        )
        add_event(job_id, "delivery_completed", f"Delivery completed at {inbox}", {"endpoint": inbox, "receipt_id": receipt_id})
    except ENSError as exc:
        set_job_state(job_id, "failed", error=str(exc))
        add_event(job_id, "job_failed", str(exc))
    except httpx.HTTPError as exc:
        set_job_state(job_id, "failed", error=f"Inbox unreachable: {exc}")
        add_event(job_id, "original_runtime_unavailable", f"Could not reach {job.get('resolved_inbox')}: {exc}")
    except Exception as exc:
        set_job_state(job_id, "failed", error=f"Unexpected delivery error: {exc}")
        add_event(job_id, "job_failed", f"Unexpected delivery error: {exc}")


def mark_ens_update(job_id: str, tx_hash: str, new_value: str, block):
    add_event(
        job_id,
        "ens_record_update_confirmed",
        f"ENS record update confirmed on-chain (tx {tx_hash[:16]}...) -> {new_value}",
        {"tx_hash": tx_hash, "new_value": new_value, "block": block},
    )
