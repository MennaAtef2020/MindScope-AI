import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

PROJECT_DIR = Path(__file__).resolve().parent
if str(PROJECT_DIR) not in sys.path:
    sys.path.insert(0, str(PROJECT_DIR))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from src.db.mongo_store import store
from src.rag_llm.tfidf_retriever import knowledge_service
from src.rag_llm.rag_llm_engine import (
    llm_rag_service,
    detect_query_language,
)
from src.models.hybrid_clinical_models import HybridClinicalModelService
from src.nlp_preprocessing.symptom_nlp_analyzer import analyze_symptoms_pipeline

APP_VERSION = "11.3-Language-Toggle"
app = FastAPI(title="MindScope Clinical AI API", version=APP_VERSION)


@app.middleware("http")
async def no_cache(request, call_next):
    resp = await call_next(request)
    resp.headers["Cache-Control"] = "no-store, max-age=0"
    return resp


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

model_service = HybridClinicalModelService(knowledge_service.disorders)

EN_TO_AR_TERMS: List[tuple] = [
    ("Tourette syndrome", "متلازمة توريت"),
    ("phonic tic", "عَرَض صوتي لاإرادي"),
    ("phonic tics", "أعراض صوتية لاإرادية"),
    ("motor tic", "عَرَض حركي لاإرادي"),
    ("motor tics", "أعراض حركية لاإرادية"),
    ("multiple motor tics", "أعراض حركية لاإرادية متعددة"),
    ("single or multiple motor tics", "عَرَض حركي لاإرادي مفرد أو متعدد"),
    ("without phonic tics", "بدون أعراض صوتية لاإرادية"),
    ("lasting for more than one year", "تستمر لأكثر من عام واحد"),
    ("duration exceeding one year", "استمرار الأعراض لأكثر من عام"),
    ("absence phonic tics", "غياب الأعراض الصوتية اللاإرادية"),
    ("absence of phonic tics", "غياب الأعراض الصوتية اللاإرادية"),
    ("onset typically in childhood or adolescence", "تبدأ غالباً في مرحلة الطفولة أو المراهقة"),
    ("onset typically in childhood", "تبدأ غالباً في مرحلة الطفولة"),
    ("premonitory urge", "شعور استباقي أو دافع داخلي يسبق العَرَض"),
    ("temporary suppressibility", "إمكانية كبح العَرَض مؤقتاً"),
    ("group conditions originating during the developmental period", "مجموعة حالات تبدأ خلال فترة النمو"),
    ("originating during the developmental period", "تبدأ خلال فترة النمو"),
    ("significantly below-average intellectual functioning", "انخفاض ملحوظ في الأداء الذهني عن المتوسط"),
    ("adaptive behavior limitations", "قصور في السلوك التكيفي"),
    ("adaptive behavior", "السلوك التكيفي"),
    ("conceptual, social, and practical domains", "المجالات المفاهيمية والاجتماعية والعملية"),
    ("conceptual, social", "المجالات المفاهيمية والاجتماعية"),
    ("practical domains", "والمجالات العملية"),
    ("developmental language/learning", "اضطرابات اللغة أو التعلم النمائية"),
    ("developmental language", "اضطرابات اللغة النمائية"),
    ("autism spectrum", "طيف التوحد"),
    ("neurocognitive disorders later in life", "الاضطرابات العصبية المعرفية في مراحل لاحقة من العمر"),
    ("neurocognitive", "الاضطرابات العصبية المعرفية"),
    ("varying support needs across mild, moderate, severe, and profound levels", "تفاوت احتياجات الدعم بين المستويات الخفيفة والمتوسطة والشديدة والعميقة"),
    ("individualized educational", "برامج تعليمية فردية"),
    ("adaptive skill", "تنمية المهارات التكيفية"),
    ("family resources", "دعم وموارد الأسرة"),
    ("community inclusion", "والدمج المجتمعي"),
    ("executive dysfunction", "اضطراب الوظائف التنفيذية"),
    ("procrastination or disorganization", "التسويف أو عدم التنظيم"),
    ("emotional reactivity", "الحساسية أو الاستجابة الانفعالية المرتفعة"),
    ("persistent pattern of inattention and/or hyperactivity-impulsivity", "نمط مستمر من قلة الانتباه و/أو فرط النشاط والاندفاعية"),
    ("inattention", "قلة الانتباه"),
    ("hyperactivity", "فرط النشاط"),
    ("impulsivity", "الاندفاعية"),
    ("childhood", "الطفولة"),
    ("adolescence", "المراهقة"),
    ("presence", "وجود"),
    ("single", "مفرد"),
    ("multiple", "متعدد"),
]

