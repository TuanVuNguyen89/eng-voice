"""Regenerate backend/app/content/topics.json from backend/tools/samples_src.py.

Edit SAMPLES / STARTERS in samples_src.py, then run from the repo root:
    python backend/tools/build_topics.py
"""

import json
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
sys.path.insert(0, str(TOOLS))

import samples_src as src  # noqa: E402

path = TOOLS.parent / "app" / "content" / "topics.json"
topics = json.loads(path.read_text(encoding="utf-8"))

ids = {t["id"] for t in topics}
assert ids == set(src.SAMPLES) == set(src.STARTERS), "topic ids differ between topics.json and samples_src.py"

for t in topics:
    t["samples"] = [{"level": lv, "focus": f, "text": x} for lv, f, x in src.SAMPLES[t["id"]]]
    t["starters"] = src.STARTERS[t["id"]]
    t["starter"] = t["starters"][0]

# write bytes so Windows does not turn \n into \r\n
path.write_bytes((json.dumps(topics, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))
print(f"wrote {path} ({len(topics)} topics)")
