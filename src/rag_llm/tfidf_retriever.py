import json
import math
import re
from pathlib import Path
from typing import List, Dict, Any, Optional
from collections import Counter

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR / "data"
RAW_DATA_DIR = DATA_DIR / "raw"


def normalize_search_text(text: str) -> str:
    text = (text or "").strip().lower()
    text = re.sub(r"[إأآا]", "ا", text)
    text = re.sub(r"ى", "ي", text)
    text = re.sub(r"ة", "ه", text)
    text = re.sub(r"[\u064B-\u065F\u0670]", "", text)
    text = re.sub(r"[^a-z0-9\u0600-\u06FF\s\-]+", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


ARABIC_STOPWORDS = {
    "ما", "هي", "هو", "اللي", "التي", "الذي", "في", "من", "على", "عن", "مع",
    "كيف", "وكيف", "وكيفيه", "كيفيه", "طريقه", "طرق", "التعامل", "معها", "معه",
    "اعراض", "عرض", "المرض", "الاضطراب", "هل", "ممكن", "علاج", "اسباب"
}

ENGLISH_STOPWORDS = {
    "what", "are", "is", "the", "of", "and", "or", "to", "with", "how",
    "manage", "deal", "symptoms", "disorder", "about", "for"
}


class KnowledgeService:
    def __init__(self) -> None:
        self.data_source = "json"
        self.disorders: List[Dict[str, Any]] = []
        try:  # 1) MongoDB first (if running and seeded)
            from src.db.mongo_store import store
            if store.connected:
                self.disorders = store.load_conditions()
                if self.disorders:
                    self.data_source = "mongodb"
        except Exception:
            self.disorders = []
        if not self.disorders:  # 2) fallback: JSON file shipped with the project
            disorders_file = RAW_DATA_DIR / "icd11_disorders_az.json"
            if not disorders_file.exists():
                disorders_file = DATA_DIR / "icd11_disorders_az.json"
            if disorders_file.exists():
                with open(disorders_file, "r", encoding="utf-8") as f:
                    self.disorders = json.load(f)
                self.data_source = "json"

        screening_file = RAW_DATA_DIR / "screening_tools.json"
        if not screening_file.exists():
            screening_file = DATA_DIR / "screening_tools.json"
        if screening_file.exists():
            with open(screening_file, "r", encoding="utf-8") as f:
                self.screening_tools: Dict[str, Any] = json.load(f)
        else:
            self.screening_tools = {}

        self._corpus_tokens: List[List[str]] = []
        self._doc_freqs: Counter = Counter()
        self._build_retrieval_index()

    @staticmethod
    def _tokenize(text: str) -> List[str]:
        norm = normalize_search_text(text)
        raw_toks = re.findall(r"[a-z0-9\-]{2,}|[\u0600-\u06FF]{2,}", norm)
        expanded: List[str] = []
        for t in raw_toks:
            if t in ARABIC_STOPWORDS or t in ENGLISH_STOPWORDS:
                continue
            expanded.append(t)
            # Light Arabic prefix stripping for common definite/conjunction prefixes
            if re.match(r"^[\u0600-\u06FF]{4,}$", t):
                for pfx in ("وال", "بال", "كال", "فال", "ال"):
                    if t.startswith(pfx) and len(t) - len(pfx) >= 3:
                        stem = t[len(pfx):]
                        if stem not in ARABIC_STOPWORDS:
                            expanded.append(stem)
                        break
        return expanded

    def _build_retrieval_index(self) -> None:
        self._corpus_tokens = []
        self._doc_freqs = Counter()
        for item in self.disorders:
            blob = " ".join([
                item.get("icd11_code", ""),
                item.get("name_en", ""),
                item.get("name_ar", ""),
                item.get("category", ""),
                item.get("definition", ""),
                " ".join(item.get("core_symptoms", [])),
                " ".join(item.get("associated_symptoms", [])),
                " ".join(item.get("differential_diagnosis", [])),
                " ".join(item.get("search_keywords", [])),
                item.get("treatment_overview", ""),
            ])
            toks = self._tokenize(blob)
            self._corpus_tokens.append(toks)
            for t in set(toks):
                self._doc_freqs[t] += 1

    def get_by_code(self, code: str) -> Optional[Dict[str, Any]]:
        c_up = code.strip().upper()
        for d in self.disorders:
            if d.get("icd11_code", "").upper() == c_up:
                return d
        return None

    def retrieve_rag_context(self, question: str, top_k: int = 3) -> List[Dict[str, Any]]:
        q_norm = normalize_search_text(question)
        q_tokens = self._tokenize(question)
        if not q_tokens and not q_norm:
            return []

        # Domain alias expansion for high-precision clinical queries
        alias_hints: List[str] = []
        if any(k in q_norm for k in ["حديه", "الحديه", "borderline", "bpd", "هجر", "فراغ"]):
            alias_hints.extend(["borderline", "6d10.0", "النمط الحدي", "هجر", "فراغ", "اندفاعيه"])

        all_q_tokens = q_tokens + self._tokenize(" ".join(alias_hints))
        n_docs = max(len(self.disorders), 1)
        scored = []

        for idx, item in enumerate(self.disorders):
            doc_toks = self._corpus_tokens[idx]
            tf = Counter(doc_toks)
            score = 0.0
            for qt in all_q_tokens:
                if tf[qt] > 0:
                    idf = math.log((n_docs + 1) / (self._doc_freqs[qt] + 0.5)) + 1.0
                    score += (1.0 + math.log(tf[qt])) * idf

            # Exact phrase / title / keyword boost
            title_ar_norm = normalize_search_text(item.get("name_ar", ""))
            title_en_norm = normalize_search_text(item.get("name_en", ""))
            kw_blob_norm = normalize_search_text(" ".join(item.get("search_keywords", [])))

            for token in set(all_q_tokens):
                if len(token) >= 3:
                    if token in title_ar_norm or token in title_en_norm:
                        score += 4.5
                    elif token in kw_blob_norm:
                        score += 2.2

            if ("حديه" in q_norm or "borderline" in q_norm) and (
                "borderline" in title_en_norm or "الحدي" in title_ar_norm or item.get("icd11_code") == "6D10.0"
            ):
                score += 12.0

            if score > 0:
                scored.append((score, item))

        scored.sort(key=lambda x: x[0], reverse=True)
        return [
            {
                "score": round(s, 3),
                "icd11_code": item["icd11_code"],
                "name_en": item["name_en"],
                "name_ar": item["name_ar"],
                "definition": item.get("definition", ""),
                "core_symptoms": item.get("core_symptoms", []),
                "differential_diagnosis": item.get("differential_diagnosis", []),
                "treatment_overview": item.get("treatment_overview", ""),
                "risk_and_warning_signs": item.get("risk_and_warning_signs", []),
                "source_ref": item.get("source_ref", "WHO ICD-11"),
            }
            for s, item in scored[:top_k]
        ]


knowledge_service = KnowledgeService()
