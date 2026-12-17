"""'Continue where you left off': which conversation to offer on the start screen, and its preview."""

import datetime as dt

# A conversation the learner has not touched for longer than this is no longer offered on the start
# screen (it stays in Progress, where it can still be continued).
RESUME_DAYS = 7
PREVIEW_CHARS = 120


def resume_since(now: dt.datetime) -> dt.datetime:
    """The oldest last activity a conversation can have and still be offered."""
    return now - dt.timedelta(days=RESUME_DAYS)


def preview(text: str, limit: int = PREVIEW_CHARS) -> str:
    """Sao's last line, on one line and cut at a word so the card stays short."""
    flat = " ".join((text or "").split())
    if len(flat) <= limit:
        return flat
    cut = flat[: limit - 1]
    if " " in cut:
        cut = cut[: cut.rindex(" ")]
    return cut.rstrip(" ,.;:!?-") + "…"
