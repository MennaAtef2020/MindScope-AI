# Running MindScope

Everything below is PowerShell on Windows, run from the folder that holds `start.py`. Steps 1 to 8 get the app running. Steps 9 to 12 are optional.

## 1. Open the project folder

```powershell
cd D:\mindscope_ai_diploma_v11_flask_microservices\mindscope_ai_diploma
```

The prompt should be in the folder that contains `start.py`, `api_server.py` and `requirements.txt`.

## 2. Create the virtual environment

```powershell
python -m venv .venv
```

You only do this once. If you already have `.venv` in the folder, skip to step 3.

## 3. Activate it

```powershell
.\.venv\Scripts\Activate.ps1
```

The prompt now starts with `(.venv)`. If PowerShell refuses to run the script because of the execution policy, allow it for this window only:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

## 4. Install the dependencies

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

`torch` is the slow one, several hundred MB on a fresh machine. Everything else is small.

## 5. Create the environment file

```powershell
Copy-Item .env.example .env
```

`.env` is read when `src/db/mongo_store.py` is imported, so it has to exist before you start anything. The defaults work as they are:

```text
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB=mindscope_medical_ai
PORT=8000
USE_BIOBERT=0
```

Add `GROQ_API_KEY` or `OPENAI_API_KEY` only if you want the knowledge-base answers written by an LLM. Without a key the app answers from the retrieved records itself.

One quirk: `start.py` reads `PORT` before it loads `.env`, so a `PORT` line in that file has no effect. Set it in the shell if you need another port:

```powershell
$env:PORT="8001"
```

## 6. Start MongoDB

Either start the Windows service (Win+R, `services.msc`, MongoDB Server, Start) or run:

```powershell
mongod
```

This step is optional. Without MongoDB the app still runs: it reads `data/raw/icd11_disorders_az.json` directly and simply cannot store trained models. `/api/v1/health` will show `"connected": false` and the reason.

## 7. Seed the database

Only needed once, and only with MongoDB running:

```powershell
python scripts/seed_mongo.py
```

It fills the `conditions` and `screening_tools` collections and saves the three trained artifacts into GridFS. Expected output:

```text
[OK] connected -> mongodb://localhost:27017  db=mindscope_medical_ai
[OK] conditions in collection: <n>
[OK] screening_tools in collection: <n>
... training models (a few seconds)
[OK] model saved to GridFS: tfidf_logreg             <bytes> bytes  id=<id>
[OK] model saved to GridFS: bilstm                   <bytes> bytes  id=<id>
[OK] model saved to GridFS: transformer_embeddings   <bytes> bytes  id=<id>

Done. Verify with:  python scripts/inspect_mongo.py
```

If it prints `[X] MongoDB is not reachable`, go back to step 6 or point `MONGODB_URI` at another server.

## 8. Start the app

```powershell
python start.py
```

`start.py` does the rest of the checking for you: it installs its core packages if they are missing, confirms MongoDB, seeds it when the collections are empty, kills whatever is holding port 8000, and opens the browser. Expected output:

```text
Project folder: D:\...\mindscope_ai_diploma
[OK] MongoDB connected (mindscope_medical_ai)

>>> Open http://127.0.0.1:8000/   (Ctrl+C to stop)

INFO:     Uvicorn running on http://127.0.0.1:8000
```

Three things to check in the browser:

1. http://127.0.0.1:8000/ shows the catalog, and the letter filter returns records.
2. http://127.0.0.1:8000/api/v1/health returns `"status": "ok"`, the record count, and the MongoDB block.
3. The System and Models page shows the comparison table. If `transformer_mode` says `tfidf_semantic_fallback`, that is correct for a run without BioBERT.

Stop it with Ctrl+C.

## 9. Optional: run the three Flask services

This starts the data service on 5001, preprocessing on 5002, the model and RAG service on 5003, then the same gateway on 8000:

```powershell
python start_flask_microservices.py
```

Check them one by one if you want to see the split working:

- http://127.0.0.1:5001/api/v1/data/health
- http://127.0.0.1:5002/api/v1/preprocess/health
- http://127.0.0.1:5003/api/v1/model/health
- http://127.0.0.1:8000/api/v1/microservices/status

Ctrl+C stops the gateway and terminates the three child processes with it.

## 10. Optional: fine-tune BioBERT

The first run downloads `dmis-lab/biobert-base-cased-v1.1`, about 430 MB.

```powershell
python scripts/train_biobert.py --epochs 3 --batch-size 16
```

Expected output:

```text
Dataset ready: classes=<n>, train=<n>, val=<n>, device=cpu
Epoch 1/3 | train_loss=... | val_loss=... | top1=... | top3=... | f1_macro=...
Epoch 2/3 | train_loss=... | val_loss=... | top1=... | top3=... | f1_macro=...
Epoch 3/3 | train_loss=... | val_loss=... | top1=... | top3=... | f1_macro=...
[OK] Fine-tuned BioBERT saved to: ...\models\biobert_icd11
```

On CPU it takes a few minutes per epoch, longer on an older laptop. The script writes `training_metrics.json` next to the model, which is where the numbers for the report come from.

## 11. Optional: turn BioBERT on

```powershell
$env:USE_BIOBERT="1"
python start.py
```

Then open http://127.0.0.1:8000/api/v1/models and check:

- `"transformer_mode": "biobert_finetuned:biobert_icd11"`
- `"transformer_biobert_hybrid"` has `"status": "trained"` with `top_1_accuracy`, `top_3_accuracy`, `top_5_accuracy` and `f1_macro`

The variable lasts for that PowerShell window. A new window needs it again. To go back to the fast local path:

```powershell
$env:USE_BIOBERT="0"
```

## 12. Optional: run the pipeline without the server

```powershell
python run_ai_pipeline.py
```

It loads `data/raw/icd11_disorders_az.json`, runs one hybrid prediction on a fixed symptom sentence, prints the model comparison, then asks the knowledge base one Arabic question and prints the answer. Useful when something looks wrong in the interface and you want to know whether the models or the page are at fault.

## If something fails

**Port 8000 is busy.** `start.py` and `start_flask_microservices.py` both detect it, print a `Port ... is busy` line, and kill the process holding it. If they cannot, close the other terminal and run again.

**`[!] MongoDB OFF -> using JSON fallback`.** MongoDB is not running. The app still works, but nothing is saved. Start the service from step 6.

**`[X] MongoDB is not reachable`** in the seed script. Same cause. The script also prints the URI it tried.

**`python` opens the Microsoft Store.** The launcher on PATH is the stub. Use `py -3` in place of `python`, or install Python from python.org and reopen the terminal.

**The catalog is empty.** `data/raw/icd11_disorders_az.json` is missing or not valid JSON. The knowledge service falls back to that file when MongoDB is off, and both paths need it.

**The interface shows an old version.** The server sends `Cache-Control: no-store` on every response, so a hard refresh is not normally needed. If a page still looks stale, check the address: only port 8000 serves the interface, and the Flask services on 5001 to 5003 answer API calls only.
