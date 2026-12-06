# Judge demo script — Postbox

**Goal:** prove that a job started before the destination changed is delivered afterward to the newly resolved inbox — with the same job ID and the same ENS identity.

## Pre-flight (one time)

1. MetaMask on **Sepolia** with test ETH.
2. Own the ENS name you'll use (e.g. `postbox-agent.eth`) and set a resolver on it.
3. Backend live: `GET /api/health` → `rpc_ok: true`, both runtimes `online`.

## The demo (≈3 minutes)

1. Open the landing page → **Try Postbox** → Delivery Studio.
2. Enter a real repo (`github.com/psf/requests`), the default task, your ENS name → **Resolve** shows the current inbox (or "no record yet" honestly).
3. Tick **Hold delivery** → **Send Task**.
   - Watch the tracker: *Task dispatched → Research in progress → Result ready (held on purpose)*.
   - The worker fetched the **real** latest release and generated a **real** AI summary.
4. Open **My Agents** → power-off **Runtime A** (its health honestly flips to `disabled`/offline).
5. In the **Moving day!** panel: Connect wallet → **Move address to Runtime B**.
   - MetaMask asks you to confirm the `setText("postbox.inbox", <Runtime B public URL>)` transaction.
   - The panel walks: authorize → tx submitted (hash + Sepolia link) → wait for confirmation → **re-resolve** → confirm new destination.
   - The backend records the update **only** after a live re-resolution sees the new value.
6. Back in Delivery Studio → open the held job → **Release delivery**.
   - Timeline: *fresh ENS resolution → delivery attempted → result received → acknowledgment signed → signature verified → delivery completed*.
7. **Receipts** → open the postcard → **DELIVERED** stamp → **Verify acknowledgment** (re-checks the signature server-side).
8. Show the job ID and ENS name on the receipt: **unchanged** — only the destination moved.

## Values for the ENS record

| Record | Value |
|---|---|
| `postbox.inbox` (Runtime A) | `<POSTBOX_PUBLIC_API_URL>/api/inboxes/runtime-a` |
| `postbox.inbox` (Runtime B) | `<POSTBOX_PUBLIC_API_URL>/api/inboxes/runtime-b` |

`POSTBOX_PUBLIC_API_URL` is the deployed FastAPI HTTPS origin (see Settings → Integrations or `GET /api/health`).

## Honest-failure demo (optional, 30s)

Release a held job **before** any ENS record exists: the worker fails with *"ENS return address has no postbox.inbox record"* — no fake delivery, no fake receipt. That's the point.