AR_TO_EN_TERMS: List[tuple] = [
    ("متلازمة توريت", "Tourette syndrome"),
    ("اضطراب الحركة النمطية", "Stereotyped movement disorder"),
    ("اضطرابات التعلم التطوري", "Developmental learning disorders"),
    ("اضطرابات القلق", "Anxiety disorders"),
    ("اضطرابات النوم", "Sleep disorders"),
    ("اضطرابات المزاج", "Mood disorders"),
    ("عَرَض صوتي لاإرادي", "phonic tic"),
    ("أعراض صوتية لاإرادية", "phonic tics"),
    ("عَرَض حركي لاإرادي", "motor tic"),
    ("أعراض حركية لاإرادية", "motor tics"),
    ("مزمن", "chronic"),
    ("مُزمن", "chronic"),
    ("اضطراب", "disorder"),
    ("وصف مرجعي سريري:", ""),
    ("وصف مرجعي سريري", ""),
]


def _has_arabic(s: str) -> bool:
    return bool(re.search(r"[\u0600-\u06FF]", s or ""))


def _has_latin(s: str) -> bool:
    return bool(re.search(r"[A-Za-z]", s or ""))


def _translate_to_ar(text: str) -> str:
    s = str(text or "").strip()
    if not s:
        return s
    if " | " in s:
        ar_p, en_p = s.split(" | ", 1)
        if _has_arabic(ar_p) and not _has_latin(ar_p):
            return ar_p.strip()
        s = en_p.strip() or ar_p.strip()

    out = s
    for en_phrase, ar_phrase in EN_TO_AR_TERMS:
        out = re.sub(re.escape(en_phrase), ar_phrase, out, flags=re.IGNORECASE)
    out = re.sub(r"\s+و\s+", " و ", out)
    out = re.sub(r"\s+أو\s+", " أو ", out)
    out = re.sub(r"\s{2,}", " ", out).strip(" •,،")
    return out


def _translate_to_en(text: str) -> str:
    s = str(text or "").strip()
    if not s:
        return s
    if " | " in s:
        ar_p, en_p = s.split(" | ", 1)
        if _has_latin(en_p) and not _has_arabic(en_p):
            return en_p.strip()
        s = en_p.strip() or ar_p.strip()

    out = s
    for ar_phrase, en_phrase in AR_TO_EN_TERMS:
        out = out.replace(ar_phrase, en_phrase)
    out = re.sub(r"\s{2,}", " ", out).strip(" •,،")
    return out


def _pick_side(val: str, target_lang: str) -> str:
    s = str(val or "").strip()
    if not s:
        return ""
    if " | " in s:
        ar_p, en_p = s.split(" | ", 1)
        chosen = en_p.strip() if target_lang == "en" else ar_p.strip()
    else:
        chosen = s

    if target_lang == "ar":
        if _has_latin(chosen):
            return _translate_to_ar(chosen)
        return chosen
    else:
        if _has_arabic(chosen):
            return _translate_to_en(chosen)
        return chosen


def _localize_disorder(d: Dict[str, Any], lang: str) -> Dict[str, Any]:
    out = dict(d)
    for field in [
        "definition",
        "core_symptoms",
        "differential_diagnosis",
        "associated_symptoms",
        "treatment_overview",
        "risk_and_warning_signs",
    ]:
        specific = out.get(f"{field}_{lang}")
        val = specific if specific else out.get(field)
        if isinstance(val, list):
            out[field] = [_pick_side(str(x), lang) for x in val if _pick_side(str(x), lang)]
            out[f"{field}_{lang}"] = out[field]
        elif isinstance(val, str):
            out[field] = _pick_side(val, lang)
            out[f"{field}_{lang}"] = out[field]

    if out.get("category"):
        out["category"] = _pick_side(str(out["category"]), lang)
    return out


class SymptomRequest(BaseModel):
    text: str
    duration: Optional[str] = None
    severity: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    model_choice: str = "hybrid"
    language: Optional[str] = None


class RagRequest(BaseModel):
    question: str
    top_k: int = 3
    language: Optional[str] = None


class ScreeningEvalRequest(BaseModel):
    tool_id: str
    answers: Dict[str, Any]
    language: Optional[str] = None


@app.get("/api/v1/health")
def health():
    return {
        "status": "ok",
        "version": APP_VERSION,
        "project_dir": str(PROJECT_DIR),
        "data_source": knowledge_service.data_source,
        "disorders_loaded": len(knowledge_service.disorders),
        "mongo": store.status(),
    }


