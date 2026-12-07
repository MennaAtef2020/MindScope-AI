"""Launch all 3 Flask Microservices (5001, 5002, 5003) + UI Gateway (8000):
    python start_flask_microservices.py
"""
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

PORTS = [5001, 5002, 5003, 8000]


def port_in_use(p: int) -> bool:
    with socket.socket() as s:
        return s.connect_ex(("127.0.0.1", p)) == 0


def free_port(p: int) -> None:
    if not port_in_use(p):
        return
    print(f"[!] Port {p} is busy -> stopping old process")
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
    time.sleep(0.5)


def main():
    for p in PORTS:
        free_port(p)

    procs = []
    services = [
        ("Data Handling Flask API", "flask_services/data_handling_app.py", 5001),
        ("Preprocessing Flask API", "flask_services/preprocessing_app.py", 5002),
        ("Model & RAG Flask API", "flask_services/model_app.py", 5003),
    ]

    for name, script, port in services:
        print(f"[+] Starting {name} on http://127.0.0.1:{port} ...")
        p = subprocess.Popen([sys.executable, str(ROOT / script)], cwd=str(ROOT))
        procs.append(p)

    time.sleep(2.0)
    url = "http://127.0.0.1:8000/"
    threading.Timer(2.0, lambda: webbrowser.open(url)).start()
    print(f"\n>>> All 3 Flask services active (5001, 5002, 5003). UI running at {url}\n")

    try:
        import uvicorn
        uvicorn.run("api_server:app", host="127.0.0.1", port=8000, log_level="info")
    finally:
        for p in procs:
            p.terminate()


if __name__ == "__main__":
    main()
