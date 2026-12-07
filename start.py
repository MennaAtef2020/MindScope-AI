"""One-command launcher:  python start.py
 - installs missing packages, checks MongoDB, seeds it if empty
 - frees the port if an OLD server is still running on it
 - starts THIS project's server and opens the browser
"""
import importlib
import os
import socket
import subprocess
import sys
import threading
import time
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
sys.path.insert(0, str(ROOT))
PORT = int(os.getenv("PORT", "8000"))

REQUIRED = {"fastapi": "fastapi", "uvicorn": "uvicorn[standard]", "pydantic": "pydantic",
            "sklearn": "scikit-learn", "numpy": "numpy", "pymongo": "pymongo",
            "requests": "requests", "bs4": "beautifulsoup4"}
OPTIONAL = {"torch": "torch"}  # heavy; BiLSTM is skipped (reported honestly) if absent


def ensure(pkgs, required=True):
    for mod, pip_name in pkgs.items():
        try:
            importlib.import_module(mod)
        except ImportError:
            print(f"... installing {pip_name}")
            r = subprocess.call([sys.executable, "-m", "pip", "install", pip_name, "-q"])
            if r != 0 and required:
                sys.exit(f"[X] could not install {pip_name}")


def port_in_use(p):
    with socket.socket() as s:
        return s.connect_ex(("127.0.0.1", p)) == 0


def free_port(p):
    """Kill whatever old process holds the port (this is why an OLD project kept opening)."""
    if not port_in_use(p):
        return
    print(f"[!] Port {p} is busy (probably an old project still running) -> stopping it")
    try:
        if os.name == "nt":
            out = subprocess.check_output(f"netstat -ano | findstr :{p}", shell=True, text=True)
            pids = {ln.split()[-1] for ln in out.splitlines() if "LISTENING" in ln}
            for pid in pids:
                subprocess.call(f"taskkill /F /PID {pid}", shell=True)
        else:
            subprocess.call(f"fuser -k {p}/tcp", shell=True)
    except Exception:
        pass
    time.sleep(1)


def main():
    print(f"Project folder: {ROOT}")
    ensure(REQUIRED)
    ensure(OPTIONAL, required=False)
    from src.db.mongo_store import store
    if store.connected:
        print(f"[OK] MongoDB connected ({store.db_name})")
        if store.db["conditions"].count_documents({}) == 0 or store.db["models"].count_documents({}) == 0:
            print("... MongoDB is empty -> seeding data + models")
            subprocess.call([sys.executable, str(ROOT / "scripts" / "seed_mongo.py")])
    else:
        print(f"[!] MongoDB OFF -> using JSON fallback ({store.error})")
    free_port(PORT)
    url = f"http://127.0.0.1:{PORT}/"
    threading.Timer(2.5, lambda: webbrowser.open(url)).start()
    print(f"\n>>> Open {url}   (Ctrl+C to stop)\n")
    import uvicorn
    uvicorn.run("api_server:app", host="127.0.0.1", port=PORT, log_level="info")


if __name__ == "__main__":
    main()
