"""Focused regression checks for validation, job transitions, and read-only APIs."""
import os

import pytest
import requests


BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")


def test_invalid_repo_and_ens_are_rejected():
    bad_repo = requests.post(
        f"{BASE_URL}/api/jobs",
        json={"repo_url": "https://example.com/nope", "ens_name": "postbox-agent.eth"},
    )
    assert bad_repo.status_code == 400
    bad_ens = requests.post(
        f"{BASE_URL}/api/jobs",
        json={"repo_url": "github.com/vercel/next.js", "ens_name": "not an ens"},
    )
    assert bad_ens.status_code == 400


def test_known_job_transition_validation_and_same_id():
    pytest.skip("Seeded demo job must not be mutated by regression tests")
    job_id = "job_7f3fbdff"
    hold = requests.post(f"{BASE_URL}/api/jobs/{job_id}/hold")
    assert hold.status_code == 400
    release = requests.post(f"{BASE_URL}/api/jobs/{job_id}/release")
    assert release.status_code == 200
    retry = requests.post(f"{BASE_URL}/api/jobs/{job_id}/retry")
    assert retry.status_code == 200
    assert retry.json()["job"]["job_id"] == job_id


def test_agents_inbox_receipts_read_only_shapes():
    agents = requests.get(f"{BASE_URL}/api/agents")
    assert agents.status_code == 200
    assert {a["id"] for a in agents.json()["agents"]} == {"runtime-a", "runtime-b"}
    inbox = requests.get(f"{BASE_URL}/api/inbox")
    assert inbox.status_code == 200
    assert isinstance(inbox.json()["messages"], list)
    summary = requests.get(f"{BASE_URL}/api/inbox/summary")
    assert summary.status_code == 200
    receipts = requests.get(f"{BASE_URL}/api/receipts")
    assert receipts.status_code == 200
    assert isinstance(receipts.json()["receipts"], list)