@app.get("/api/v1/microservices/status")
def microservices_status():
    import urllib.request
    services = {
        "data_handling_api": "http://127.0.0.1:5001/api/v1/data/health",
        "preprocessing_api": "http://127.0.0.1:5002/api/v1/preprocess/health",
        "model_api": "http://127.0.0.1:5003/api/v1/model/health",
    }
    status_map = {}
    for name, url in services.items():
        try:
            with urllib.request.urlopen(url, timeout=0.35) as resp:
                status_map[name] = {"online": resp.status == 200, "url": url}
        except Exception:
            status_map[name] = {"online": False, "url": url}
    return {"gateway_version": APP_VERSION, "flask_services": status_map}


@app.get("/api/v1/db/status")
def db_status():
    return store.status()


@app.get("/api/v1/models")
def list_models():
    st = store.status()
    return {
        "mongo_connected": st["connected"],
        "models": st.get("models", []),
        "comparison": model_service.metrics_summary,
    }


@app.get("/api/v1/disorders")
def list_disorders(letter: Optional[str] = None, q: Optional[str] = None, lang: Optional[str] = None):
    items = knowledge_service.disorders
    if letter:
        items = [d for d in items if d.get("alphabet_group", "").upper() == letter.upper()]
    if q:
        ql = q.lower()
        items = [
            d for d in items
            if ql in d.get("name_en", "").lower()
            or ql in d.get("name_ar", "").lower()
            or ql in d.get("icd11_code", "").lower()
            or ql in d.get("definition", "").lower()
        ]
    target_lang = lang if lang in ("ar", "en") else detect_query_language(q or "", "ar")
    return {"disorders": items, "language": target_lang}


@app.get("/api/v1/disorders/{code}")
def get_disorder(code: str, lang: Optional[str] = None):
    d = knowledge_service.get_by_code(code)
    if not d:
        raise HTTPException(status_code=404, detail="Disorder not found")
    target_lang = lang if lang in ("ar", "en") else "ar"
    return _localize_disorder(d, target_lang)


@app.post("/api/v1/analyze-symptoms")
def analyze_symptoms(req: SymptomRequest):
    lang = req.language if req.language in ("ar", "en") else detect_query_language(req.text, "ar")
    is_en = lang == "en"

    nlp_out = analyze_symptoms_pipeline(req.text)
    pred_out = model_service.predict_and_rank(
        req.text, age=req.age, gender=req.gender, model_choice=req.model_choice, top_k=5
    )

    crisis_words = ["suicide", "self-harm", "انتحار", "ايذاء النفس", "أذية النفس"]
    is_crisis = any(w in req.text.lower() for w in crisis_words)

    extracted = []
    for s in nlp_out["extracted_symptoms"]:
        ar_lbl = _pick_side(s.get("label_ar", ""), "ar") or _pick_side(s.get("label_en", ""), "ar")
        en_lbl = _pick_side(s.get("label_en", ""), "en") or _pick_side(s.get("label_ar", ""), "en")
        extracted.append({
            "label_ar": ar_lbl,
            "label_en": en_lbl,
            "status": "Present" if is_en else "موجود",
        })

    overlapping = []
    for p in pred_out["predictions"]:
        recs = [_pick_side(r, lang) for r in p.get("recommendations", []) if _pick_side(r, lang)]
        notes_en = p.get("differential_notes_en") or " | ".join(
            [_pick_side(r, "en") for r in p.get("recommendations", []) if _pick_side(r, "en")]
        )
        overlapping.append({
            "icd11_code": p["icd11_code"],
            "name_ar": _pick_side(p.get("condition_ar", ""), "ar") or _pick_side(p.get("condition", ""), "ar"),
            "name_en": _pick_side(p.get("condition", ""), "en") or _pick_side(p.get("condition_ar", ""), "en"),
            "relevance_score": p["probability"],
            "differential_notes": " | ".join(recs),
            "differential_notes_en": notes_en,
            "screening_tools": p.get("screening_tools", []),
        })

    if is_crisis:
        guidance_text = (
            "Please contact a clinician or crisis support line immediately."
            if is_en
            else "يرجى التواصل الفوري مع مختص أو خط مساندة الطوارئ."
        )
    else:
        guidance_text = (
            "Educational AI reference only, not a medical diagnosis."
            if is_en
            else "نتائج مرجعية تعليمية وليست تشخيصاً طبياً."
        )

    duration_val = _pick_side(req.duration, lang) if req.duration else ("Not specified" if is_en else "غير محدد")
    severity_val = _pick_side(req.severity, lang) if req.severity else ("Not specified" if is_en else "غير محدد")

    return {
        "language": lang,
        "model_used": pred_out.get("model_used", req.model_choice),
        "safety": {
            "crisis_detected": is_crisis,
            "guidance_ar": guidance_text,
            "guidance_en": guidance_text,
        },
        "extracted_symptoms": extracted,
        "context_summary": {
            "duration": duration_val,
            "severity": severity_val,
        },
        "overlapping_categories": overlapping,
        "model_comparison": pred_out["model_comparison"],
    }


