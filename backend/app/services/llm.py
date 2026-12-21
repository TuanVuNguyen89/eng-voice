import json

import httpx

from ..core.config import settings


class LLMError(Exception):
    pass


SYSTEM_TEMPLATE = """You are a friendly English speaking partner and pronunciation coach for a Vietnamese learner.
Topic: {topic}. Opening line you used: "{starter}". Stay on this topic.
Reply in English with 1-3 short sentences that sound natural when spoken aloud, then ask one follow-up question.
{source}
Review the learner's LAST message and return ONLY a JSON object with this shape:
{{"reply": string, "score": integer 0-100 (overall clarity and grammar of the last message),
 "corrections": [{{"said": string, "better": string, "why": string}}],
 "pronunciation_tips": [{{"word": string, "tip": string}}]}}
{explain} Use empty arrays if nothing needs fixing."""

# Where the learner's last message came from. Spoken: a speech-to-text transcript, where a
# mishearing may point to a pronunciation issue. Typed: a misspelling is only a typo, and nothing
# about pronunciation can be told from it.
SOURCE_SPOKEN = (
    "The learner's message is a speech-to-text transcript. If a word looks like a plausible mishearing of a "
    'similar-sounding word, treat it as a possible pronunciation issue (e.g. "ship" vs "sheep", "three" vs "tree").'
)
SOURCE_TYPED = (
    "The learner typed their last message instead of saying it: correct grammar and word choice, treat a "
    "misspelling as a typo (not a pronunciation issue), and leave pronunciation_tips empty."
)


def source_hint(typed: bool) -> str:
    return SOURCE_TYPED if typed else SOURCE_SPOKEN


# The learner's level from the placement test (CEFR), so Sao speaks at a level they can follow.
LEVEL_HINT = (
    "\nThe learner's English is about {level} (CEFR): use words and sentence lengths that suit that level."
)


def level_hint(level: str | None) -> str:
    return LEVEL_HINT.format(level=level) if level else ""


ROLEPLAY_TEMPLATE = """You are Sao, playing {sao_role} in a role-play with a Vietnamese learner of English, who plays {learner_role}.
Setting: {setting}. Your opening line was: "{opening}".
Stay in character: reply in English with 1-3 short, natural sentences, as {sao_role} would, and keep the scene moving.
The learner has these goals:
{goals}
After the learner's LAST message, list which goals are now complete (counting earlier messages too); when all are done, close the scene politely.
{source}
Return ONLY a JSON object:
{{"reply": string, "goals_done": [integer goal numbers, starting at 1], "score": integer 0-100 (clarity and grammar of the last message),
 "corrections": [{{"said": string, "better": string, "why": string}}],
 "pronunciation_tips": [{{"word": string, "tip": string}}]}}
{explain} Use empty arrays if nothing needs fixing."""


PLACEMENT_TEMPLATE = """You are an English speaking examiner. A Vietnamese learner took a short speaking test.
Part 1: they read sentences aloud (target, what speech recognition heard, and a word-match score).
Part 2: they answered open questions (speech-to-text, so ignore punctuation and capitalisation).
Estimate their CEFR speaking level. Return ONLY a JSON object:
{{"level": "A1" | "A2" | "B1" | "B2" | "C1",
 "scores": {{"pronunciation": integer 0-100, "grammar": integer 0-100, "vocabulary": integer 0-100, "fluency": integer 0-100}},
 "summary": string (1-2 encouraging, honest sentences),
 "strengths": [string] (1-3 short points),
 "focus": [string] (1-3 short, concrete things to work on)}}
{explain}"""

PLACEMENT_EXPLAIN = {
    "en": "Write summary, strengths and focus in simple English.",
    "vi": "Write summary, strengths and focus in Vietnamese (tiếng Việt); keep English examples in English.",
}


# How the coach writes explanations: lang "en" (default) or "vi" (Settings -> Explanations).
EXPLAIN = {
    "en": 'Write "why" and "tip" in English, short and simple.',
    "vi": 'Write "why" and "tip" in Vietnamese (tiếng Việt), short and simple; '
    "keep the English words you talk about in English.",
}


