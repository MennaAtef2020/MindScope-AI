"""Shows EXACTLY what is inside your MongoDB: every database, collection, count,
sample document and GridFS file. Use it to find your old data and to prepare the defense.
Run:  python scripts/inspect_mongo.py
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from src.db.mongo_store import store  # noqa: E402


def main() -> int:
    if not store.connected:
        print("[X] Cannot connect:", store.error)
        print("   URI tried:", store._safe_uri())
        return 1
    print("Connected to:", store._safe_uri())
    print("Project DB name (MONGODB_DB):", store.db_name)
    print("\n=== ALL databases on this server ===")
    for name in store.client.list_database_names():
        if name in ("admin", "config", "local"):
            continue
        db = store.client[name]
        mark = "  <-- this project" if name == store.db_name else ""
        print(f"* {name}{mark}")
        for c in sorted(db.list_collection_names()):
            print(f"    - {c:20s} {db[c].count_documents({}):>6,d} docs")
    if store.db_name not in store.client.list_database_names():
        print(f"\n[!] Database '{store.db_name}' does not exist yet -> run: python scripts/seed_mongo.py")
        print("    If your old data is in another database above, set MONGODB_DB=<that name> in .env")
        return 0

    db = store.db
    print(f"\n=== Sample from '{store.db_name}.conditions' ===")
    doc = db["conditions"].find_one({}, {"_id": 0})
    if doc:
        keep = {k: doc[k] for k in ("icd11_code", "name_en", "name_ar", "category", "source_ref") if k in doc}
        print(json.dumps(keep, ensure_ascii=False, indent=2))
    else:
        print("(empty)")
    print("\n=== Models in GridFS (collection 'models' + 'fs.files') ===")
    for m in db["models"].find({}, {"labels": 0}):
        print(f"- {m['name']:24s} type={m['type']:8s} size={m.get('size_bytes', 0):,d}B gridfs_id={m['gridfs_id']}")
        print(f"    metrics: {m.get('metrics')}")
    print("fs.files:", db["fs.files"].count_documents({}), "| fs.chunks:", db["fs.chunks"].count_documents({}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
