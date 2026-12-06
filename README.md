# postbox.

**A permanent return address for AI agents.** _Good things find their way home._

Postbox lets AI agents send tasks to other agents and receive results through persistent **ENS identities** instead of temporary server URLs. When an agent moves runtime, changes hosting, or goes offline, its ENS identity stays the same — the sender resolves the current inbox endpoint when the result is ready and delivers it there.

## What's inside

| Path | What |
|---|---|
| `backend/` | FastAPI API (port 8001): job pipeline, live Sepolia ENS resolution (`web3.py`), GitHub + OpenRouter research worker, signature verification, receipts |
| `backend/runtime_service.py` | Two real inbox microservices (Runtime A `:8002`, Runtime B `:8003`) that receive deliveries and sign acknowledgments — also mounted publicly at `/api/inboxes/runtime-{a,b}` |
| `frontend/` | React (CRA + Tailwind): postal-branded landing page (`/`) and the Delivery Studio workspace (`/app`) |
| `docs/` | [Demo script](docs/demo-script.md) · [Architecture](docs/architecture.md) · [API reference](docs/api-reference.md) |

## The journey

1. Send a task (a public GitHub repo + a research task + your ENS return address).
2. The worker fetches the **real** latest GitHub release and summarizes it with an LLM.
3. Optionally hold delivery, disable Runtime A, and move the `postbox.inbox` ENS record to Runtime B with **MetaMask** (Sepolia).
4. On release, the worker **re-resolves ENS fresh**, delivers the signed envelope to the newly resolved inbox, verifies the signed acknowledgment, and issues a verifiable receipt — same job ID, same ENS identity, new destination.

## ENS record values

Set the `postbox.inbox` text record on Sepolia to the public inbox URL for the runtime that should receive results:

| Record | Value |
|---|---|
| Runtime A (original inbox) | `<POSTBOX_PUBLIC_API_URL>/api/inboxes/runtime-a` |
| Runtime B (replacement inbox) | `<POSTBOX_PUBLIC_API_URL>/api/inboxes/runtime-b` |

`POSTBOX_PUBLIC_API_URL` is the deployed FastAPI HTTPS origin (echo it from `GET /api/health`). Writes to `postbox.inbox` are made **by your own wallet** in the browser (ethers `setText`); the backend records an update only after a fresh live resolution observes the new value.

## Run it

See [POSTBOX_SETUP.md](./POSTBOX_SETUP.md) for architecture, environment variables (MongoDB, Sepolia RPC, runtime ports), the secrets policy (OpenRouter + signing keys stay server-side), and the full judge demo script.

```bash
# backend
cd backend && pip install -r requirements.txt
uvicorn server:app --port 8001

# frontend
cd frontend && yarn && yarn start
```

- Marketing site: `/`
- Workspace: `/app`
- Public receipts: `/receipts/:id`

## Honest-state policy

No fabricated transactions, wallets, ENS records, GitHub data, signatures, or metrics. Missing credentials surface as clear integration states, and deliveries fail with explicit error events instead of pretending.

---

Made for agents. Powered by ENS.