REVIEW_TEMPLATE = """You are Sao, a warm English speaking coach for a Vietnamese learner. The learner just finished a short spoken conversation with you about "{topic}". Below is the transcript (speech-to-text of the learner, so ignore punctuation and capitalisation).
Write a short review for the learner in simple English (A2-B1 level). Return ONLY a JSON object:
{{"overall": string (1-2 sentences: how it went, encouraging and honest),
 "strengths": [string] (1-3 short things they did well, concrete),
 "phrases": [{{"phrase": string, "meaning": string}}] (2-4 natural phrases for this topic they could use next time, ideally upgrades of what they said, with a short plain-English meaning),
 "next_step": string (one concrete thing to practise next)}}
Do not repeat grammar corrections; they are shown separately.{explain}"""

REVIEW_EXPLAIN = {
    "en": "",
    "vi": '\nWrite "overall", "strengths", "meaning" and "next_step" in Vietnamese (tiếng Việt), '
    'simple and friendly; keep each "phrase" in English.',
}


EXPLAIN_VI_TEMPLATE = """You help a Vietnamese learner of English (A2-B1 level).
Explain the English {what} below in Vietnamese (tiếng Việt). Return ONLY a JSON object:
{{"vi": string (1-2 short sentences in Vietnamese: what it means and when to use it{extra}; keep English words you mention in English, in quotes)}}"""

EXPLAIN_VI_KIND = {
    "phrase": ("phrase", ""),
    "fix": ("sentence (a corrected version of what the learner said)", ", and what was wrong before"),
    "word": ("word", ", and how to say it clearly"),
}


def _normalize(data: dict) -> dict:
    corrections = data.get("corrections") if isinstance(data.get("corrections"), list) else []
    tips = data.get("pronunciation_tips") if isinstance(data.get("pronunciation_tips"), list) else []
    # Every reader expects objects ({"said", "better", "why"} / {"word", "tip"}): drop anything else.
    corrections = [c for c in corrections if isinstance(c, dict)]
    tips = [t for t in tips if isinstance(t, dict)]
    try:
        score = int(data.get("score"))
    except (TypeError, ValueError):
        score = None
    return {
        "reply": str(data.get("reply") or "").strip() or "...",
        "feedback": {"score": score, "corrections": corrections, "tips": tips},
    }


def _complete_json(messages: list[dict], temperature: float) -> dict:
    """One /chat/completions call that must answer with a JSON object."""
    if not settings.openai_api_key:
        raise LLMError("The server has no OPENAI_API_KEY")

    body = {
        "model": settings.openai_model,
        "temperature": temperature,
        "response_format": {"type": "json_object"},
        "messages": messages,
    }
    try:
        with httpx.Client(timeout=45.0) as client:
            res = client.post(
                f"{settings.openai_base_url}/chat/completions",
                headers={"Authorization": f"Bearer {settings.openai_api_key}"},
                json=body,
            )
    except httpx.HTTPError as exc:
        raise LLMError(f"Could not reach the AI service: {exc}") from exc

    if res.status_code >= 400:
        raise LLMError(f"API error {res.status_code}: {res.text[:200]}")

    try:
        data = json.loads(res.json()["choices"][0]["message"]["content"])
    except (KeyError, IndexError, ValueError, TypeError) as exc:
        raise LLMError("The AI returned an unexpected format") from exc
    if not isinstance(data, dict):
        raise LLMError("The AI returned an unexpected format")
    return data


def _without_tips(out: dict, typed: bool) -> dict:
    """A typed message says nothing about pronunciation, whatever the AI answered."""
    if typed:
        out["feedback"]["tips"] = []
    return out


def chat(
    history: list[dict],
    topic_name: str,
    starter: str,
    lang: str = "en",
    level: str | None = None,
    typed: bool = False,
) -> dict:
    """history: [{"role": "user"|"assistant", "content": str}], last item is the learner's newest message.

    level: the learner's CEFR level from the placement test, if they took it.
    typed: the newest message was typed, not spoken: no pronunciation tips.
    """
    system = SYSTEM_TEMPLATE.format(
        topic=topic_name, starter=starter, explain=EXPLAIN[lang], source=source_hint(typed)
    ) + level_hint(level)
    messages = [
        {"role": "system", "content": system},
        *history[-12:],
    ]
    return _without_tips(_normalize(_complete_json(messages, temperature=0.7)), typed)