@app.post("/api/v1/rag/ask")
def rag_ask(req: RagRequest):
    ctxs = knowledge_service.retrieve_rag_context(req.question, top_k=req.top_k)
    lang = req.language if req.language in ("ar", "en") else detect_query_language(req.question, "ar")
    res = llm_rag_service.generate_rag_answer(req.question, ctxs, language=lang)
    disclaimer = (
        "Reference information from the ICD-11 knowledge base; not a medical diagnosis."
        if lang == "en"
        else "معلومات مرجعية من قاعدة معرفة ICD-11 وليست تشخيصاً طبياً."
    )
    return {
        "answer_summary": res["answer"],
        "language": lang,
        "mode": res["mode"],
        "citations": res["citations"],
        "disclaimer": disclaimer,
    }


@app.get("/api/v1/knowledge-graph")
def get_graph():
    nodes, edges = [], []
    for d in knowledge_service.disorders:
        nodes.append({"id": d["icd11_code"], "label": f"{d['name_ar']} ({d['name_en']})", "group": "disorder"})
        for s in d.get("core_symptoms", [])[:2]:
            edges.append({"source": s, "target": d["icd11_code"]})
    return {"nodes": nodes, "edges": edges}


@app.get("/api/v1/screening/tools")
def get_tools():
    common_scale = [
        {"value": 0, "label_ar": "أبداً", "label_en": "Not at all"},
        {"value": 1, "label_ar": "عدة أيام", "label_en": "Several days"},
        {"value": 2, "label_ar": "أكثر من نصف الأيام", "label_en": "More than half the days"},
        {"value": 3, "label_ar": "تقريباً كل يوم", "label_en": "Nearly every day"},
    ]
    return {
        "tools": {
            "PHQ-9": {
                "name_ar": "مقياس الاكتئاب (PHQ-9)",
                "name_en": "PHQ-9 Depression Screen",
                "name": "PHQ-9 Depression Screen — مقياس الاكتئاب (9 أسئلة)",
                "description_ar": "تقييم أعراض الاكتئاب خلال آخر أسبوعين (الحد الأقصى 27)",
                "description_en": "Two-week depression screen (Max 27)",
                "description": "تقييم أعراض الاكتئاب خلال آخر أسبوعين (الحد الأقصى 27) / Two-week depression screen (Max 27)",
                "scale": common_scale,
                "questions": [
                    {"id": "q1", "text_ar": "1. قلة الاهتمام أو الاستمتاع بفعل الأشياء", "text_en": "1. Little interest or pleasure in doing things"},
                    {"id": "q2", "text_ar": "2. الشعور بالإحباط أو الاكتئاب أو اليأس", "text_en": "2. Feeling down, depressed, or hopeless"},
                    {"id": "q3", "text_ar": "3. صعوبة في النوم أو الاستمرار فيه أو النوم أكثر من اللازم", "text_en": "3. Trouble falling/staying asleep, or sleeping too much"},
                    {"id": "q4", "text_ar": "4. الشعور بالتعب أو قلة النشاط", "text_en": "4. Feeling tired or having little energy"},
                    {"id": "q5", "text_ar": "5. ضعف الشهية أو الأكل بشراهة", "text_en": "5. Poor appetite or overeating"},
                    {"id": "q6", "text_ar": "6. شعور سيء تجاه النفس أو الإحباط أو الفشل", "text_en": "6. Feeling bad about yourself or letting family down"},
                    {"id": "q7", "text_ar": "7. صعوبة في التركيز على المهام اليومية", "text_en": "7. Trouble concentrating on things"},
                    {"id": "q8", "text_ar": "8. بطء الحركة أو الكلام أو التململ الملحوظ", "text_en": "8. Moving or speaking slowly or being restless"},
                    {"id": "q9", "text_ar": "9. أفكار حول الموت أو إيذاء النفس", "text_en": "9. Thoughts of being better off dead or self-harm"},
                ],
            },
            "GAD-7": {
                "name_ar": "مقياس القلق العام (GAD-7)",
                "name_en": "GAD-7 Anxiety Screen",
                "name": "GAD-7 Anxiety Screen — مقياس القلق العام (7 أسئلة)",
                "description_ar": "تقييم أعراض القلق خلال آخر أسبوعين (الحد الأقصى 21)",
                "description_en": "Two-week anxiety screen (Max 21)",
                "description": "تقييم أعراض القلق خلال آخر أسبوعين (الحد الأقصى 21) / Two-week anxiety screen (Max 21)",
                "scale": common_scale,
                "questions": [
                    {"id": "q1", "text_ar": "1. الشعور بالتوتر أو القلق أو الانفعال الشديد", "text_en": "1. Feeling nervous, anxious, or on edge"},
                    {"id": "q2", "text_ar": "2. عدم القدرة على إيقاف القلق أو السيطرة عليه", "text_en": "2. Not being able to stop or control worrying"},
                    {"id": "q3", "text_ar": "3. القلق المفرط بشأن أمور مختلفة", "text_en": "3. Worrying too much about different things"},
                    {"id": "q4", "text_ar": "4. صعوبة الاسترخاء", "text_en": "4. Trouble relaxing"},
                    {"id": "q5", "text_ar": "5. التململ لدرجة صعوبة الجلوس ساكناً", "text_en": "5. Being so restless that it is hard to sit still"},
                    {"id": "q6", "text_ar": "6. سهولة الانزعاج أو الاستثارة", "text_en": "6. Becoming easily annoyed or irritable"},
                    {"id": "q7", "text_ar": "7. الشعور بالخوف كأن شيئاً سيئاً قد يحدث", "text_en": "7. Feeling afraid as if something awful might happen"},
                ],
            },
        }
    }


