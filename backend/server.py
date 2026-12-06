import asyncio
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv

load_dotenv()

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes import api_router
from runtime_service import RUNTIMES

if not os.environ.get("MONGO_URL"):
    raise RuntimeError("MONGO_URL is not configured")
if not os.environ.get("RUNTIME_INTERNAL_TOKEN"):
    raise RuntimeError("RUNTIME_INTERNAL_TOKEN is not configured")


@asynccontextmanager
async def lifespan(app: FastAPI):
    from db import ensure_indexes

    ensure_indexes()

    holders = [
        {"rt": rt, "server": None, "task": None} for rt in RUNTIMES
    ]
    app.state.runtime_holders = holders

    def spawn(holder):
        config = uvicorn.Config(
            holder["rt"]["app"], host="127.0.0.1", port=holder["rt"]["port"], log_level="warning"
        )
        server = uvicorn.Server(config)
        holder["server"] = server
        holder["task"] = asyncio.create_task(server.serve())
        holder["task"].add_done_callback(
            lambda t: print(f"[postbox] runtime {holder['rt']['id']} task finished: {t.exception() if t.done() else None}")
        )

    for holder in holders:
        spawn(holder)

    async def runtime_watchdog():
        # Restart any runtime inbox whose server task died (e.g. bind race after restart)
        while True:
            for holder in holders:
                task = holder["task"]
                if task is None or task.done():
                    print(f"[postbox] restarting runtime {holder['rt']['id']} on port {holder['rt']['port']}")
                    spawn(holder)
            await asyncio.sleep(10)

    watchdog = asyncio.create_task(runtime_watchdog())
    app.state.runtime_watchdog = watchdog

    yield

    watchdog.cancel()
    for holder in holders:
        if holder["server"]:
            holder["server"].should_exit = True
    for holder in holders:
        try:
            await asyncio.wait_for(holder["task"], timeout=5)
        except Exception:
            pass


app = FastAPI(title="Postbox API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("CORS_ORIGINS", "*")],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api")

# Publicly addressable inbox endpoints (through the ingress: /api/* -> backend).
# The ENS postbox.inbox record can hold these public URLs; the delivery worker
# authenticates with the internal token.
app.mount(f"/api/inboxes/runtime-a", RUNTIMES[0]["app"])
app.mount(f"/api/inboxes/runtime-b", RUNTIMES[1]["app"])
