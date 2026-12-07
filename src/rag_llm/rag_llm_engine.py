import os
import re
from typing import List, Dict, Any, Optional
import requests


def detect_query_language(text: str, explicit_lang: Optional[str] = None) -> str:
    if explicit_lang in ("ar", "en"):
        return explicit_lang
    s = (text or "").strip()
    if not s:
        return "ar"
    ar_chars = len(re.findall(r"[\u0600-\u06FF]", s))
    en_chars = len(re.findall(r"[A-Za-z]", s))
    if ar_chars == 0 and en_chars > 0:
        return "en"
    if en_chars == 0 and ar_chars > 0:
        return "ar"
    return "en" if en_chars > ar_chars else "ar"


def translate_if_needed(text: str, target_lang: str) -> str:
    # Keep fast local behavior without blocking external HTTP calls during requests
    return str(text or "").strip()


def _clean_lang_piece(piece: str, lang: str) -> str:
    txt = str(piece or "").strip()
    txt = txt.replace("وصف مرجعي سريري:", "").replace("وصف مرجعي سريري", "").strip()
    if " | " in txt:
        ar_part, en_part = txt.split(" | ", 1)
        if lang == "en":
            return (en_part.strip() or ar_part.strip())
        ar_clean = ar_part.strip()
        if ar_clean and not re.search(r"[A-Za-z]{4,}", ar_clean):
            return ar_clean
        return (en_part.strip() or ar_clean)
    return txt


def _pick_field(c: Dict[str, Any], field_name: str, lang: str) -> str:
    lang_key = f"{field_name}_{lang}"
    val = c.get(lang_key)
    if val is None or (isinstance(val, list) and len(val) == 0) or (isinstance(val, str) and not val.strip()):
        val = c.get(field_name)

    if isinstance(val, list):
        cleaned = [_clean_lang_piece(x, lang) for x in val]
        cleaned = [x for x in cleaned if x]
        return " • ".join(cleaned)
    if isinstance(val, str):
        return _clean_lang_piece(val, lang)
    return ""


class LLMAndRAGService:
    def __init__(self) -> None:
        self.groq_api_key = os.getenv("GROQ_API_KEY", "").strip()
        self.groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile").strip()
        self.openai_api_key = os.getenv("OPENAI_API_KEY", "").strip()
        self.openai_model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()

    def _call_groq(self, system_prompt: str, user_prompt: str) -> Optional[str]:
        if not self.groq_api_key:
            return None
        try:
            resp = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.groq_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": self.groq_model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.2,
                    "max_tokens": 800,
                },
                timeout=8,
            )
            if resp.status_code == 200:
                return resp.json()["choices"][0]["message"]["content"].strip()
        except Exception:
            return None
        return None

    def _call_openai(self, system_prompt: str, user_prompt: str) -> Optional[str]:
        if not self.openai_api_key:
            return None
        try:
            resp = requests.post(
                "https://api.openai.com/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.openai_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": self.openai_model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.2,
                    "max_tokens": 800,
                },
                timeout=8,
            )
            if resp.status_code == 200:
                return resp.json()["choices"][0]["message"]["content"].strip()
        except Exception:
            return None
        return None

    def generate_rag_answer(
        self,
        question: str,
        retrieved_contexts: List[Dict[str, Any]],
        language: Optional[str] = None,
    ) -> Dict[str, Any]:
        lang = detect_query_language(question, language)
        if not retrieved_contexts:
            msg = (
                "No direct matching context found in the current knowledge base."
                if lang == "en"
                else "لم يتم العثور على مرجع مباشر كافٍ في قاعدة البيانات الحالية."
            )
            return {
                "mode": "rag_fallback",
                "language": lang,
                "answer": msg,
                "citations": [],
            }

        context_block = "\n".join([
            f"- [{c.get('icd11_code')}] {c.get('name_ar')} ({c.get('name_en')}): "
            f"{_pick_field(c, 'definition', lang)} | Symptoms: {_pick_field(c, 'core_symptoms', lang)} | "
            f"Care: {_pick_field(c, 'treatment_overview', lang)}"
            for c in retrieved_contexts
        ])

        if lang == "en":
            system_prompt = (
                "You are a clinical knowledge assistant grounded strictly in ICD-11 contexts. "
                "Respond ONLY in clear, structured English matching the user's question language, "
                "and remind the user that this is educational information rather than a medical diagnosis."
            )
        else:
            system_prompt = (
                "أنت مساعد معرفي سريري يعتمد حصراً على سياقات ICD-11. "
                "أجب باللغة العربية الفصحى فقط وبصياغة واضحة ومرتبة تناسب سؤال المستخدم العربي، "
                "مع التنويه بأن المعلومات إرشادية تعليمية وليست تشخيصاً طبياً."
            )

        user_prompt = f"Question: {question}\n\nRetrieved Contexts:\n{context_block}"

        llm_reply = self._call_groq(system_prompt, user_prompt) or self._call_openai(system_prompt, user_prompt)
        if llm_reply:
            return {
                "mode": "llm_rag",
                "language": lang,
                "provider": "groq" if self.groq_api_key else "openai",
                "answer": llm_reply,
                "citations": retrieved_contexts,
            }

        sections = []
        for c in retrieved_contexts[:2]:
            name = f"{c.get('name_ar') or ''} ({c.get('name_en') or ''})".strip()
            defn = _pick_field(c, "definition", lang)
            syms = _pick_field(c, "core_symptoms", lang)
            care = _pick_field(c, "treatment_overview", lang)

            if lang == "en":
                sections.append(
                    f"■ {name} [{c.get('icd11_code')}]\n"
                    f"   • Definition: {defn}\n"
                    f"   • Key Symptoms: {syms}\n"
                    f"   • Care & Support: {care}"
                )
            else:
                sections.append(
                    f"■ {name} [{c.get('icd11_code')}]\n"
                    f"   • التعريف: {defn}\n"
                    f"   • الأعراض الأساسية: {syms}\n"
                    f"   • التعامل والدعم: {care}"
                )

        if lang == "en":
            synthesized = (
                "Summary based on retrieved ICD-11 sources:\n\n"
                + "\n\n".join(sections)
                + "\n\nDisclaimer: Educational reference only; not a substitute for clinical evaluation."
            )
        else:
            synthesized = (
                "ملخص مبني على المراجع المسترجعة من ICD-11:\n\n"
                + "\n\n".join(sections)
                + "\n\nتنبيه: مرجع تعليمي وإرشادي ولا يغني عن تقييم مختص مؤهل."
            )

        return {
            "mode": "extractive_rag_local",
            "language": lang,
            "provider": "local_tfidf_rag",
            "answer": synthesized,
            "citations": retrieved_contexts,
        }


llm_rag_service = LLMAndRAGService()
