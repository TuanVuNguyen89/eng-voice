"""Practice content: conversation topics and role-play scenarios, loaded once from the JSON files here.

topics.json is generated from backend/tools/samples_src.py (see backend/tools/build_topics.py);
scenarios.json is edited by hand.
"""

import json
from pathlib import Path

from ..models import Session

_HERE = Path(__file__).parent

TOPICS: list[dict] = json.loads((_HERE / "topics.json").read_text(encoding="utf-8"))
TOPIC_BY_ID = {t["id"]: t for t in TOPICS}
SCENARIOS: list[dict] = json.loads((_HERE / "scenarios.json").read_text(encoding="utf-8"))
SCENARIO_BY_ID = {s["id"]: s for s in SCENARIOS}
# What the apps get of a scenario; its scripted follow-ups and opening line stay on the server.
SCENARIO_FIELDS = ("id", "name", "icon", "topic_id", "setting", "sao_role", "learner_role", "goals", "words")


def scenario_public(sc: dict) -> dict:
    return {k: sc[k] for k in SCENARIO_FIELDS}


def name_of(key: str) -> str:
    """A topic's or role-play's display name by its id; the id itself when it is unknown."""
    if key in SCENARIO_BY_ID:
        return SCENARIO_BY_ID[key]["name"]
    return TOPIC_BY_ID.get(key, {}).get("name", key)


def display_name(s: Session) -> str:
    """A role-play is named after its scenario, other conversations after their topic."""
    if s.scenario_id in SCENARIO_BY_ID:
        return SCENARIO_BY_ID[s.scenario_id]["name"]
    return TOPIC_BY_ID.get(s.topic_id, {}).get("name", s.topic_id)
