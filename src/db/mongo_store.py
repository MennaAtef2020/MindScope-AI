"""MongoDB access layer: conditions, screening tools, trained models (GridFS).

Everything degrades gracefully: if MongoDB is not running, callers get
`connected == False` and the app falls back to the JSON files in data/raw.
"""
import json
import os
import pickle
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

try:
    from pymongo import MongoClient
    import gridfs
    PYMONGO_AVAILABLE = True
except Exception:  # pymongo not installed
    PYMONGO_AVAILABLE = False

BASE_DIR = Path(__file__).resolve().parent.parent.parent
RAW_DIR = BASE_DIR / "data" / "raw"


def load_dotenv_if_present() -> None:
    env = BASE_DIR / ".env"
    if not env.exists():
        return
    for line in env.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


load_dotenv_if_present()


class MongoStore:
    def __init__(self) -> None:
        self.uri = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
        self.db_name = os.getenv("MONGODB_DB", "mindscope_medical_ai")
        self.client = None
        self.db = None
        self.fs = None
        self.error: Optional[str] = None
        self._connect()

    def _connect(self) -> None:
        if not PYMONGO_AVAILABLE:
            self.error = "pymongo not installed (pip install pymongo)"
            return
        try:
            self.client = MongoClient(self.uri, serverSelectionTimeoutMS=2000)
            self.client.admin.command("ping")
            self.db = self.client[self.db_name]
            self.fs = gridfs.GridFS(self.db)
        except Exception as e:
            self.client = self.db = self.fs = None
            self.error = f"{type(e).__name__}: {e}"

    @property
    def connected(self) -> bool:
        return self.db is not None

    # ---------- conditions ----------
    def seed_conditions(self, disorders: List[Dict[str, Any]]) -> int:
        col = self.db["conditions"]
        col.create_index("icd11_code", unique=True)
        for d in disorders:
            col.replace_one({"icd11_code": d["icd11_code"]}, d, upsert=True)
        return col.count_documents({})

    def load_conditions(self) -> List[Dict[str, Any]]:
        if not self.connected:
            return []
        items = list(self.db["conditions"].find({}, {"_id": 0}).sort("icd11_code", 1))
        return items

    # ---------- screening tools ----------
    def seed_screening_tools(self, tools: Dict[str, Any]) -> int:
        col = self.db["screening_tools"]
        for name, body in tools.items():
            col.replace_one({"tool_id": name}, {"tool_id": name, **body}, upsert=True)
        return col.count_documents({})

    # ---------- models in GridFS ----------
    def save_model(self, name: str, model_type: str, payload: bytes,
                   labels: List[str], metrics: Dict[str, Any]) -> Dict[str, Any]:
        # replace older versions of the same model so GridFS does not pile up
        for old in self.db["models"].find({"name": name}):
            try:
                self.fs.delete(old["gridfs_id"])
            except Exception:
                pass
        self.db["models"].delete_many({"name": name})
        gid = self.fs.put(payload, filename=f"{name}.bin", model=name, type=model_type)
        doc = {
            "name": name,
            "type": model_type,
            "gridfs_id": gid,
            "size_bytes": len(payload),
            "labels": labels,
            "metrics": metrics,
            "created": datetime.now(timezone.utc).isoformat(),
        }
        self.db["models"].insert_one(doc)
        return {k: (str(v) if k == "gridfs_id" else v) for k, v in doc.items() if k != "_id" and k != "labels"}

    def load_model_bytes(self, name: str) -> Optional[bytes]:
        if not self.connected:
            return None
        doc = self.db["models"].find_one({"name": name})
        return self.fs.get(doc["gridfs_id"]).read() if doc else None

    # ---------- status (used by /health and scripts/inspect_mongo.py) ----------
    def status(self) -> Dict[str, Any]:
        out: Dict[str, Any] = {"connected": self.connected, "uri": self._safe_uri(),
                               "db": self.db_name, "error": self.error}
        if not self.connected:
            return out
        cols = {}
        for c in sorted(self.db.list_collection_names()):
            cols[c] = self.db[c].count_documents({})
        out["collections"] = cols
        out["gridfs_files"] = self.db["fs.files"].count_documents({})
        out["models"] = [
            {"name": m["name"], "type": m["type"], "size_bytes": m.get("size_bytes"),
             "metrics": m.get("metrics"), "created": m.get("created")}
            for m in self.db["models"].find({}, {"labels": 0})
        ]
        return out

    def _safe_uri(self) -> str:
        if "@" in self.uri:  # hide credentials
            return self.uri.split("://")[0] + "://***@" + self.uri.split("@", 1)[1]
        return self.uri


store = MongoStore()
