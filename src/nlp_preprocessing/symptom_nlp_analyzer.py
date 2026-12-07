import re
from typing import List, Dict, Any, Tuple
from src.rag_llm.tfidf_retriever import knowledge_service

SYMPTOM_LEXICON: List[Dict[str, Any]] = [
    {
        "key": "sleep_disturbance",
        "label_en": "Sleep disturbance / insomnia",
        "label_ar": "اضطراب النوم أو الأرق",
        "patterns": [r"sleep", r"insomnia", r"نوم", r"أرق"],
        "icd_codes": ["6A70", "6A71", "6B00", "6B40"],
        "diff_note": "Sleep problems appear across mood, anxiety, and trauma conditions."
    },
    {
        "key": "low_mood_anhedonia",
        "label_en": "Low mood / loss of interest",
        "label_ar": "انخفاض المزاج أو فقدان الشغف",
        "patterns": [r"depress", r"sad", r"hopeless", r"اكتئاب", r"حزن", r"يأس"],
        "icd_codes": ["6A70", "6A71", "6A72", "6B43"],
        "diff_note": "Low mood can reflect depressive episodes or adjustment stress."
    },
    {
        "key": "worry_anxiety",
        "label_en": "Excessive worry / anxiety",
        "label_ar": "القلق الزائد أو التوتر",
        "patterns": [r"anxi", r"worry", r"nervous", r"قلق", r"توتر", r"خوف"],
        "icd_codes": ["6B00", "6B01", "6B04", "6A73"],
        "diff_note": "Worry and tension are central to GAD, panic, and social anxiety."
    },
    {
        "key": "fatigue_energy",
        "label_en": "Fatigue / low energy",
        "label_ar": "التعب المستمر أو انخفاض الطاقة",
        "patterns": [r"fatigue", r"tired", r"exhaust", r"energy", r"تعب", r"إرهاق", r"ارهاق", r"خمول"],
        "icd_codes": ["6A70", "6A71", "6B00", "6C20"],
        "diff_note": "Persistent fatigue occurs across depressive, anxiety, and somatic conditions."
    },
    {
        "key": "panic_autonomic",
        "label_en": "Panic attacks / palpitations",
        "label_ar": "نوبات هلع أو خفقان وتسارع ضربات القلب",
        "patterns": [r"panic", r"palpit", r"heart", r"breath", r"هلع", r"خفقان", r"ضيق تنفس"],
        "icd_codes": ["6B01", "6B02", "6B00"],
        "diff_note": "Sudden autonomic surges characterize panic disorder and acute anxiety."
    },
    {
        "key": "concentration_focus",
        "label_en": "Difficulty concentrating",
        "label_ar": "صعوبة التركيز أو تشتت الانتباه",
        "patterns": [r"concentrat", r"focus", r"attention", r"تركيز", r"تشتت", r"انتباه"],
        "icd_codes": ["6A05", "6A70", "6B00", "6B40"],
        "diff_note": "Concentration deficits span ADHD, mood disorders, and trauma responses."
    },
    {
        "key": "trauma_intrusions",
        "label_en": "Intrusive memories / hypervigilance",
        "label_ar": "ذكريات اقتحامية أو فرط اليقظة",
        "patterns": [r"trauma", r"flashback", r"nightmare", r"صدمة", r"كوابيس", r"استرجاع"],
        "icd_codes": ["6B40", "6B41", "6B43"],
        "diff_note": "Re-experiencing and hyperarousal suggest PTSD or stress-related conditions."
    },
    {
        "key": "obsessive_compulsive",
        "label_en": "Obsessive thoughts / compulsive behaviors",
        "label_ar": "أفكار وسواسية أو سلوكيات قهرية",
        "patterns": [r"obsess", r"compuls", r"ritual", r"وسواس", r"قهري", r"طقوس"],
        "icd_codes": ["6B20", "6B21", "6B23"],
        "diff_note": "Intrusive thoughts with neutralizing rituals characterize OCD-spectrum disorders."
    },
]


def analyze_symptoms_pipeline(text: str) -> Dict[str, Any]:
    extracted = []
    for entry in SYMPTOM_LEXICON:
        for pat in entry["patterns"]:
            m = re.search(pat, text, flags=re.IGNORECASE)
            if m:
                extracted.append({
                    "symptom_key": entry["key"],
                    "label_en": entry["label_en"],
                    "label_ar": entry["label_ar"],
                    "evidence": m.group(0),
                })
                break
    return {"extracted_symptoms": extracted, "total_disorders_indexed": len(knowledge_service.disorders)}
