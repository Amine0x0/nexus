import os
import time
import requests

API_KEY = os.environ["OPENROUTER_API_KEY"]
MODEL = os.environ.get("OPENROUTER_MODEL", "openrouter/free")
TARGET_REQUESTS = int(os.environ.get("MAX_REQUESTS", "55"))
DELAY_SECONDS = float(os.environ.get("DELAY_SECONDS", "1"))

URL = "https://openrouter.ai/api/v1/chat/completions"
HEADERS = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type": "application/json",
}

for i in range(1, TARGET_REQUESTS + 1):
    payload = {
        "model": MODEL,
        "max_tokens": 16,
        "messages": [{"role": "user", "content": "Reply with ok"}],
    }
    try:
        resp = requests.post(URL, headers=HEADERS, json=payload, timeout=20)
        rem_min = resp.headers.get("X-RateLimit-Remaining", "-")
        reset_ts = resp.headers.get("X-RateLimit-Reset", "-")
        body_preview = resp.text[:200].replace("\n", " ")
        print(f"[{i}/{TARGET_REQUESTS}] HTTP {resp.status_code} | rem={rem_min} reset={reset_ts} | {body_preview}")

        if resp.status_code == 429 and "per-day" in resp.text.lower():
            print("Daily free request cap reached.")
            break
    except Exception as exc:
        print(f"[{i}/{TARGET_REQUESTS}] Request exception: {exc}")

    time.sleep(DELAY_SECONDS)