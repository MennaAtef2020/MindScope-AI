"""Flask Service 1: Data Handling API (Port 5001)
Handles scraping/ingesting conditions, querying ICD-11 disorders, and MongoDB CRUD.
"""
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from flask import Flask, jsonify, request
from flask_cors import CORS

from src.db.mongo_store import store
from src.ingestion.nhs_scraper_mongo import mongo_scraper_service
from src.rag_llm.tfidf_retriever import knowledge_service

app = Flask(__name__)
CORS(app)


@app.get("/api/v1/data/health")
def health():
    return jsonify({
        "service": "data_handling_api",
        "port": 5001,
        "status": "ok",
        "data_source": knowledge_service.data_source,
        "disorders_count": len(knowledge_service.disorders),
        "mongo": store.status(),
    })


@app.post("/api/v1/data/scrape-nhs")
def scrape_nhs():
    payload = request.get_json(silent=True) or {}
    limit = int(payload.get("limit", 10))
    res = mongo_scraper_service.scrape_nhs_conditions(limit=limit)
    return jsonify(res)


@app.post("/api/v1/data/seed")
def seed_db():
    if not store.connected:
        return jsonify({
            "seeded": False,
            "mongo_connected": False,
            "message": "MongoDB not running; using local ICD-11 JSON knowledge base.",
            "disorders_available": len(knowledge_service.disorders),
        }), 200
    c_count = store.seed_conditions(knowledge_service.disorders)
    t_count = store.seed_screening_tools(knowledge_service.screening_tools)
    return jsonify({
        "seeded": True,
        "mongo_connected": True,
        "conditions_count": c_count,
        "screening_tools_count": t_count,
    })


@app.get("/api/v1/data/disorders")
def get_disorders():
    letter = request.args.get("letter")
    q = request.args.get("q")
    items = knowledge_service.disorders
    if letter and letter.upper() != "ALL":
        items = [d for d in items if d.get("alphabet_group", "").upper() == letter.upper()]
    if q:
        ql = q.lower()
        items = [
            d for d in items
            if ql in d.get("name_en", "").lower()
            or ql in d.get("name_ar", "").lower()
            or ql in d.get("icd11_code", "").lower()
            or ql in d.get("definition", "").lower()
        ]
    return jsonify({"count": len(items), "disorders": items})


@app.get("/api/v1/data/disorders/<code>")
def get_disorder_by_code(code: str):
    d = knowledge_service.get_by_code(code)
    if not d:
        return jsonify({"error": "Disorder not found"}), 404
    return jsonify(d)


if __name__ == "__main__":
    port = int(os.getenv("DATA_API_PORT", "5001"))
    app.run(host="127.0.0.1", port=port, debug=False)
