import json
from pathlib import Path
from src.models.hybrid_clinical_models import HybridClinicalModelService
from src.rag_llm.tfidf_retriever import KnowledgeService
from src.rag_llm.rag_llm_engine import llm_rag_service

def main():
    data_path = Path(__file__).resolve().parent / "data" / "raw" / "icd11_disorders_az.json"
    disorders = json.loads(data_path.read_text(encoding="utf-8"))

    model_svc = HybridClinicalModelService(disorders)
    sample_symptoms = "persistent low mood, insomnia, fatigue, anxiety"
    result = model_svc.predict_and_rank(sample_symptoms, age=24, gender="female", model_choice="hybrid", top_k=3)

    print("=== AI Model Prediction ===")
    print(json.dumps(result["predictions"], ensure_ascii=False, indent=2))
    print("=== Model Comparison ===")
    print(json.dumps(result["model_comparison"], ensure_ascii=False, indent=2))

    ks = KnowledgeService()
    ctxs = ks.retrieve_rag_context("ما هي أعراض القلق واضطراب النوم؟", top_k=2)
    rag_out = llm_rag_service.generate_rag_answer("ما هي أعراض القلق واضطراب النوم؟", ctxs)
    print("=== RAG Output ===")
    print(rag_out["answer"])

if __name__ == "__main__":
    main()
