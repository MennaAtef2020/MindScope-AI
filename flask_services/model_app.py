"""Flask Service 3: Model Training, GridFS Persistence, Prediction & RAG API (Port 5003)
Handles ML/DL/Transformer model inference, GridFS artifact saving, RAG Q&A, and screening evaluation.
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
from src.models.hybrid_clinical_models import HybridClinicalModelService
from src.rag_llm.rag_llm_engine import detect_query_language, llm_rag_service
from src.rag_llm.tfidf_retriever import knowledge_service

app = Flask(__name__)
CORS(app)

model_service = HybridClinicalModelService(knowledge_service.disorders)


@app.get("/api/v1/model/health")
def health():
    return jsonify({
        "service": "model_api",
        "port": 5003,
        "status": "ok",
        "disorders_loaded": len(knowledge_service.disorders),
        "mongo": store.status(),
    })


@app.get("/api/v1/model/metrics")
def model_metrics():
    st = store.status()
    return jsonify({
        "mongo_connected": st["connected"],
        "stored_models": st.get("models", []),
        "comparison": model_service.metrics_summary,
    })


@app.post("/api/v1/model/train-and-save")
def train_and_save():
    global model_service
    model_service = HybridClinicalModelService(knowledge_service.disorders)
    saved = []
    if store.connected:
        for name, (mtype, payload, metrics) in model_service.export_artifacts().items():
            info = store.save_model(name, mtype, payload, model_service.labels, metrics)
            saved.append(info)
    return jsonify({
        "status": "trained",
        "mongo_connected": store.connected,
        "gridfs_saved": saved,
        "comparison": model_service.metrics_summary,
    })


@app.post("/api/v1/model/predict")
def predict():
    payload = request.get_json(silent=True) or {}
    text = str(payload.get("text", "")).strip()
    age = payload.get("age")
    gender = payload.get("gender")
    model_choice = payload.get("model_choice", "hybrid")
    top_k = int(payload.get("top_k", 5))

    pred_out = model_service.predict_and_rank(
        text, age=age, gender=gender, model_choice=model_choice, top_k=top_k
    )
    return jsonify(pred_out)


@app.post("/api/v1/model/rag/ask")
def rag_ask():
    payload = request.get_json(silent=True) or {}
    question = str(payload.get("question", "")).strip()
    top_k = int(payload.get("top_k", 3))
    lang_req = payload.get("language")

    ctxs = knowledge_service.retrieve_rag_context(question, top_k=top_k)
    lang = detect_query_language(question, lang_req)
    res = llm_rag_service.generate_rag_answer(question, ctxs, language=lang)
    disclaimer = (
        "Reference information from the ICD-11 knowledge base; not a medical diagnosis."
        if lang == "en"
        else "معلومات مرجعية من قاعدة معرفة ICD-11 وليست تشخيصاً طبياً."
    )
    return jsonify({
        "answer_summary": res["answer"],
        "language": lang,
        "mode": res["mode"],
        "citations": res["citations"],
        "disclaimer": disclaimer,
    })


if __name__ == "__main__":
    port = int(os.getenv("MODEL_API_PORT", "5003"))
    app.run(host="127.0.0.1", port=port, debug=False)
