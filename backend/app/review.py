"""The review shown when a learner finishes a conversation.

Two parts: facts counted from the stored turns and their feedback (always available), and a
short coach's note written by the AI (overall comment, strengths, useful phrases, next step).
Pure functions here; the AI call is llm.review().
"""

import re

from .progress import average, turn_score

MAX_CORRECTIONS = 5
MAX_TIPS = 5
WORD = re.compile(r"[A-Za-z']+")


def collect(turns: list[tuple[str, dict | None]]) -> dict:
    """turns: (text, feedback) for each learner turn, oldest first."""
    scores = [s for s in (turn_score(fb) for _, fb in turns) if s is not None]
    corrections, tips = [], []
    seen_said, seen_word = set(), set()
    for _, fb in turns:
        if not isinstance(fb, dict):
            continue
        for c in fb.get("corrections") or []:
            if not isinstance(c, dict):
                continue
            said, better = str(c.get("said") or "").strip(), str(c.get("better") or "").strip()
            if said and better and said.lower() not in seen_said:
                seen_said.add(said.lower())
                corrections.append({"said": said, "better": better, "why": str(c.get("why") or "")})
        for t in fb.get("tips") or []:
            if not isinstance(t, dict):
                continue
            word = str(t.get("word") or "").strip()
            if word and word.lower() not in seen_word:
                seen_word.add(word.lower())
                tips.append({"word": word, "tip": str(t.get("tip") or "")})
    return {
        "turns": len(turns),
        "words": sum(len(WORD.findall(text)) for text, _ in turns),
        "avg_score": average(scores),
        "corrections": corrections[:MAX_CORRECTIONS],
        "tips": tips[:MAX_TIPS],
    }


NEXT_STEPS = {
    "en": {
        "corrections": (
            "Say each corrected sentence out loud three times, then use it in your next conversation."
        ),
        "tips": "Practise the words in the pronunciation tips: listen, then repeat them slowly.",
        "short": "Next time, try to answer at least three of Sao's questions.",
        "more": "Try a new topic, or give longer answers with a reason: 'I like it because...'.",
    },
    "vi": {
        "corrections": "Đọc to mỗi câu đã sửa ba lần, rồi dùng lại trong lần trò chuyện tới.",
        "tips": "Luyện các từ trong phần mẹo phát âm: nghe mẫu, rồi nhắc lại thật chậm.",
        "short": "Lần sau, hãy cố trả lời ít nhất ba câu hỏi của Sao.",
        "more": "Thử một chủ đề mới, hoặc trả lời dài hơn kèm lý do: 'I like it because...'.",
    },
}


def fallback_note(stats: dict, lang: str = "en") -> dict:
    """The coach's note when the AI is not available: plain advice from the numbers."""
    steps = NEXT_STEPS.get(lang, NEXT_STEPS["en"])
    if stats["corrections"]:
        step = steps["corrections"]
    elif stats["tips"]:
        step = steps["tips"]
    elif stats["turns"] < 3:
        step = steps["short"]
    else:
        step = steps["more"]
    return {"overall": "", "strengths": [], "phrases": [], "next_step": step}


def _texts(items, limit: int) -> list[str]:
    if not isinstance(items, list):
        return []
    return [str(x).strip() for x in items if isinstance(x, (str, int, float)) and str(x).strip()][:limit]


def normalize_note(data: dict) -> dict:
    """Keeps only the expected fields of the AI's note, with safe types."""
    phrases = []
    for p in data.get("phrases") if isinstance(data.get("phrases"), list) else []:
        phrase = str(p.get("phrase") or "").strip() if isinstance(p, dict) else ""
        if phrase:
            phrases.append({"phrase": phrase, "meaning": str(p.get("meaning") or "").strip()})
    return {
        "overall": str(data.get("overall") or "").strip(),
        "strengths": _texts(data.get("strengths"), 3),
        "phrases": phrases[:5],
        "next_step": str(data.get("next_step") or "").strip(),
    }


def build(stats: dict, note: dict | None, lang: str = "en") -> dict:
    """The review sent to the client. ai: whether the note was written by the AI; lang: its language."""
    if note is None:
        return {**stats, **fallback_note(stats, lang), "ai": False, "lang": lang}
    if not note["next_step"]:
        note = {**note, "next_step": fallback_note(stats, lang)["next_step"]}
    return {**stats, **note, "ai": True, "lang": lang}
