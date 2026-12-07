# MindScope

A bilingual (Arabic and English) reference tool for mental health conditions classified in the WHO ICD-11. You describe what you are experiencing in your own words, and it ranks the ICD-11 conditions whose records match, shows which model produced each score, and lets you open the full record behind it. From the same interface you can browse the catalog, take a PHQ-9 or GAD-7 screen, and ask a question that is answered from the ICD-11 records instead of from a model's memory.

I built it as the final project for my AI diploma. It is an educational reference. It does not diagnose anyone, and every screen says so.

## Demo

![MindScope demo](docs/demo.gif)

## The problem

Mental health triage starts with a description in ordinary language, and the words people use are not the words of a classification. In Arabic the gap is wider: most of the tooling is English-first, the clinical terms do not map one to one, and a search built for "generalised anxiety disorder" returns nothing for someone who typed قلق مستمر وأرق وتعب.

MindScope handles that in three places. Arabic and English text go through the same normalization before anything is scored, so one model serves both languages. Every prediction points at a specific ICD-11 record with a code, so the person can read the source instead of trusting a label. Each record also carries the screening tools that belong to it, and the screening page can run them, so a high score is followed by a structured questionnaire rather than a dead end.

## How it works

Four processes, one codebase:

| Process | File | Port | Job |
|---|---|---|---|
| Gateway and UI | `api_server.py` | 8000 | FastAPI app. Serves `demo_ui/` and the `/api/v1` endpoints the interface calls. |
| Data service | `flask_services/data_handling_app.py` | 5001 | Seeds conditions and screening tools into MongoDB, serves the catalog, runs the NHS Inform scraper. |
| Preprocessing service | `flask_services/preprocessing_app.py` | 5002 | Normalization, tokenization, symptom extraction, language detection, crisis keywords. |
| Model and RAG service | `flask_services/model_app.py` | 5003 | Trains and saves artifacts to GridFS, ranks conditions, answers knowledge-base questions. |

The gateway does not proxy to the three Flask services. It imports the same `src/` modules and answers the interface in-process, which is why the demo runs with one command. The Flask services are separate entry points to the same code, so each layer can be started alone and called directly while I am debugging; `/api/v1/microservices/status` reports which of them are up. The brief asked for a service split, and this keeps the split real without making the demo depend on four terminals.

### Data and storage

- `data/raw/icd11_disorders_az.json` holds the clinical records: ICD-11 code, Arabic and English names, category, definition, core symptoms, associated symptoms, differential notes, treatment overview, risk and warning signs, search keywords.
- `data/screening_tools.json` holds the screening scale definitions used when seeding.
- MongoDB keeps a `conditions` collection, a `screening_tools` collection, and a `models` collection whose documents point into GridFS. Trained artifacts are stored as GridFS blobs next to their metrics, so `/api/v1/models` reports what is actually stored rather than what the code hopes to find.
- Without MongoDB nothing breaks. `src/db/mongo_store.py` sets `connected` to false, the knowledge service falls back to the JSON files, and the app runs without model persistence. `/api/v1/health` shows the reason.

### Models

Three scorers run over the same 94 records, each returning a score per condition:

1. **TF-IDF plus logistic regression.** Word and bigram features, 5,000 max, sublinear term frequency, `C=20`. This is the baseline and the one I trust most on short keyword-heavy queries.
2. **A bidirectional LSTM in PyTorch.** 64-dimensional embeddings, 64 hidden units, 32 tokens per sequence, trained from scratch at startup for 60 epochs (`LSTM_EPOCHS` to change). Small, and it sees word order, which the TF-IDF model cannot.
3. **A transformer slot.** With `USE_BIOBERT=1` and a fine-tuned model in `models/biobert_icd11`, it loads that classifier. Without the fine-tuned model it uses base BioBERT embeddings and cosine similarity. With the flag off it uses TF-IDF cosine similarity. Whichever one is live is reported as `transformer_mode`, so a run cannot quietly claim BioBERT.

The hybrid score is `0.25 * ML + 0.35 * BiLSTM + 0.40 * transformer`, after each channel is divided by its own maximum. The interface lets you pick one model alone to compare them.

I did not have a labelled corpus of patient text, so the models are trained on symptom queries sampled from the ICD-11 records themselves, deterministically by seed. Training rows come from core symptoms and search keywords; test rows come from core plus associated symptoms, sampled with a different seed. Everything is re-trained and re-evaluated on every start-up, and the numbers land in `/api/v1/models` with a note that this is not clinical validation. The protocol and the numbers are in `experiments/reports/experimentation_report.md`.

### Retrieval and answers

Retrieval is lexical. TF-IDF scoring over the same records, with Arabic normalization (alef, ya and ta-marbuta folding, diacritics stripped), light prefix stripping for the definite article and common conjunctions, stopword lists in both languages, and a boost when a query token appears in a condition's name or keywords. The top-k records become the context.

If `GROQ_API_KEY` or `OPENAI_API_KEY` is set, the answer is written by that model from the retrieved context only, and the response returns the retrieved records as citations. With no key the answer is assembled locally from the same fields and labelled `extractive_rag_local`. The `mode` field always says which path produced the answer.

## Features

**ICD-11 catalog.** Search by Arabic name, English name or code; filter by first letter and by category; open a record for its definition, core symptoms, differential notes, treatment overview and risk signs. The detail endpoint takes a `lang` parameter and picks the Arabic or English side of each field, so one record serves both interfaces.

