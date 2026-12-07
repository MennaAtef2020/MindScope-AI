# Experimentation report

This is the experiment part of MindScope: how the three models were built, what they were scored on, and what those scores do and do not mean. The numbers come from the evaluation that runs inside `HybridClinicalModelService` at start-up, not from a separate notebook. Cells marked `__` are things I have not measured yet; they are listed again at the end.

## 1. What I wanted to find out

1. Given a short symptom description, does a model over the ICD-11 records put the right condition first, and at least in the top three?
2. Does a sequence model (BiLSTM) do anything the TF-IDF baseline does not?
3. Does the transformer slot change the ranking, and how much does a fine-tuned BioBERT add over the fallback?
4. Does retrieval return the right record for a question asked in Arabic and in English?

## 2. Data

The knowledge base is `data/raw/icd11_disorders_az.json`: 94 conditions, each with an ICD-11 code, an Arabic name, an English name, a category, a definition, core symptoms, associated symptoms, differential notes, a treatment overview, risk and warning signs, and search keywords. Bilingual fields are stored as `"عربي | English"` strings, and both halves are used as separate phrases.

I had no labelled corpus of patient text, so the train and test rows are sampled from the records themselves, in `_build_dataset`. Per condition:

- **Training:** one row is the full cleaned record document. Then 12 rows, each a random sample of 2 to 4 phrases drawn from `core_symptoms` and `search_keywords`, with seed `1000 + index`.
- **Test:** 3 rows, each a random sample of 2 to 4 phrases drawn from `core_symptoms` and `associated_symptoms`, with seed `99000 + index`.

That gives 94 × 13 = 1,222 training rows and 94 × 3 = 282 test rows, and the split is identical on every run because the seeds are fixed.

I want to be direct about what this is. The test queries are near paraphrases of the training rows, and each record's own text is one of the training rows. The task is close to retrieval of a document the model has already seen. The scores below measure whether the pipeline runs and whether it ranks the right code above the other 93, not whether it would understand a patient.

## 3. Setup

| Model | What it is | Settings |
|---|---|---|
| Baseline ML | TF-IDF into logistic regression | 1-2 grams, 5,000 features, sublinear tf, `max_iter=2000`, `C=20` |
| BiLSTM | PyTorch, trained from scratch at start-up | embedding 64, hidden 64, bidirectional, 32 tokens, Adam lr 0.01, 60 epochs (`LSTM_EPOCHS`), seed 42 |
| Transformer slot | Fine-tuned BioBERT if `USE_BIOBERT=1` and `models/biobert_icd11` exists, otherwise base BioBERT embeddings, otherwise TF-IDF cosine similarity | reported as `transformer_mode` |
| Hybrid | Weighted sum of the three | `0.25 * ML + 0.35 * BiLSTM + 0.40 * transformer`, each channel divided by its own maximum first |

Text goes through one normalization step before any model sees it: lowercase, alef/ya/ta-marbuta folding, non-alphanumeric characters removed, whitespace collapsed. Arabic and English therefore share the same feature space.

The BiLSTM is trained full-batch: every training row in one step per epoch, not in minibatches. That was a deliberate trade for start-up speed on CPU, and it is the first thing I would change.

Metrics are top-1, top-3 and top-5 accuracy, plus macro-F1 on the top-1 prediction. The reported model is the one with the highest top-3 accuracy, with macro-F1 as the tie-break.

Everything is computed on import, so `/api/v1/models` and the System page always show the current numbers for the current dataset. Nothing is hard-coded.

Environment: Windows, PowerShell, CPU only. `requirements.txt` asks for at least scikit-learn 1.4, torch 2.1 and transformers 4.38; exact installed versions `__`.

## 4. Results

Recorded from a start-up evaluation on the current dataset. The transformer row is the TF-IDF semantic fallback, which is what that slot does with `USE_BIOBERT=0`. Blank cells are unmeasured.

| Model | Top-1 | Top-3 | Top-5 | Macro-F1 |
|---|---:|---:|---:|---:|
| TF-IDF + logistic regression | 0.989 | 0.997 | `__` | 0.989 |
| BiLSTM (PyTorch) | `__` | `__` | `__` | `__` |
| Transformer slot, TF-IDF fallback | 0.997 | 1.000 | `__` | 0.996 |
| Hybrid ensemble | 0.993 | 1.000 | `__` | 0.993 |
| Fine-tuned BioBERT (`USE_BIOBERT=1`) | `__` | `__` | `__` | `__` |

