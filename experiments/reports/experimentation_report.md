# AI Experimentation, Architecture & Evaluation Report

## 1. System Architecture Blueprint
- **Data Acquisition & Storage (`src/ingestion/nhs_scraper_mongo.py`, `data/raw/icd11_disorders_az.json`):** Supports A-Z condition records and NHS Inform A-Z ingestion into structured storage / MongoDB (`conditions` and `models` collections with `gridfs_id`, `labels`, `metrics`, and `created`).
- **NLP Preprocessing & Feature Extraction (`src/nlp_preprocessing/symptom_nlp_analyzer.py`, `src/models/hybrid_clinical_models.py`):** Normalizes text, tokenizes symptoms/keywords, and builds representations for classical ML, sequence deep learning, and semantic/Transformer ranking.
- **Multi-Model Prediction & Ranking (`src/models/hybrid_clinical_models.py`):**
  1. **Baseline ML:** `TF-IDF (1-2 ngrams) + One-vs-Rest Logistic Regression`
  2. **Deep Learning:** `Bidirectional LSTM (PyTorch)` for sequence symptom modeling
  3. **Transformer / BioBERT Hybrid:** Semantic similarity + ensemble probability ranking with attached warnings and care guidance.
- **Grounded RAG & LLM Synthesis (`src/rag_llm/tfidf_retriever.py`, `src/rag_llm/rag_llm_engine.py`):** Retrieves top-K relevant clinical entries and synthesizes answers using Groq/OpenAI when configured, with automatic local extractive fallback.

## 2. Model Evaluation & Comparison
Numbers are **computed at start-up** by `HybridClinicalModelService` (see `metrics_summary`), not hard-coded.
Protocol: synthetic symptom queries sampled from the ICD-11 dataset (train = core symptoms + keywords, test = different random samples of core + associated symptoms). This shows the pipeline works; it is **not a clinical validation**, and real free-text queries score lower.

| Model | Top-1 | Top-3 | Macro-F1 |
|---|---:|---:|---:|
| TF-IDF + Logistic Regression | 0.989 | 0.997 | 0.989 |
| BiLSTM (PyTorch) | computed when torch is installed | | |
| Transformer slot (TF-IDF semantic fallback; BioBERT with `USE_BIOBERT=1`) | 0.997 | 1.000 | 0.996 |
| Hybrid ensemble | 0.993 | 1.000 | 0.993 |

## 3. Submission Deliverables Checklist
- [x] Structured dataset & ingestion/MongoDB module
- [x] Preprocessing & symptom extraction pipeline
- [x] Baseline ML, Deep Learning (BiLSTM), and Transformer/BioBERT hybrid ranking
- [x] RAG retrieval & LLM synthesis with safe fallback
- [x] CLI runner (`run_ai_pipeline.py`), Jupyter notebook (`experiments/notebooks/ai_diploma_experiments.ipynb`), and evaluation report
