import io
import json
import math
import os
import pickle
import random
import re
from pathlib import Path
from typing import List, Dict, Any, Optional
import numpy as np

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.multiclass import OneVsRestClassifier
    from sklearn.metrics import f1_score
    SKLEARN_AVAILABLE = True
except Exception:
    SKLEARN_AVAILABLE = False

try:
    import torch
    import torch.nn as nn
    TORCH_AVAILABLE = True
except Exception:
    TORCH_AVAILABLE = False

try:
    from transformers import AutoTokenizer, AutoModel, AutoModelForSequenceClassification
    TRANSFORMERS_AVAILABLE = True
except Exception:
    TRANSFORMERS_AVAILABLE = False


def _clean_text(text: str) -> str:
    text = (text or "").lower()
    text = re.sub(r"[إأآا]", "ا", text)
    text = re.sub(r"ى", "ي", text)
    text = re.sub(r"ة", "ه", text)
    text = re.sub(r"[^a-z0-9؀-ۿ\s]+", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


if TORCH_AVAILABLE:
    class SymptomLSTMClassifier(nn.Module):
        def __init__(self, vocab_size: int, embed_dim: int, hidden_dim: int, num_classes: int):
            super().__init__()
            self.embedding = nn.Embedding(vocab_size, embed_dim, padding_idx=0)
            self.lstm = nn.LSTM(embed_dim, hidden_dim, batch_first=True, bidirectional=True)
            self.fc = nn.Linear(hidden_dim * 2, num_classes)

        def forward(self, x):
            emb = self.embedding(x)
            _, (h_n, _) = self.lstm(emb)
            feat = torch.cat((h_n[-2], h_n[-1]), dim=1)
            return self.fc(feat)


class HybridClinicalModelService:
    """
    Implements:
    - Data Preprocessing & Feature Engineering
    - Baseline ML Model (TF-IDF + Logistic Regression)
    - Deep Learning Model (BiLSTM / RNN PyTorch classifier)
    - Transformer / BioBERT-compatible semantic encoder & scorer
    - Probability Ranking, Emergency Recall & Model Comparison
    """

    def __init__(self, disorders: List[Dict[str, Any]]) -> None:
        self.disorders = disorders
        self.labels = [d.get("icd11_code", f"IDX_{i}") for i, d in enumerate(disorders)]
        self.label_to_disorder = {
            d.get("icd11_code", f"IDX_{i}"): d for i, d in enumerate(disorders)
        }
        self.corpus_texts = [self._build_disorder_doc(d) for d in disorders]

        self.tfidf_vectorizer: Optional[Any] = None
        self.logreg_clf: Optional[Any] = None
        self.vocab: Dict[str, int] = {"<PAD>": 0, "<UNK>": 1}
        self.lstm_model: Optional[Any] = None
        self.bio_tokenizer: Optional[Any] = None
        self.bio_model: Optional[Any] = None
        self.bio_clf: Optional[Any] = None
        self.doc_embeddings: Optional[np.ndarray] = None

        self.metrics_summary: Dict[str, Any] = {}
        self._fit_models()

    @staticmethod
    def _build_disorder_doc(d: Dict[str, Any]) -> str:
        parts = [
            d.get("name_en", ""),
            d.get("name_ar", ""),
            d.get("category", ""),
            d.get("definition", ""),
            " ".join(d.get("core_symptoms", [])),
            " ".join(d.get("associated_symptoms", [])),
            " ".join(d.get("search_keywords", [])),
            " ".join(d.get("differential_diagnosis", [])),
        ]
        return _clean_text(" ".join(parts))

    def _tokenize(self, text: str) -> List[str]:
        return [t for t in _clean_text(text).split() if len(t) >= 2]

    # ---------- synthetic training / evaluation data ----------
    def _symptom_phrases(self, d: Dict[str, Any], fields) -> List[str]:
        out: List[str] = []
        for f in fields:
            for item in d.get(f, []) or []:
                # bilingual entries look like "عربي | English": use both halves as phrases
                out.extend(p.strip() for p in str(item).split("|") if p.strip())
        return out

    def _make_queries(self, d: Dict[str, Any], fields, n: int, seed: int) -> List[str]:
        rng = random.Random(seed)
        phrases = self._symptom_phrases(d, fields)
        if not phrases:
            phrases = [d.get("name_en", ""), d.get("name_ar", "")]
        queries = []
        for _ in range(n):
            k = max(1, min(len(phrases), rng.randint(2, 4)))
            queries.append(_clean_text(" ".join(rng.sample(phrases, k))))
        return queries

    def _build_dataset(self):
        """train = core symptoms + keywords (seed 1); test = different random samples of
        core + associated symptoms (seed 99). Same vocabulary source, different samples."""
        Xtr, ytr, Xte, yte = [], [], [], []
        for i, d in enumerate(self.disorders):
            Xtr.append(self.corpus_texts[i]); ytr.append(i)
            for q in self._make_queries(d, ["core_symptoms", "search_keywords"], 12, seed=1000 + i):
                Xtr.append(q); ytr.append(i)
            for q in self._make_queries(d, ["core_symptoms", "associated_symptoms"], 3, seed=99000 + i):
                Xte.append(q); yte.append(i)
        return Xtr, ytr, Xte, yte

    @staticmethod
    def _topk_metrics(prob_matrix: np.ndarray, y_true: List[int]) -> Dict[str, float]:
        y = np.asarray(y_true)
        order = np.argsort(-prob_matrix, axis=1)
        top1 = order[:, 0]
        res = {
            "top_1_accuracy": float(np.mean(top1 == y)),
            "top_3_accuracy": float(np.mean([y[i] in order[i, :3] for i in range(len(y))])),
            "top_5_accuracy": float(np.mean([y[i] in order[i, :5] for i in range(len(y))])),
        }
        if SKLEARN_AVAILABLE:
            res["f1_macro"] = float(f1_score(y, top1, average="macro", zero_division=0))
        return {k: round(v, 4) for k, v in res.items()}

    def _fit_models(self) -> None:
        n_cls = len(self.corpus_texts)
        Xtr_txt, ytr, Xte_txt, yte = self._build_dataset() if n_cls else ([], [], [], [])
        self.n_train, self.n_test = len(Xtr_txt), len(Xte_txt)
        eval_results: Dict[str, Dict[str, float]] = {}

        # 1. Baseline ML: TF-IDF + Logistic Regression (multiclass)
        if SKLEARN_AVAILABLE and n_cls > 0:
            self.tfidf_vectorizer = TfidfVectorizer(ngram_range=(1, 2), max_features=5000, sublinear_tf=True)
            X = self.tfidf_vectorizer.fit_transform(Xtr_txt)
            self.logreg_clf = LogisticRegression(max_iter=2000, C=20.0)
            self.logreg_clf.fit(X, ytr)
            P = self._full_proba(self.logreg_clf.predict_proba(self.tfidf_vectorizer.transform(Xte_txt)),
                                 self.logreg_clf.classes_, n_cls)
            eval_results["tfidf_logistic_regression"] = self._topk_metrics(P, yte)

        # 2. Deep Learning: BiLSTM (PyTorch)
        for doc in Xtr_txt:
            for tok in self._tokenize(doc):
                if tok not in self.vocab:
                    self.vocab[tok] = len(self.vocab)

        if TORCH_AVAILABLE and n_cls > 0:
            torch.manual_seed(42)
            X_t = torch.tensor([self._encode_seq(t) for t in Xtr_txt], dtype=torch.long)
            y_t = torch.tensor(ytr, dtype=torch.long)
            self.lstm_model = SymptomLSTMClassifier(len(self.vocab), 64, 64, n_cls)
            optimizer = torch.optim.Adam(self.lstm_model.parameters(), lr=0.01)
            criterion = nn.CrossEntropyLoss()
            self.lstm_model.train()
            for _ in range(int(os.getenv("LSTM_EPOCHS", "60"))):
                optimizer.zero_grad()
                loss = criterion(self.lstm_model(X_t), y_t)
                loss.backward()
                optimizer.step()
            self.lstm_model.eval()
            with torch.no_grad():
                Xte_t = torch.tensor([self._encode_seq(t) for t in Xte_txt], dtype=torch.long)
                P = torch.softmax(self.lstm_model(Xte_t), dim=1).cpu().numpy()
            eval_results["bilstm_rnn_pytorch"] = self._topk_metrics(P, yte)

        # 3. Transformer: fine-tuned BioBERT classifier (or base BioBERT embeddings) if USE_BIOBERT=1,
        #    otherwise TF-IDF semantic similarity (reported honestly in the status field).
        self.transformer_mode = "tfidf_semantic_fallback"
        if os.getenv("USE_BIOBERT", "0") == "1" and TRANSFORMERS_AVAILABLE and TORCH_AVAILABLE:
            finetuned_dir = Path(os.getenv(
                "BIOBERT_FINETUNED_DIR",
                str(Path(__file__).resolve().parents[2] / "models" / "biobert_icd11"),
            ))
            if finetuned_dir.is_dir() and (finetuned_dir / "config.json").exists():
                try:
                    self.bio_tokenizer = AutoTokenizer.from_pretrained(str(finetuned_dir))
                    self.bio_clf = AutoModelForSequenceClassification.from_pretrained(str(finetuned_dir)).eval()
                    self.transformer_mode = f"biobert_finetuned:{finetuned_dir.name}"
                except Exception:
                    self.bio_tokenizer = self.bio_clf = None
            if self.bio_clf is None:
                try:
                    name = os.getenv("BIOBERT_MODEL", "dmis-lab/biobert-base-cased-v1.1")
                    self.bio_tokenizer = AutoTokenizer.from_pretrained(name)
                    self.bio_model = AutoModel.from_pretrained(name).eval()
                    self.doc_embeddings = self._bio_embed(self.corpus_texts)
                    self.transformer_mode = f"biobert:{name}"
                except Exception:
                    self.bio_tokenizer = self.bio_model = None
        if self.bio_clf is None and self.doc_embeddings is None and self.tfidf_vectorizer is not None:
            X_dense = self.tfidf_vectorizer.transform(self.corpus_texts).toarray()
            self.doc_embeddings = X_dense / (np.linalg.norm(X_dense, axis=1, keepdims=True) + 1e-9)
        if self.bio_clf is not None or self.doc_embeddings is not None:
            P = np.vstack([self._predict_transformer_scores(t) for t in Xte_txt])
            eval_results["transformer_biobert_hybrid"] = self._topk_metrics(P, yte)

        # Hybrid ensemble evaluation (same weights as predict_and_rank)
        try:
            P = np.vstack([self._hybrid_scores(t) for t in Xte_txt])
            eval_results["hybrid_ensemble"] = self._topk_metrics(P, yte)
        except Exception:
            pass

        best = max(eval_results, key=lambda k: (eval_results[k].get("top_3_accuracy", 0),
                                                eval_results[k].get("f1_macro", 0))) if eval_results else None
        self.metrics_summary = {
            "evaluation_note": ("Computed on synthetic symptom queries sampled from the ICD-11 dataset "
                                f"(train={self.n_train}, test={self.n_test}). Not a clinical validation."),
            "transformer_mode": self.transformer_mode,
            "models": {k: {"status": "trained", **v} for k, v in eval_results.items()},
            "selected_model": best,
            "selection_criterion": "Highest top-3 accuracy, then macro-F1",
        }
        for k in ("tfidf_logistic_regression", "bilstm_rnn_pytorch", "transformer_biobert_hybrid"):
            if k not in eval_results:
                self.metrics_summary["models"][k] = {"status": "unavailable (library not installed)"}

    @staticmethod
    def _full_proba(P: np.ndarray, classes, n_cls: int) -> np.ndarray:
        full = np.zeros((P.shape[0], n_cls))
        full[:, list(classes)] = P
        return full

    def _bio_embed(self, texts: List[str]) -> np.ndarray:
        vecs = []
        with torch.no_grad():
            for t in texts:
                enc = self.bio_tokenizer(t, return_tensors="pt", truncation=True, max_length=256)
                h = self.bio_model(**enc).last_hidden_state.mean(dim=1)[0].numpy()
                vecs.append(h / (np.linalg.norm(h) + 1e-9))
        return np.vstack(vecs)

    def _hybrid_scores(self, clean_q: str) -> np.ndarray:
        def _norm(a):
            m = float(np.max(a)) if a.size else 0.0
            return a / m if m > 1e-9 else a
        return (0.25 * _norm(self._predict_ml_probs(clean_q))
                + 0.35 * _norm(self._predict_lstm_probs(clean_q))
                + 0.40 * _norm(self._predict_transformer_scores(clean_q)))

    # ---------- persistence (MongoDB GridFS) ----------
    def export_artifacts(self) -> Dict[str, Any]:
        """name -> (model_type, bytes, metrics) ready for MongoStore.save_model."""
        out: Dict[str, Any] = {}
        models = self.metrics_summary.get("models", {})
        if self.logreg_clf is not None:
            out["tfidf_logreg"] = ("sklearn", pickle.dumps({"vectorizer": self.tfidf_vectorizer,
                                   "clf": self.logreg_clf, "labels": self.labels}),
                                   models.get("tfidf_logistic_regression", {}))
        if self.lstm_model is not None:
            buf = io.BytesIO()
            torch.save({"state_dict": self.lstm_model.state_dict(), "vocab": self.vocab,
                        "labels": self.labels}, buf)
            out["bilstm"] = ("pytorch", buf.getvalue(), models.get("bilstm_rnn_pytorch", {}))
        if self.doc_embeddings is not None:
            out["transformer_embeddings"] = ("numpy", pickle.dumps(self.doc_embeddings),
                                             models.get("transformer_biobert_hybrid", {}))
        return out

    def _encode_seq(self, text: str, max_len: int = 32) -> List[int]:
        toks = self._tokenize(text)[:max_len]
        ids = [self.vocab.get(t, 1) for t in toks]
        if len(ids) < max_len:
            ids.extend([0] * (max_len - len(ids)))
        return ids

    def _predict_ml_probs(self, clean_q: str) -> np.ndarray:
        n = len(self.labels)
        if self.logreg_clf is None or self.tfidf_vectorizer is None or not clean_q:
            return np.zeros(n, dtype=float)
        vec = self.tfidf_vectorizer.transform([clean_q])
        probs = self.logreg_clf.predict_proba(vec)
        return self._full_proba(probs, self.logreg_clf.classes_, n)[0]

    def _predict_lstm_probs(self, clean_q: str) -> np.ndarray:
        n = len(self.labels)
        if not TORCH_AVAILABLE or self.lstm_model is None or not clean_q:
            return np.zeros(n, dtype=float)
        seq = torch.tensor([self._encode_seq(clean_q)], dtype=torch.long)
        with torch.no_grad():
            logits = self.lstm_model(seq)[0]
            probs = torch.softmax(logits, dim=0).cpu().numpy()
        return np.asarray(probs, dtype=float)

    def _predict_transformer_scores(self, clean_q: str) -> np.ndarray:
        n = len(self.labels)
        if not clean_q:
            return np.zeros(n, dtype=float)
        if self.bio_clf is not None and self.bio_tokenizer is not None:
            enc = self.bio_tokenizer(clean_q, return_tensors="pt", truncation=True, max_length=128)
            with torch.no_grad():
                probs = torch.softmax(self.bio_clf(**enc).logits, dim=1)[0].cpu().numpy()
            id2label = getattr(self.bio_clf.config, "id2label", {}) or {}
            label_to_idx = {code: i for i, code in enumerate(self.labels)}
            aligned = np.zeros(n, dtype=float)
            for out_idx, p in enumerate(probs):
                code = id2label.get(out_idx) or id2label.get(str(out_idx))
                if code in label_to_idx:
                    aligned[label_to_idx[code]] = float(p)
                elif out_idx < n:
                    aligned[out_idx] = float(p)
            return aligned
        if self.doc_embeddings is None or self.tfidf_vectorizer is None:
            return np.zeros(n, dtype=float)
        if self.bio_model is not None:
            q = self._bio_embed([clean_q])[0]
            sims = np.dot(self.doc_embeddings, q)
        else:
            q_vec = self.tfidf_vectorizer.transform([clean_q]).toarray()
            q_norm = np.linalg.norm(q_vec, axis=1, keepdims=True) + 1e-9
            sims = np.dot(self.doc_embeddings, (q_vec / q_norm).T).reshape(-1)
        return np.clip(sims, 0.0, 1.0)

    def predict_and_rank(
        self,
        symptoms_text: str,
        age: Optional[int] = None,
        gender: Optional[str] = None,
        model_choice: str = "hybrid",
        top_k: int = 5,
    ) -> Dict[str, Any]:
        meta_parts = [symptoms_text or ""]
        if age is not None:
            meta_parts.append(f"age {age}")
        if gender:
            meta_parts.append(f"gender {gender}")
        clean_q = _clean_text(" ".join(meta_parts))

        ml_p = self._predict_ml_probs(clean_q)
        lstm_p = self._predict_lstm_probs(clean_q)
        tr_p = self._predict_transformer_scores(clean_q)

        # Normalize each channel to [0, 1] for fair ensemble ranking
        def _norm(arr: np.ndarray) -> np.ndarray:
            mx = float(np.max(arr)) if arr.size else 0.0
            return arr / mx if mx > 1e-9 else arr

        n_ml = _norm(ml_p)
        n_lstm = _norm(lstm_p)
        n_tr = _norm(tr_p)

        choice = (model_choice or "hybrid").lower()
        if choice in ("ml", "baseline", "tfidf"):
            combined = n_ml
        elif choice in ("lstm", "rnn", "dl"):
            combined = n_lstm
        elif choice in ("transformer", "biobert"):
            combined = n_tr
        else:
            combined = 0.25 * n_ml + 0.35 * n_lstm + 0.40 * n_tr

        ranked_indices = np.argsort(-combined)[:top_k]
        predictions = []
        for idx in ranked_indices:
            code = self.labels[int(idx)]
            d = self.label_to_disorder[code]
            score = float(combined[int(idx)])
            if score <= 0.0:
                continue
            predictions.append({
                "icd11_code": code,
                "condition": d.get("name_en", code),
                "condition_ar": d.get("name_ar", ""),
                "category": d.get("category", ""),
                "probability": round(min(0.99, score), 4),
                "model_breakdown": {
                    "ml_tfidf_lr": round(float(n_ml[int(idx)]), 4),
                    "dl_bilstm": round(float(n_lstm[int(idx)]), 4),
                    "transformer_biobert": round(float(n_tr[int(idx)]), 4),
                },
                "symptoms": d.get("core_symptoms", []),
                "warnings": d.get("risk_and_warning_signs", []),
                "recommendations": [d.get("treatment_overview", "")],
                "screening_tools": d.get("screening_tools", []),
            })

        return {
            "model_used": choice,
            "metadata": {"age": age, "gender": gender},
            "predictions": predictions,
            "model_comparison": self.metrics_summary,
        }
