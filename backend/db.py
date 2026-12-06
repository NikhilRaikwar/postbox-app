import os
from datetime import datetime, timezone
from typing import Annotated, Any, Optional

from bson import ObjectId
from pydantic import BaseModel, BeforeValidator
from pymongo import ASCENDING, DESCENDING, MongoClient


def _coerce_object_id(v: Any) -> str:
    return str(v)


PyObjectId = Annotated[Optional[str], BeforeValidator(_coerce_object_id)]


class BaseDocument(BaseModel):
    """Base model that maps Mongo _id <-> id."""

    id: PyObjectId = None
    model_config = {"populate_by_name": True}

    def to_mongo(self) -> dict:
        data = self.model_dump(exclude_none=True)
        raw_id = data.pop("id", None)
        if raw_id:
            data["_id"] = ObjectId(raw_id)
        return data

    @classmethod
    def from_mongo(cls, doc: Optional[dict]):
        if not doc:
            return None
        doc = dict(doc)
        doc["id"] = str(doc.pop("_id", None))
        return cls(**doc)


_client = MongoClient(os.environ["MONGO_URL"], serverSelectionTimeoutMS=8000)
db = _client[os.environ["DB_NAME"]]

jobs_col = db["jobs"]
events_col = db["events"]
receipts_col = db["receipts"]
ens_lookups_col = db["ens_lookups"]
ens_updates_col = db["ens_updates"]
settings_col = db["settings"]
runtime_a_messages = db["runtime_a_messages"]
runtime_b_messages = db["runtime_b_messages"]


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def iso_now() -> str:
    return utcnow().isoformat()


def serialize(doc: Optional[dict]) -> Optional[dict]:
    """Make a raw Mongo document JSON-safe (ObjectId / datetime)."""
    if doc is None:
        return None
    out = {}
    for k, v in dict(doc).items():
        if k == "_id":
            out["id"] = str(v)
        elif isinstance(v, datetime):
            out[k] = v.isoformat()
        else:
            out[k] = v
    return out


def serialize_list(docs):
    return [serialize(d) for d in docs]


def ensure_indexes():
    jobs_col.create_index([("created_at", DESCENDING)])
    jobs_col.create_index("job_id", unique=True)
    events_col.create_index([("job_id", ASCENDING), ("timestamp", ASCENDING)])
    receipts_col.create_index("job_id", unique=True)
    receipts_col.create_index("receipt_id", unique=True)
    ens_lookups_col.create_index([("timestamp", DESCENDING)])
    runtime_a_messages.create_index("job_id", unique=True)
    runtime_a_messages.create_index([("received_at", DESCENDING)])
    runtime_b_messages.create_index("job_id", unique=True)
    runtime_b_messages.create_index([("received_at", DESCENDING)])
    receipts_col.create_index([("delivered_at", DESCENDING)])
    settings_col.create_index("key", unique=True)
