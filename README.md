# MindScope — Clinical AI Diagnostic & RAG System (v11 — Flask Microservices + Gateway)

## Architecture (Compliant with Medical Diagnosis Project Guide)
1. **Flask Service 1 — Data Handling API (`flask_services/data_handling_app.py`, Port `5001`):**
   - Scrapes/ingests clinical condition records (`NHS Inform` + `ICD-11 A-Z`) and seeds MongoDB (`conditions`, `screening_tools`).
   - Endpoints: `GET /api/v1/data/health`, `POST /api/v1/data/scrape-nhs`, `POST /api/v1/data/seed`, `GET /api/v1/data/disorders`
2. **Flask Service 2 — Preprocessing API (`flask_services/preprocessing_app.py`, Port `5002`):**
   - Normalizes Arabic/English text, extracts symptom entities, tokenizes queries, and detects crisis keywords.
   - Endpoints: `GET /api/v1/preprocess/health`, `POST /api/v1/preprocess/symptoms`
3. **Flask Service 3 — Model & RAG API (`flask_services/model_app.py`, Port `5003`):**
   - Trains & saves ML (`TF-IDF + Logistic Regression`), DL (`PyTorch BiLSTM`), and Transformer (`BioBERT`) artifacts to MongoDB **GridFS**, ranks differential diagnoses, and runs Bilingual RAG Q&A.
   - Endpoints: `GET /api/v1/model/health`, `GET /api/v1/model/metrics`, `POST /api/v1/model/train-and-save`, `POST /api/v1/model/predict`, `POST /api/v1/model/rag/ask`
4. **Unified UI & API Gateway (`api_server.py`, Port `8000`):**
   - Serves the bilingual web interface (`demo_ui/`) and provides seamless fallback if standalone Flask ports are not started individually.

## How to Run
### Option A: Launch All 3 Flask Microservices + UI Together (Recommended)
```bash
python start_flask_microservices.py
```
Or on Windows double-click `start.bat`.

### Option B: Run Each Flask Service Independently
```bash
python flask_services/data_handling_app.py     # Port 5001
python flask_services/preprocessing_app.py     # Port 5002
python flask_services/model_app.py             # Port 5003
python start.py                                # Port 8000 (UI)
```

## MongoDB & GridFS Setup
```bash
python scripts/seed_mongo.py      # Seeds conditions + screening_tools + GridFS models
python scripts/inspect_mongo.py   # Inspects collections & GridFS files
```
