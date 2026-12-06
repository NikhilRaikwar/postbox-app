import os
import threading

from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel

import crypto
from db import iso_now, runtime_a_messages, runtime_b_messages

INTERNAL_TOKEN = os.environ.get("RUNTIME_INTERNAL_TOKEN", "")


class DeliveryEnvelope(BaseModel):
    job_id: str
    task: str
    repo_full_name: str
    ens_name: str
    result_markdown: str
    result_hash: str
    created_at: str
    sender_address: str = None
    envelope_signature: str = None


def build_runtime(name: str, port: int, collection) -> FastAPI:
    app = FastAPI(title=f"Postbox {name}", docs_url=None, redoc_url=None)
    lock = threading.Lock()

    def _authorized(token: str):
        if not INTERNAL_TOKEN or token != INTERNAL_TOKEN:
            raise HTTPException(status_code=401, detail="Unauthorized")

    @app.get("/health")
    @app.get("/api/health")
    def health():
        disabled = getattr(app.state, "disabled", False)
        return {
            "status": "disabled" if disabled else "online",
            "runtime": name,
            "endpoint": f"http://127.0.0.1:{port}",
            "signer_address": crypto.signer_address(),
            "time": iso_now(),
        }

    @app.post("/deliver")
    def deliver(envelope: DeliveryEnvelope, x_postbox_token: str = Header(default="")):
        _authorized(x_postbox_token)
        if getattr(app.state, "disabled", False):
            raise HTTPException(status_code=503, detail=f"{name} inbox is disabled")

        existing = collection.find_one({"job_id": envelope.job_id})
        if existing:
            return {
                "received": True,
                "duplicate": True,
                "runtime": name,
                "job_id": envelope.job_id,
                "message": existing.get("ack_message"),
                "signature": existing.get("ack_signature"),
                "signer_address": existing.get("signer_address"),
                "received_at": existing.get("received_at"),
            }

        envelope_valid = None
        envelope_signer = None
        if envelope.envelope_signature and envelope.sender_address:
            msg = crypto.result_envelope_message(envelope.job_id, envelope.result_hash)
            envelope_signer, envelope_valid = crypto.verify_text(
                msg, envelope.envelope_signature, envelope.sender_address
            )

        received_at = iso_now()
        key = crypto.get_runtime_signer_key()
        ack_text = crypto.ack_message(envelope.job_id, envelope.result_hash, name, received_at)
        signature, signer = crypto.sign_text(ack_text, key)

        collection.insert_one(
            {
                "job_id": envelope.job_id,
                "runtime": name,
                "task": envelope.task,
                "repo_full_name": envelope.repo_full_name,
                "ens_name": envelope.ens_name,
                "result_markdown": envelope.result_markdown,
                "result_hash": envelope.result_hash,
                "created_at": envelope.created_at,
                "received_at": received_at,
                "read": False,
                "envelope_signature_valid": envelope_valid,
                "envelope_signer": envelope_signer,
                "ack_message": ack_text,
                "ack_signature": signature,
                "signer_address": signer,
            }
        )
        if not signature:
            raise HTTPException(
                status_code=500,
                detail="Received result but no signing key configured for acknowledgment",
            )
        return {
            "received": True,
            "duplicate": False,
            "runtime": name,
            "job_id": envelope.job_id,
            "message": ack_text,
            "signature": signature,
            "signer_address": signer,
            "received_at": received_at,
            "envelope_signature_valid": envelope_valid,
        }

    @app.post("/disable")
    def disable(x_postbox_token: str = Header(default="")):
        _authorized(x_postbox_token)
        app.state.disabled = True
        return {"runtime": name, "status": "disabled"}

    @app.post("/enable")
    def enable(x_postbox_token: str = Header(default="")):
        _authorized(x_postbox_token)
        app.state.disabled = False
        return {"runtime": name, "status": "online"}

    app.state.disabled = False
    app.state.port = port
    return app


def make_runtimes():
    port_a = int(os.environ.get("RUNTIME_A_PORT", "8002"))
    port_b = int(os.environ.get("RUNTIME_B_PORT", "8003"))
    return [
        {
            "id": "runtime-a",
            "name": "Runtime A",
            "role": "Original inbox",
            "port": port_a,
            "app": build_runtime("Runtime A", port_a, runtime_a_messages),
        },
        {
            "id": "runtime-b",
            "name": "Runtime B",
            "role": "Replacement inbox",
            "port": port_b,
            "app": build_runtime("Runtime B", port_b, runtime_b_messages),
        },
    ]


RUNTIMES = make_runtimes()
