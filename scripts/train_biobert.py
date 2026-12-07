"""Fine-tune BioBERT on MindScope's labelled ICD-11 symptom-query dataset.

Saves the fine-tuned sequence classifier, tokenizer, label mapping, and
validation metrics to `models/biobert_icd11/` so `HybridClinicalModelService`
loads it automatically when `USE_BIOBERT=1`.

Run:
    python scripts/train_biobert.py --epochs 3 --batch-size 16
"""
import argparse
import json
import os
import sys
from pathlib import Path
from typing import Dict, List

import numpy as np
import torch
from sklearn.metrics import f1_score
from torch.utils.data import DataLoader, Dataset
from transformers import AutoModelForSequenceClassification, AutoTokenizer

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.models.hybrid_clinical_models import HybridClinicalModelService  # noqa: E402


class SymptomTextDataset(Dataset):
    def __init__(self, encodings: Dict[str, torch.Tensor], labels: List[int]) -> None:
        self.encodings = encodings
        self.labels = torch.tensor(labels, dtype=torch.long)

    def __len__(self) -> int:
        return len(self.labels)

    def __getitem__(self, idx: int) -> Dict[str, torch.Tensor]:
        item = {k: v[idx] for k, v in self.encodings.items()}
        item["labels"] = self.labels[idx]
        return item


def compute_metrics(logits: np.ndarray, y_true: List[int]) -> Dict[str, float]:
    y = np.asarray(y_true)
    order = np.argsort(-logits, axis=1)
    top1 = order[:, 0]
    return {
        "top_1_accuracy": round(float(np.mean(top1 == y)), 4),
        "top_3_accuracy": round(float(np.mean([y[i] in order[i, :3] for i in range(len(y))])), 4),
        "top_5_accuracy": round(float(np.mean([y[i] in order[i, :5] for i in range(len(y))])), 4),
        "f1_macro": round(float(f1_score(y, top1, average="macro", zero_division=0)), 4),
    }


def build_labelled_splits(data_path: Path):
    disorders = json.loads(data_path.read_text(encoding="utf-8"))
    # Build the deterministic train/test splits without triggering full startup training
    svc = object.__new__(HybridClinicalModelService)
    svc.disorders = disorders
    svc.labels = [d.get("icd11_code", f"IDX_{i}") for i, d in enumerate(disorders)]
    svc.corpus_texts = [svc._build_disorder_doc(d) for d in disorders]
    Xtr, ytr, Xte, yte = svc._build_dataset()
    return svc.labels, Xtr, ytr, Xte, yte


def main() -> int:
    parser = argparse.ArgumentParser(description="Fine-tune BioBERT on MindScope ICD-11 symptom queries.")
    parser.add_argument("--data", type=Path, default=ROOT / "data" / "raw" / "icd11_disorders_az.json")
    parser.add_argument("--base-model", default=os.getenv("BIOBERT_MODEL", "dmis-lab/biobert-base-cased-v1.1"))
    parser.add_argument("--output-dir", type=Path, default=Path(os.getenv("BIOBERT_FINETUNED_DIR", str(ROOT / "models" / "biobert_icd11"))))
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--lr", type=float, default=3e-5)
    parser.add_argument("--max-len", type=int, default=128)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    torch.manual_seed(args.seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    labels, Xtr, ytr, Xte, yte = build_labelled_splits(args.data)
    id2label = {i: code for i, code in enumerate(labels)}
    label2id = {code: i for i, code in enumerate(labels)}
    print(f"Dataset ready: classes={len(labels)}, train={len(Xtr)}, val={len(Xte)}, device={device}")

    tokenizer = AutoTokenizer.from_pretrained(args.base_model)
    model = AutoModelForSequenceClassification.from_pretrained(
        args.base_model,
        num_labels=len(labels),
        id2label=id2label,
        label2id=label2id,
    ).to(device)

    tr_enc = tokenizer(Xtr, truncation=True, padding=True, max_length=args.max_len, return_tensors="pt")
    va_enc = tokenizer(Xte, truncation=True, padding=True, max_length=args.max_len, return_tensors="pt")
    train_loader = DataLoader(SymptomTextDataset(tr_enc, ytr), batch_size=args.batch_size, shuffle=True)
    val_loader = DataLoader(SymptomTextDataset(va_enc, yte), batch_size=args.batch_size, shuffle=False)

    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.01)
    history = []

    for epoch in range(1, args.epochs + 1):
        model.train()
        total_tr_loss = 0.0
        for batch in train_loader:
            optimizer.zero_grad()
            batch = {k: v.to(device) for k, v in batch.items()}
            out = model(**batch)
            out.loss.backward()
            optimizer.step()
            total_tr_loss += float(out.loss.item()) * len(batch["labels"])

        model.eval()
        total_va_loss = 0.0
        all_logits = []
        with torch.no_grad():
            for batch in val_loader:
                batch = {k: v.to(device) for k, v in batch.items()}
                out = model(**batch)
                total_va_loss += float(out.loss.item()) * len(batch["labels"])
                all_logits.append(out.logits.cpu().numpy())

        logits_np = np.vstack(all_logits)
        metrics = compute_metrics(logits_np, yte)
        ep_record = {
            "epoch": epoch,
            "train_loss": round(total_tr_loss / max(1, len(Xtr)), 4),
            "val_loss": round(total_va_loss / max(1, len(Xte)), 4),
            **metrics,
        }
        history.append(ep_record)
        print(
            f"Epoch {epoch}/{args.epochs} | "
            f"train_loss={ep_record['train_loss']:.4f} | val_loss={ep_record['val_loss']:.4f} | "
            f"top1={ep_record['top_1_accuracy']:.4f} | top3={ep_record['top_3_accuracy']:.4f} | "
            f"f1_macro={ep_record['f1_macro']:.4f}"
        )

    args.output_dir.mkdir(parents=True, exist_ok=True)
    model.save_pretrained(args.output_dir)
    tokenizer.save_pretrained(args.output_dir)
    (args.output_dir / "training_metrics.json").write_text(
        json.dumps({"base_model": args.base_model, "labels": labels, "history": history}, indent=2),
        encoding="utf-8",
    )
    print(f"[OK] Fine-tuned BioBERT saved to: {args.output_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
