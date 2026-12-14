"""The placement test: a short speaking test that estimates the learner's CEFR level.

Part 1, four sentences to read aloud (A1 to B2), scored by word match.
Part 2, three open questions, rated by the AI. Without the AI, a rough level comes from the
reading scores and how much the learner said. Pure functions; the endpoints are in api/placement.py.
"""

import difflib
import re

LEVELS = ("A1", "A2", "B1", "B2", "C1")

# Practice difficulty (1 easy, 2 medium, 3 hard) that suits each level.
PRACTICE_LEVEL = {"A1": 1, "A2": 1, "B1": 2, "B2": 3, "C1": 3}

READS = [
    {"id": "r1", "level": "A1", "text": "My name is Lan and I live in a small house."},
    {
        "id": "r2",
        "level": "A2",
        "text": "Last weekend I visited my grandparents and we cooked dinner together.",
    },
    {
        "id": "r3",
        "level": "B1",
        "text": "Although the weather was terrible, we decided to walk through the old part of the city.",
    },
    {
        "id": "r4",
        "level": "B2",
        "text": "If I had known how crowded the festival would be, I would have booked tickets earlier.",
    },
]

QUESTIONS = [
    {"id": "q1", "text": "Tell me about yourself: where you live and what you do every day."},
    {"id": "q2", "text": "Describe the best trip or holiday you have ever had. What made it special?"},
    {"id": "q3", "text": "Some people say children should not use smartphones. Do you agree? Why?"},
]

WORD = re.compile(r"[a-z']+")
READ_PASS = 85  # a reading score that counts as managed at that sentence's level

FOCUS_EN = {
    "pronunciation": "Read short sentences aloud in Practice and listen to the model first.",
    "fluency": "Answer with two or three sentences, and give a reason: 'because...'.",
}
FOCUS_VI = {
    "pronunciation": "Đọc to các câu ngắn ở Practice, nghe câu mẫu trước khi đọc.",
    "fluency": "Trả lời bằng hai, ba câu và nêu lý do: 'because...'.",
}
SUMMARY = {
    "en": "Here is a first estimate from your reading and answers.",
    "vi": "Đây là ước lượng ban đầu dựa trên phần đọc và câu trả lời của bạn.",
}


def words(text: str) -> list[str]:
    return WORD.findall(text.lower())


def read_score(target: str, said: str) -> int:
    """How much of the target sentence was heard, 0-100 (matching words in order)."""
    want, got = words(target), words(said)
    if not want:
        return 0
    matched = sum(
        b.size for b in difflib.SequenceMatcher(a=want, b=got, autojunk=False).get_matching_blocks()
    )
    return round(100 * matched / len(want))


def score_reads(said_by_id: dict[str, str]) -> list[dict]:
    return [
        {
            **r,
            "said": said_by_id.get(r["id"], ""),
            "score": read_score(r["text"], said_by_id.get(r["id"], "")),
        }
        for r in READS
    ]


def collect_answers(said_by_id: dict[str, str]) -> list[dict]:
    return [{"id": q["id"], "question": q["text"], "said": said_by_id.get(q["id"], "")} for q in QUESTIONS]


def fallback(reads: list[dict], answers: list[dict], lang: str = "en") -> dict:
    """A rough rating without the AI: the hardest sentence read well, nudged by answer length."""
    index = 0
    for r in reads:  # easiest first
        if r["score"] >= READ_PASS:
            index = LEVELS.index(r["level"])
        else:
            break
    avg_words = sum(len(words(a["said"])) for a in answers) / max(1, len(answers))
    if avg_words >= 25:
        index += 1
    elif avg_words < 5:
        index -= 1
    level = LEVELS[max(0, min(index, LEVELS.index("B2")))]
    pronunciation = round(sum(r["score"] for r in reads) / max(1, len(reads)))
    fluency = min(100, round(avg_words * 4))
    focus_text = FOCUS_VI if lang == "vi" else FOCUS_EN
    focus = [focus_text[k] for k, v in (("pronunciation", pronunciation), ("fluency", fluency)) if v < 80]
    return {
        "level": level,
        "scores": {"pronunciation": pronunciation, "grammar": None, "vocabulary": None, "fluency": fluency},
        "summary": SUMMARY.get(lang, SUMMARY["en"]),
        "strengths": [],
        "focus": focus,
    }


def _score(value) -> int | None:
    try:
        return max(0, min(100, int(value)))
    except (TypeError, ValueError):
        return None


def _texts(items, limit: int) -> list[str]:
    if not isinstance(items, list):
        return []
    return [str(x).strip() for x in items if isinstance(x, str) and x.strip()][:limit]


def normalize(data: dict, rough: dict) -> dict:
    """Keeps the AI's rating where it is valid, and the rough rating where it is not."""
    level = str(data.get("level") or "").strip().upper()
    raw = data.get("scores") if isinstance(data.get("scores"), dict) else {}
    scores = {k: _score(raw.get(k)) for k in ("pronunciation", "grammar", "vocabulary", "fluency")}
    for k, v in scores.items():
        if v is None:
            scores[k] = rough["scores"][k]
    return {
        "level": level if level in LEVELS else rough["level"],
        "scores": scores,
        "summary": str(data.get("summary") or "").strip() or rough["summary"],
        "strengths": _texts(data.get("strengths"), 3),
        "focus": _texts(data.get("focus"), 3) or rough["focus"],
    }


def keeps_earlier(ai: bool, earlier: dict | None) -> bool:
    """A rough estimate (the AI rating failed) does not replace an earlier AI-rated result:
    the learner keeps that level until a test the AI can rate."""
    return not ai and bool(earlier and earlier.get("ai"))


def build(rating: dict, ai: bool, lang: str) -> dict:
    return {**rating, "practice_level": PRACTICE_LEVEL[rating["level"]], "ai": ai, "lang": lang}
