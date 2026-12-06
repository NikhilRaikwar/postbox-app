# Architecture

```
┌───────────────────────────┐        ┌──────────────────────────────┐
│  React frontend (:3000)   │  /api  │  FastAPI backend (:8001)     │
│  landing page (/)         │ ─────► │  routes.py                   │
│  Delivery Studio (/app)   │        │  ├─ jobs / hold / release    │
│  Agents, Inbox, History,  │        │  ├─ agents (health proxy)    │
│  Receipts, ENS, Settings  │        │  ├─ ens/resolve (live)       │
└───────────────────────────┘        │  ├─ inbox / receipts         │
                                     │  └─ settings / integrations  │
┌───────────────────────────┐        │                              │
│  worker.py (threads)      │ ◄───── │  state machine: queued →     │
│  GitHub API + OpenRouter  │        │  researching → result_ready →│
│  ENS re-resolution        │        │  (held) → resolving →        │
│  envelope signing         │        │  delivering → awaiting_ack → │
└───────────────────────────┘        │  delivered | failed          │
                                     └──────┬───────────────────────┘
┌───────────────────────────┐               │  internal token
│  Runtime A (:8002)  ◄──────────────────── ─┤  POST /deliver
│  Runtime B (:8003)  ◀──────────────────── ─┤
│  inbox microservices       │               │
│  /health /deliver          │               │
│  /disable /enable          │               │
│  sign acks (recipient key) │               │
└────────────┬──────────────┘                │
             └────────── MongoDB: jobs, events, receipts,          │
               ens_lookups, ens_updates, runtime_{a,b}_messages ◄──┘
```

## Public mounting

Both runtime apps are also mounted inside the backend at `/api/inboxes/runtime-a` and `/api/inboxes/runtime-b`, so the Kubernetes ingress (`/api/* → :8001`) exposes them at public HTTPS URLs. That is what goes into the ENS `postbox.inbox` record; the delivery worker authenticates with `RUNTIME_INTERNAL_TOKEN`.

## Trust chain

1. **Envelope** — backend signs `postbox-result\njob:{id}\nresult:{hash}` with `POSTBOX_SENDER_KEY`; runtime verifies sender binding.
2. **Acknowledgment** — runtime signs `postbox-ack\njob:{id}\nresult:{hash}\nruntime:{name}\nreceived_at:{ts}` with `POSTBOX_RECIPIENT_KEY`; backend recovers the address and only issues a receipt on a valid recovery.
3. **Receipt** — stores the signature, signer address, result hash, both endpoints and the ENS tx hash; `POST /api/receipts/:id/verify` re-verifies on demand. The public route serves a sanitized projection.

## ENS resolution

Two-stage ENSIP-1 resolution on Sepolia: registry `0x0000…2e1e` → `resolver(node)` → `addr(node)` + `text(node, "postbox.inbox")` via `web3.py`. Writes are never done server-side: the browser signs `setText` with the user's own wallet, and the backend records an update only after a fresh resolution observes the new value.