@app.post("/api/v1/screening/evaluate")
def evaluate_screening(req: ScreeningEvalRequest):
    numeric_answers = {
        k: int(v)
        for k, v in req.answers.items()
        if k != "_lang" and not str(k).startswith("_") and str(v).lstrip("-").isdigit()
    }
    total = sum(numeric_answers.values())
    tool = (req.tool_id or "PHQ-9").upper()
    q9_score = numeric_answers.get("q9", 0) if tool == "PHQ-9" else 0
    lang = req.language if req.language in ("ar", "en") else req.answers.get("_lang", "ar")
    is_en = lang == "en"

    if tool == "GAD-7":
        max_score = 21
        if total <= 4:
            band_key = "minimal"
            level = "Minimal (0-4)" if is_en else "بسيط جداً (0-4)"
        elif total <= 9:
            band_key = "mild"
            level = "Mild (5-9)" if is_en else "خفيف (5-9)"
        elif total <= 14:
            band_key = "moderate"
            level = "Moderate (10-14)" if is_en else "متوسط (10-14)"
        else:
            band_key = "severe"
            level = "Severe (15-21)" if is_en else "شديد (15-21)"
    else:
        max_score = 27
        if total <= 4:
            band_key = "minimal"
            level = "Minimal (0-4)" if is_en else "بسيط جداً (0-4)"
        elif total <= 9:
            band_key = "mild"
            level = "Mild (5-9)" if is_en else "خفيف (5-9)"
        elif total <= 14:
            band_key = "moderate"
            level = "Moderate (10-14)" if is_en else "متوسط (10-14)"
        elif total <= 19:
            band_key = "moderately_severe"
            level = "Moderately Severe (15-19)" if is_en else "متوسط إلى شديد (15-19)"
        else:
            band_key = "severe"
            level = "Severe (20-27)" if is_en else "شديد (20-27)"

    guidance = (
        "Consider consulting a qualified mental health clinician."
        if is_en
        else "يُستحسن مراجعة مختص نفسي لتقييم النتائج بدقة."
    )
    if q9_score > 0:
        guidance = (
            "Safety Alert: Please seek immediate clinical or crisis support."
            if is_en
            else "تنبيه أمان: يرجى التواصل فوراً مع مختص أو خط مساندة."
        )

    disclaimer = (
        "Preliminary screening tool, not a clinical diagnosis."
        if is_en
        else "أداة فحص أولية وليست تشخيصاً طبياً."
    )

    return {
        "total_score": total,
        "max_score": max_score,
        "band_key": band_key,
        "band_level": level,
        "crisis_flag": q9_score > 0,
        "guidance": guidance,
        "disclaimer": disclaimer,
    }


app.mount("/", StaticFiles(directory=str(PROJECT_DIR / "demo_ui"), html=True), name="ui")
