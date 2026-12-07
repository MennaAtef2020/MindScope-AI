"""Flask Service 2: Preprocessing & Feature Engineering API (Port 5002)
Handles text normalization, bilingual symptom extraction, and TF-IDF/sequence tokenization.
"""
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from flask import Flask, jsonify, request
from flask_cors import CORS

from src.models.hybrid_clinical_models import _clean_text
from src.nlp_preprocessing.symptom_nlp_analyzer import analyze_symptoms_pipeline
from src.rag_llm.rag_llm_engine import detect_query_language
from src.rag_llm.tfidf_retriever import KnowledgeService

app = Flask(__name__)
CORS(app)


@app.get("/api/v1/preprocess/health")
def health():
    return jsonify({
        "service": "preprocessing_api",
        "port": 5002,
        "status": "ok",
    })


@app.post("/api/v1/preprocess/symptoms")
def preprocess_symptoms():
    payload = request.get_json(silent=True) or {}
    text = str(payload.get("text", "")).strip()
    age = payload.get("age")
    gender = payload.get("gender")
    duration = payload.get("duration")
    lang = detect_query_language(text, payload.get("language"))

    meta_parts = [text]
    if age is not None and str(age).strip() != "":
        meta_parts.append(f"age {age}")
    if gender:
        meta_parts.append(f"gender {gender}")

    normalized_text = _clean_text(" ".join(meta_parts))
    tokens = KnowledgeService._tokenize(text)
    nlp_out = analyze_symptoms_pipeline(text)

    crisis_words = ["suicide", "self-harm", "انتحار", "ايذاء النفس", "أذية النفس"]
    is_crisis = any(w in text.lower() for w in crisis_words)

    return jsonify({
        "language": lang,
        "raw_text": text,
        "normalized_text": normalized_text,
        "tokens": tokens,
        "token_count": len(tokens),
        "extracted_symptoms": nlp_out["extracted_symptoms"],
        "crisis_detected": is_crisis,
        "context_summary": {
            "age": age,
            "gender": gender,
            "duration": duration or ("Not specified" if lang == "en" else "غير محدد"),
        },
    })


if __name__ == "__main__":
    port = int(os.getenv("PREPROCESS_API_PORT", "5002"))
    app.run(host="127.0.0.1", port=port, debug=False)