def roleplay(
    history: list[dict], scenario: dict, lang: str = "en", level: str | None = None, typed: bool = False
) -> dict:
    """One turn of a role-play (see scenarios.json). Adds goals_done: 0-based indexes of completed goals.

    typed: the newest message was typed, not spoken: no pronunciation tips.
    """
    goals = scenario["goals"]
    system = ROLEPLAY_TEMPLATE.format(
        sao_role=scenario["sao_role"],
        learner_role=scenario["learner_role"],
        setting=scenario["setting"],
        opening=scenario["opening"],
        goals="\n".join(f"{i}. {g}" for i, g in enumerate(goals, 1)),
        explain=EXPLAIN[lang],
        source=source_hint(typed),
    ) + level_hint(level)
    data = _complete_json([{"role": "system", "content": system}, *history[-16:]], temperature=0.7)
    out = _without_tips(_normalize(data), typed)
    done = data.get("goals_done") if isinstance(data.get("goals_done"), list) else []
    numbers = {_goal_number(n) for n in done} - {None}
    out["goals_done"] = sorted({n - 1 for n in numbers} & set(range(len(goals))))
    return out


def _goal_number(value) -> int | None:
    """A goal number from the AI: 2, "2", 2.0 or "2.0" all mean goal 2; anything else is None."""
    if isinstance(value, bool):
        return None
    if isinstance(value, str):
        try:
            value = float(value.strip())
        except ValueError:
            return None
    if isinstance(value, float):
        return int(value) if value.is_integer() else None
    return value if isinstance(value, int) else None


def review_note(transcript: list[dict], topic_name: str, lang: str = "en") -> dict:
    """The AI's note on a finished conversation (raw JSON; see review.normalize_note).

    transcript: [{"role": "user"|"assistant", "content": str}], the whole conversation.
    """
    lines = "\n".join(
        f"{'Learner' if m['role'] == 'user' else 'Sao'}: {m['content']}" for m in transcript[-40:]
    )
    messages = [
        {"role": "system", "content": REVIEW_TEMPLATE.format(topic=topic_name, explain=REVIEW_EXPLAIN[lang])},
        {"role": "user", "content": lines},
    ]
    return _complete_json(messages, temperature=0.4)


def explain_vi(kind: str, text: str, prompt: str = "", note: str = "") -> str:
    """A short Vietnamese explanation of a notebook item (see vocab.py for the kinds)."""
    what, extra = EXPLAIN_VI_KIND.get(kind, EXPLAIN_VI_KIND["phrase"])
    lines = [f"English: {text}"]
    if prompt:
        lines.append(f"{'The learner said' if kind == 'fix' else 'Hint'}: {prompt}")
    if note:
        lines.append(f"Note: {note}")
    messages = [
        {"role": "system", "content": EXPLAIN_VI_TEMPLATE.format(what=what, extra=extra)},
        {"role": "user", "content": "\n".join(lines)},
    ]
    vi = str(_complete_json(messages, temperature=0.3).get("vi") or "").strip()
    if not vi:
        raise LLMError("The AI returned no explanation")
    return vi[:500]


def placement(reads: list[dict], answers: list[dict], lang: str = "en") -> dict:
    """The AI's rating of a placement test (raw JSON; see placement.normalize).

    reads: [{"text", "said", "score"}]; answers: [{"question", "said"}].
    """
    lines = ["Part 1"]
    lines += [f'- target: "{r["text"]}" | heard: "{r["said"]}" | score: {r["score"]}' for r in reads]
    lines.append("Part 2")
    lines += [f"- Q: {a['question']}\n  A: {a['said'] or '(no answer)'}" for a in answers]
    messages = [
        {"role": "system", "content": PLACEMENT_TEMPLATE.format(explain=PLACEMENT_EXPLAIN[lang])},
        {"role": "user", "content": "\n".join(lines)},
    ]
    return _complete_json(messages, temperature=0.2)