**Symptom analysis.** Text plus optional age, gender, duration, severity and model choice. Preprocessing pulls recognised symptoms out of an eight-group bilingual lexicon (sleep, low mood, worry, fatigue, panic, concentration, trauma, obsessive-compulsive) and marks each as present. The ranked list shows the score, the per-model breakdown, the symptoms that record lists, and the screening tools attached to it.

**Screening.** PHQ-9 (9 items, max 27) and GAD-7 (7 items, max 21) with the standard severity bands, a progress bar, and scoring that waits until every item is answered. PHQ-9 item 9 sets `crisis_flag` on any non-zero answer and replaces the usual guidance with a safety message.

**Crisis detection.** The analyzer checks the submitted text against a short keyword list in both languages. On a hit the page shows a crisis banner in place of the educational notice. It is a keyword check, not a classifier, and the limitations below say what that costs.

**Bilingual interface.** Arabic is the default, `dir="rtl"` on the html element. The switch flips the document to English and LTR, re-renders the current view, and remembers the choice in `localStorage`. The stylesheet keys off the direction: Arabic uses IBM Plex Sans Arabic and Cairo, English uses Inter, and spacing uses logical properties so the layout mirrors. Light and dark themes, also remembered.

## How to run

Prerequisites: Python 3 with pip. MongoDB is optional.

```powershell
python start.py
```

Then open http://127.0.0.1:8000/. `start.py` installs its core packages if they are missing, checks MongoDB, seeds it when the collections are empty, frees port 8000 if an old server is holding it, and opens the browser for you.

To run the service split instead:

```powershell
python start_flask_microservices.py
```

That starts the three Flask services on 5001, 5002 and 5003, then the gateway on 8000. On Windows, `start.bat` does the same thing.

`RUN.md` has the full setup: virtual environment, `.env`, seeding, the MongoDB checks, and the optional BioBERT fine-tune.

## API

The interface uses these; they are all under `/api/v1` on port 8000.

| Method | Path | Returns |
|---|---|---|
| GET | `/health` | Version, data source, record count, MongoDB status |
| GET | `/microservices/status` | Whether each Flask service answers on its port |
| GET | `/db/status` | Collections, document counts, GridFS file count, stored models |
| GET | `/models` | Comparison table computed at startup, transformer mode |
| GET | `/disorders?letter=&q=&lang=` | Catalog rows |
| GET | `/disorders/{code}?lang=` | One record, localized |
| POST | `/analyze-symptoms` | Ranked conditions, extracted symptoms, safety block |
| POST | `/rag/ask` | Answer, mode, citations, disclaimer |
| GET | `/screening/tools` | PHQ-9 and GAD-7 items and scales |
| POST | `/screening/evaluate` | Total, band, crisis flag, guidance |
| GET | `/knowledge-graph` | Nodes and edges from codes to core symptoms (not used by the interface yet) |

The Flask services keep the same shape on their own ports: `/api/v1/data/*`, `/api/v1/preprocess/*`, `/api/v1/model/*`.

## Project layout

```
mindscope/
  api_server.py                FastAPI gateway and UI host
  start.py                     one-command launcher
  start_flask_microservices.py three Flask services plus the gateway
  flask_services/              the three services
  src/
    db/mongo_store.py          MongoDB and GridFS access, JSON fallback
    ingestion/                 NHS Inform scraper
    nlp_preprocessing/         symptom lexicon and extraction
    models/                    TF-IDF, BiLSTM, BioBERT slot, ensemble
    rag_llm/                   TF-IDF retriever, answer synthesis
  demo_ui/                     interface, plain JS, no build step
  scripts/                     seed_mongo, inspect_mongo, train_biobert
  experiments/                 notebook and report
  data/raw/                    ICD-11 records the app loads
```

## Limitations

- **The evaluation is not clinical.** Test queries are sampled from the same records the models learn from, and each record's full text is one of the training rows. The scores show that the pipeline runs end to end; they say nothing about real patient language, which I have not measured.
- **The scores are relative, not probabilities.** Each channel is divided by its own maximum before the ensemble, so the top condition always shows 1.0 and the rest are shares of it. They rank candidates.
- **Age and gender are appended to the query text** as tokens (`age 24 gender female`) rather than encoded as features, so their effect is indirect. Duration and severity are collected and echoed back but the models do not use them yet.
- **Crisis detection is a substring match on five phrases.** It misses paraphrases and fires on quoted text.
- **The symptom lexicon has eight groups.** Anything outside them is invisible to extraction, though the ranking models still see the raw text.
- **Retrieval matches words, not meaning.** A question phrased differently from the records can miss. One hand-written alias rule exists for borderline personality disorder; the rest is lexical scoring.
- **Arabic is localized, not translated.** A phrase dictionary covers the common clinical terms; anything outside it stays in English inside the Arabic layout.
- **One user, no accounts, no stored patient records.** This is a demo, not something to put in front of patients.
- **The NHS scraper writes into the same `conditions` collection** as the ICD-11 seed, so running it after seeding mixes rows without ICD-11 codes into the catalog. I left it in as a working example of the ingestion layer.

## Data and disclaimer

The condition records carry a `source_ref` field, WHO ICD-11 by default. The ICD-11 classification and its descriptions belong to the WHO; this project uses them for study. NHS Inform is used only by the scraper, to show that the ingestion layer can pull live condition pages.

MindScope is an educational reference. It is not a medical device, it does not diagnose, and it does not replace a clinician. If you are in crisis, contact emergency services or a local crisis line.
