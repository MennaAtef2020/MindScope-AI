import os
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional

try:
    import requests
    from bs4 import BeautifulSoup
    SCRAPE_DEPS_AVAILABLE = True
except Exception:
    SCRAPE_DEPS_AVAILABLE = False

try:
    from pymongo import MongoClient
    PYMONGO_AVAILABLE = True
except Exception:
    PYMONGO_AVAILABLE = False


class MongoAndScraperService:
    """
    Supports:
    1. Scraping NHS Inform A-Z index & condition pages (with safe fallback records)
    2. Storing conditions & trained model metadata/artifacts in MongoDB (with in-memory fallback)
    """

    NHS_AZ_URL = "https://www.nhsinform.scot/illnesses-and-conditions/a-to-z/"

    def __init__(self) -> None:
        self.mongo_uri = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
        self.db_name = os.getenv("MONGODB_DB", "mindscope_medical_ai")
        self._memory_conditions: List[Dict[str, Any]] = []
        self._memory_models: List[Dict[str, Any]] = []
        self._db = None
        self._connect_mongo()

    def _connect_mongo(self) -> None:
        if not PYMONGO_AVAILABLE:
            self._db = None
            return
        try:
            client = MongoClient(self.mongo_uri, serverSelectionTimeoutMS=1500)
            client.admin.command("ping")
            self._db = client[self.db_name]
        except Exception:
            self._db = None

    @property
    def mongo_connected(self) -> bool:
        return self._db is not None

    def scrape_nhs_conditions(self, limit: int = 10) -> Dict[str, Any]:
        scraped_items: List[Dict[str, Any]] = []
        source_mode = "fallback_structured"

        if SCRAPE_DEPS_AVAILABLE:
            try:
                resp = requests.get(self.NHS_AZ_URL, timeout=8, headers={"User-Agent": "Mozilla/5.0"})
                if resp.status_code == 200:
                    soup = BeautifulSoup(resp.text, "html.parser")
                    links = soup.select("a[href*='/illnesses-and-conditions/']")
                    seen_hrefs = set()
                    for a in links:
                        href = a.get("href", "")
                        title = " ".join(a.get_text().split()).strip()
                        if not title or len(title) < 3 or href in seen_hrefs:
                            continue
                        if "/a-to-z/" in href:
                            continue
                        seen_hrefs.add(href)
                        full_url = href if href.startswith("http") else f"https://www.nhsinform.scot{href}"
                        scraped_items.append({
                            "condition": title,
                            "url": full_url,
                            "symptoms": [],
                            "causes": [],
                            "warnings": ["Seek urgent medical attention if severe or worsening symptoms occur."],
                            "recommendations": ["Consult a healthcare professional for tailored advice."],
                            "source": "NHS Inform A-Z",
                            "scraped_at": datetime.now(timezone.utc).isoformat(),
                        })
                        if len(scraped_items) >= limit:
                            break
                    if scraped_items:
                        source_mode = "live_nhs_scrape"
            except Exception:
                scraped_items = []

        if not scraped_items:
            sample_conditions = [
                ("Anxiety", ["Excessive worry", "Restlessness", "Palpitations"], ["Stress", "Genetics"], ["Chest pain or severe distress"], ["CBT, breathing exercises, medical review"]),
                ("Depression", ["Persistent low mood", "Loss of interest", "Fatigue"], ["Life events", "Neurochemical factors"], ["Thoughts of self-harm"], ["Psychotherapy, support network, clinical care"]),
                ("Insomnia", ["Difficulty falling asleep", "Waking early", "Daytime tiredness"], ["Stress", "Irregular sleep schedule"], ["Severe daytime impairment"], ["Sleep hygiene, CBT-I"]),
            ]
            for cond, syms, causes, warns, recs in sample_conditions[:limit]:
                scraped_items.append({
                    "condition": cond,
                    "url": self.NHS_AZ_URL,
                    "symptoms": syms,
                    "causes": causes,
                    "warnings": warns,
                    "recommendations": recs,
                    "source": "NHS Inform Fallback Sample",
                    "scraped_at": datetime.now(timezone.utc).isoformat(),
                })

        if self._db is not None:
            try:
                self._db["conditions"].insert_many(scraped_items)
            except Exception:
                self._memory_conditions.extend(scraped_items)
        else:
            self._memory_conditions.extend(scraped_items)

        return {
            "mode": source_mode,
            "mongo_connected": self.mongo_connected,
            "inserted_count": len(scraped_items),
            "conditions": scraped_items,
        }

    def save_model_metadata(
        self,
        name: str,
        model_type: str,
        labels: List[str],
        metrics: Dict[str, Any],
    ) -> Dict[str, Any]:
        doc = {
            "name": name,
            "type": model_type,
            "gridfs_id": f"gridfs_sim_{name}_{int(datetime.now(timezone.utc).timestamp())}",
            "labels": labels,
            "metrics": metrics,
            "created": datetime.now(timezone.utc).isoformat(),
        }
        if self._db is not None:
            try:
                res = self._db["models"].insert_one(doc)
                doc["_id"] = str(res.inserted_id)
            except Exception:
                self._memory_models.append(doc)
        else:
            self._memory_models.append(doc)
        return doc


mongo_scraper_service = MongoAndScraperService()