On those numbers the selection rule lands on the transformer slot: it ties the hybrid on top-3 and has the higher macro-F1.

These values move whenever the dataset changes, because the split is derived from the records. They should be re-read from `/api/v1/models` before anyone quotes them.

## 5. BioBERT fine-tune

`scripts/train_biobert.py` builds the same splits without triggering the full start-up training, then fine-tunes `dmis-lab/biobert-base-cased-v1.1` as a 94-way sequence classifier. Labels are the ICD-11 codes, passed to the model as `id2label` / `label2id` so the runtime can align its output to the right record.

| Setting | Value |
|---|---|
| Base model | `dmis-lab/biobert-base-cased-v1.1` |
| Classes | 94 |
| Epochs | 3 |
| Batch size | 16 |
| Learning rate | 3e-5 |
| Max sequence length | 128 |
| Optimizer | AdamW, weight decay 0.01 |
| Seed | 42 |
| Device | CPU if no CUDA |

Per-epoch results, from `models/biobert_icd11/training_metrics.json`:

| Epoch | Train loss | Val loss | Top-1 | Top-3 | Macro-F1 |
|---|---:|---:|---:|---:|---:|
| 1 | `__` | `__` | `__` | `__` | `__` |
| 2 | `__` | `__` | `__` | `__` | `__` |
| 3 | `__` | `__` | `__` | `__` | `__` |

Time for the full fine-tune on CPU: `__`.

At inference, the fine-tuned classifier's probabilities are mapped back through `id2label`, with a positional fallback if a code is missing from the mapping.

## 6. Retrieval check

Retrieval is scored separately from classification, because the question is different: does the right record come back for a question, not does the right label win.

Method: a set of `__` questions, half Arabic and half English, each with one ICD-11 code I expect in the results. For each question I record whether that code appears at rank 1 and within the top 3. Scoring is lexical TF-IDF with Arabic normalization, prefix stripping and a name/keyword boost, so I expect the phrasing to matter.

| | Rank 1 hit | Top-3 hit |
|---|---:|---:|
| Arabic questions | `__` | `__` |
| English questions | `__` | `__` |

One hand-written rule sits outside the lexical scoring: queries containing حديه, borderline, bpd, هجر or فراغ add borderline-related terms and a score bonus for code 6D10.0. It exists because the lexical match was missing that record, and it is a special case rather than a method.

## 7. Latency

| Step | Time |
|---|---|
| Import and train all three models (CPU, 60 BiLSTM epochs) | `__` |
| Single hybrid prediction | `__` |
| Retrieval for one question, top 3 | `__` |
| Answer with Groq configured | `__` |

## 8. What I take from this

The baseline is strong, and it is strong for a reason I should not hide: the task is close to document retrieval, and TF-IDF is good at that. The BiLSTM has to learn word order from 1,222 synthetic rows, and I do not expect it to beat the baseline on this data.

The numbers say the wiring works. Each layer that ran produced scores, and the artifacts save to GridFS with their metrics attached. They do not say the system is safe on real text, and the report should not be read that way.

The part I underestimated was localization. Getting the Arabic side of 94 records to read correctly, and to keep reading correctly when the interface flips direction, took more work than the model comparison did.

## 9. To measure

- BiLSTM top-1, top-3, top-5 and macro-F1 on the current split
- Top-5 accuracy for the baseline, the transformer fallback and the hybrid
- Fine-tuned BioBERT: per-epoch losses and metrics, plus the final top-1, top-3, top-5 and macro-F1
- Fine-tune wall-clock time on CPU
- Retrieval rank-1 and top-3 hit rates, Arabic and English, with the question set written down
- Startup time, single prediction latency, retrieval latency, LLM answer latency
- Exact installed versions of scikit-learn, torch and transformers
- A small set of hand-written free-text descriptions, written the way a person would write them, to see how far the synthetic scores fall

The last one matters most. Everything above it is measured on queries derived from the records.
