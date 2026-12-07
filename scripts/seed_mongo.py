"""Fill MongoDB: conditions + screening_tools + trained models (GridFS).
Run:  python scripts/seed_mongo.py
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from src.db.mongo_store import store, RAW_DIR  # noqa: E402


def main() -> int:
    if not store.connected:
        print("[X] MongoDB is not reachable:", store.error)
        print("    1) Start MongoDB (Windows: services.msc -> MongoDB Server -> Start, or run `mongod`)")
        print("    2) Or set MONGODB_URI in .env (e.g. a MongoDB Atlas string)")
        return 1
    print(f"[OK] connected -> {store.uri}  db={store.db_name}")

    disorders = json.loads((RAW_DIR / "icd11_disorders_az.json").read_text(encoding="utf-8"))
    print(f"[OK] conditions in collection: {store.seed_conditions(disorders)}")

    tools_file = RAW_DIR.parent / "screening_tools.json"
    if tools_file.exists():
        tools = json.loads(tools_file.read_text(encoding="utf-8"))
        print(f"[OK] screening_tools in collection: {store.seed_screening_tools(tools)}")

    from src.models.hybrid_clinical_models import HybridClinicalModelService
    print("... training models (a few seconds)")
    svc = HybridClinicalModelService(disorders)
    for name, (mtype, payload, metrics) in svc.export_artifacts().items():
        info = store.save_model(name, mtype, payload, svc.labels, metrics)
        print(f"[OK] model saved to GridFS: {name:24s} {info['size_bytes']:>9,d} bytes  id={info['gridfs_id']}")
    print("\nDone. Verify with:  python scripts/inspect_mongo.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
