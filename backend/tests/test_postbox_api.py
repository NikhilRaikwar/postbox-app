"""Regression coverage for Postbox health, ENS, jobs, runtimes, and settings."""
import os
import time

import pytest
import requests


BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
TOKEN = "7c4a8d9e2b1f6a3e5d0c8b7a4f2e9d1c3b5a7f9e"


@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def test_health_and_integrations(client):
    health = client.get(f"{BASE_URL}/api/health")
    assert health.status_code == 200
    data = health.json()
    assert data["ok"] is True
    assert data["rpc_ok"] is True
    assert data["ai_provider_configured"] is True
    assert data["runtimes"] == {"runtime-a": "online", "runtime-b": "online"}

    integrations = client.get(f"{BASE_URL}/api/integrations")
    assert integrations.status_code == 200
    statuses = integrations.json()["integrations"]
    for key in ("github", "ai", "ens_rpc", "runtime-a", "runtime-b"):
        assert statuses[key]["status"] in ("configured", "online")


def test_ens_empty_record_is_honest(client):
    response = client.get(f"{BASE_URL}/api/ens/resolve", params={"name": "postbox-agent.eth"})
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "postbox-agent.eth"
    assert data["empty_record"] is True
    assert data["inbox"] is None


def test_jobs_list_and_known_job_timeline(client):
    response = client.get(f"{BASE_URL}/api/jobs")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data["jobs"], list)
    assert set(("total", "counts")) <= data.keys()
    known = next((j for j in data["jobs"] if j["job_id"] == "job_7f3fbdff"), None)
    if not known:
        pytest.skip("Known-good seeded job is not present in this environment")
    detail = client.get(f"{BASE_URL}/api/jobs/job_7f3fbdff")
    assert detail.status_code == 200
    payload = detail.json()
    assert payload["job"]["state"] == "delivery_held"
    event_types = {e["event_type"] for e in payload["events"]}
    assert {"task_created", "research_worker_started", "github_release_fetched", "ai_result_generated", "delivery_held"} <= event_types
    assert payload["receipt_id"] is None


def test_runtime_idempotency_and_cleanup():
    url = "http://127.0.0.1:8002/deliver"
    envelope = {
        "job_id": "job_testagent1",
        "task": "t",
        "repo_full_name": "a/b",
        "ens_name": "postbox-agent.eth",
        "result_markdown": "x",
        "result_hash": "0xdeadbeef",
        "created_at": "2026-12-06T00:00:00+00:00",
    }
    headers = {"X-Postbox-Token": TOKEN}
    first = requests.post(url, json=envelope, headers=headers)
    assert first.status_code == 200
    assert first.json()["received"] is True
    second = requests.post(url, json=envelope, headers=headers)
    assert second.status_code == 200
    assert second.json()["duplicate"] is True
    from db import runtime_a_messages
    runtime_a_messages.delete_one({"job_id": "job_testagent1"})


def test_runtime_disable_enable_via_api(client):
    disabled = client.post(f"{BASE_URL}/api/agents/runtime-a/disable")
    assert disabled.status_code == 200
    assert disabled.json()["status"] == "disabled"
    health = client.get(f"{BASE_URL}/api/agents/runtime-a/health")
    assert health.status_code == 200
    assert health.json()["status"] == "disabled"
    enabled = client.post(f"{BASE_URL}/api/agents/runtime-a/enable")
    assert enabled.status_code == 200
    assert enabled.json()["status"] == "online"


def test_settings_persistence(client):
    response = client.put(f"{BASE_URL}/api/settings", json={"display_name": "TEST_Postbox", "retry_policy": "manual"})
    assert response.status_code == 200
    settings = client.get(f"{BASE_URL}/api/settings")
    assert settings.status_code == 200
    assert settings.json()["settings"]["display_name"] == "TEST_Postbox"
    assert settings.json()["settings"]["retry_policy"] == "manual"


def test_receipts_missing_is_404(client):
    response = client.get(f"{BASE_URL}/api/receipts/nonexistent")
    assert response.status_code == 404