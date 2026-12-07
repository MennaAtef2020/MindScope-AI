# MindScope — Step-by-Step Run Guide

## Item 1: BioBERT Fine-Tuning & Flag Wiring

Follow these steps one by one in PowerShell (Windows) inside the `mindscope_ai_diploma` folder.

### 1. Open the project folder and activate the virtual environment
```powershell
cd D:\mindscope_ai_diploma_v11_flask_microservices\mindscope_ai_diploma
.\.venv\Scripts\Activate.ps1
```
Expected output: Your prompt now begins with `(.venv)`.

### 2. Install / verify dependencies
All required packages (`torch`, `transformers`, `scikit-learn`) are already listed in `requirements.txt`:
```powershell
pip install -r requirements.txt
```
Expected output: `Requirement already satisfied` (or installs any missing package).

### 3. Fine-tune BioBERT on your labelled ICD-11 dataset
*(First run downloads `dmis-lab/biobert-base-cased-v1.1`, ~430 MB.)*
```powershell
python scripts/train_biobert.py --epochs 3 --batch-size 16
```
Expected output:
```text
Dataset ready: classes=94, train=1222, val=282, device=cpu
Epoch 1/3 | train_loss=... | val_loss=... | top1=... | top3=... | f1_macro=...
Epoch 2/3 | train_loss=... | val_loss=... | top1=... | top3=... | f1_macro=...
Epoch 3/3 | train_loss=... | val_loss=... | top1=... | top3=... | f1_macro=...
[OK] Fine-tuned BioBERT saved to: ...\models\biobert_icd11
```

### 4. Start the app with BioBERT enabled (`USE_BIOBERT=1`)
```powershell
$env:USE_BIOBERT="1"
python start.py
```
Expected output:
```text
>>> Open http://127.0.0.1:8000/   (Ctrl+C to stop)
INFO:     Uvicorn running on http://127.0.0.1:8000
```

### 5. Verify in your browser
1. Open the main UI URL: **http://127.0.0.1:8000/**
2. Open the model status endpoint: **http://127.0.0.1:8000/api/v1/models**
3. Expected output in `/api/v1/models`:
   - `"transformer_mode": "biobert_finetuned:biobert_icd11"`
   - `"transformer_biobert_hybrid"` shows `"status": "trained"` with `top_1_accuracy`, `top_3_accuracy`, `top_5_accuracy`, and `f1_macro`.
4. To switch back to the fast offline fallback later, run:
```powershell
$env:USE_BIOBERT="0"
```
