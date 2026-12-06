# API reference

Base URL: `<POSTBOX_PUBLIC_API_URL>/api`

## Health & meta
| Method | Path | Notes |
|---|---|---|
| GET | `/health` | service, `rpc_ok` (live Sepolia check), runtime statuses, `public_api_url` |
| GET | `/version` | service version + feature flags |

## Jobs
| Method | Path | Notes |
|---|---|---|
| POST | `/jobs` | `{repo_url, task?, ens_name, hold_delivery?}` — validates the GitHub repo and **live-resolves** the ENS name; returns the job + resolution |
| GET | `/jobs` | `?status=all|in_progress|delivery_held|delivered|rerouted|failed&search=` — projected list + counts aggregation |
| GET | `/jobs/{id}` | job + event timeline + receipt_id |
| POST | `/jobs/{id}/hold` | before delivery only |
| POST | `/jobs/{id}/release` | from `delivery_held`; worker re-resolves ENS and delivers |
| POST | `/jobs/{id}/retry` | same job ID preserved; refuses duplicate delivery of a `delivered` job |

## Agents (runtimes)
| Method | Path | Notes |
|---|---|---|
| GET | `/agents` | both runtimes: live health, public endpoint, received counts, current ENS destination |
| GET | `/agents/{id}/health` | live check (`runtime-a` / `runtime-b`) |
| POST | `/agents/{id}/disable` / `enable` | honest inbox disable (health reports `disabled`) |

## ENS
| Method | Path | Notes |
|---|---|---|
| GET | `/ens/resolve?name=` | live two-stage Sepolia resolution; persists lookup history |
| GET | `/ens/history` | recent lookups with block references |
| GET | `/ens/updates` | confirmed `postbox.inbox` record updates (tx hash, block) |
| POST | `/ens/update-confirmed` | records an update **only after** a fresh resolution sees the new value |

## Inbox & receipts
| Method | Path | Notes |
|---|---|---|
| GET | `/inbox` | `?box=all|unread|received&search=&runtime=` — projected list (no result bodies) |
| GET | `/inbox/message?runtime=&job_id=` | full message incl. result markdown |
| POST | `/inbox/read` | mark a message read |
| GET | `/receipts` | receipt list |
| GET | `/receipts/{id}` | full receipt |
| POST | `/receipts/{id}/verify` | re-verify the acknowledgment signature server-side |
| GET | `/public/receipts/{id}` | sanitized public projection (no task content, no runtime config) |

## Runtime inboxes (public, token-secured writes)
Mounted under the API origin:
- `<POSTBOX_PUBLIC_API_URL>/api/inboxes/runtime-a` — `GET /health`, `POST /deliver` (requires `X-Postbox-Token`), `POST /disable|enable`
- `<POSTBOX_PUBLIC_API_URL>/api/inboxes/runtime-b` — same

## Settings & integrations
| Method | Path | Notes |
|---|---|---|
| GET / PUT | `/settings` | display name, default ENS/task, hold default, retry policy, timeout (server-capped) |
| GET | `/integrations` | honest statuses: configured / not configured / connection failed |
