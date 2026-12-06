# Postbox — Setup & Deployment Notes

**postbox.** — a permanent return address for AI agents.
Marketing site: `/` · Workspace: `/app`

## Architecture

- **Frontend** — React (CRA) + Tailwind, port 3000 (supervisor-managed). Routes: `/`, `/app`, `/app/agents`, `/app/deliveries/:id`, `/app/inbox`, `/app/history`, `/app/receipts`, `/app/receipts/:id`, `/app/ens`, `/app/settings`, public `/receipts/:id`.
- **Backend API** — FastAPI, port 8001 (supervisor-managed), all routes under `/api`.
- **Runtime A / Runtime B** — two real FastAPI inbox microservices started by the backend on `127.0.0.1:8002` and `127.0.0.1:8003`. Each exposes `/health`, `/deliver`, `/disable`, `/enable`. Disable/Enable is an honest API-level inbox disable (health reports `disabled`); it is labeled as such in the UI.
- **MongoDB** — jobs, events, receipts, ENS lookups/updates, runtime inbox messages (collections `runtime_a_messages` / `runtime_b_messages`).

## Environment (backend/.env)

| Variable | Purpose |
|---|---|
| `MONGO_URL`, `DB_NAME` | Database (pre-configured) |
| `SEPOLIA_RPC_URL` | Public Sepolia RPC used for live ENS resolution |
| `RUNTIME_INTERNAL_TOKEN` | Shared secret between API and runtime inboxes |
| `RUNTIME_A_PORT` / `RUNTIME_B_PORT` | 8002 / 8003 |
| `OPENROUTER_MODEL` | Research model (default `openai/gpt-4o-mini`) |
| `OPENROUTER_API_KEY` | **Secret** — set via the app's Secrets manager, never committed |
| `POSTBOX_RECIPIENT_KEY` | **Secret** — Ethereum key used by both runtime inboxes to sign acknowledgments |
| `POSTBOX_SENDER_KEY` | **Secret** (optional) — Ethereum key used to sign the result envelope |
| `GITHUB_TOKEN` (optional) | Raises GitHub API rate limits |

## ENS integration (real, Sepolia)

- Reads: registry `0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e` → resolver → `addr()` + text record `postbox.inbox` via `web3.py`.
- Writes: performed **by the user's MetaMask** in the browser (ethers v6 `setText` on the name's resolver). The backend only records an update after a **live re-resolution** confirms the new value (`POST /api/ens/update-confirmed`).
- `postbox.inbox` is clearly labeled a Postbox application-specific text record, not an ENS standard.
- Demo values: point the record at `http://127.0.0.1:8002` (Runtime A) or `http://127.0.0.1:8003` (Runtime B).

## Demo script (judge flow)

1. Open `/` → **Try Postbox** → Delivery Studio.
2. Enter a public repo (e.g. `github.com/anthropics/claude-code`), keep the default task, enter your Sepolia ENS name, resolve it.
3. Optionally enable **Hold delivery**.
4. **Send Task** → the worker fetches the real latest release, summarizes it with OpenRouter, and reaches `result_ready` (or `delivery_held`).
5. My Agents → disable Runtime A's inbox → connect MetaMask → **Move address to Runtime B** (signs the `postbox.inbox` update) → transaction confirms → backend re-resolves and records the event.
6. Release delivery → the worker resolves ENS fresh, delivers to Runtime B, verifies the signed acknowledgment, and issues a receipt.
7. Receipts → open the postcard receipt → **Verify acknowledgment** re-checks the signature server-side. The public route `/receipts/:id` shares a sanitized receipt.

## Honest-state policy

No fabricated transactions, wallets, ENS records, GitHub data, signatures, or metrics. Missing credentials surface as clear integration states in Settings → Integrations, and jobs fail with explicit error events instead of pretending.
