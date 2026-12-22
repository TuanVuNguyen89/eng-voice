"""Spaced repetition for the vocabulary notebook: a small SM-2 variant.

Each item keeps ease, interval (days), reps (successful reviews in a row) and lapses.
Grading it again / hard / good / easy gives its next interval; "again" brings it back in
ten minutes, the others on a later day, from the start of that day in the learner's time zone.
Pure functions; the endpoints are in api/notebook.py.
"""

import datetime as dt

GRADES = ("again", "hard", "good", "easy")
START_EASE = 2.5
MIN_EASE = 1.3
MAX_EASE = 3.0
MAX_INTERVAL = 365  # days
RELEARN = dt.timedelta(minutes=10)


def intervals(ease: float, interval: int, reps: int) -> dict[str, int]:
    """Days until the next review for each grade (0: again, in ten minutes)."""
    if reps == 0:  # new, or forgotten last time: each grade its own day (hard 1, good 2, easy 4)
        good = 2
        hard = 1
        easy = 4
    else:
        good = 3 if reps == 1 else round(interval * ease)
        good = max(good, interval + 1)
        hard = max(1, min(good - 1, round(interval * 1.2)))
        easy = max(good + 1, round(good * 1.3))
    cap = lambda days: min(days, MAX_INTERVAL)  # noqa: E731
    return {"again": 0, "hard": cap(hard), "good": cap(good), "easy": cap(easy)}


def schedule(ease: float, interval: int, reps: int, lapses: int, grade: str) -> dict:
    """The item's new state after one review."""
    if grade not in GRADES:
        raise ValueError(f"Unknown grade: {grade}")
    days = intervals(ease, interval, reps)[grade]
    if grade == "again":
        return {"ease": max(MIN_EASE, ease - 0.2), "interval": 0, "reps": 0, "lapses": lapses + 1}
    change = {"hard": -0.15, "good": 0.0, "easy": 0.15}[grade]
    return {
        "ease": round(min(MAX_EASE, max(MIN_EASE, ease + change)), 2),
        "interval": days,
        "reps": reps + 1,
        "lapses": lapses,
    }


def due_at(interval: int, now: dt.datetime, tz_offset_min: int = 0) -> dt.datetime:
    """When the item is next due. tz_offset_min is the learner's Date.getTimezoneOffset().

    A review on a later day is due from that day's local midnight, so a word reviewed in the
    evening is ready the next morning rather than the next evening.
    """
    if interval <= 0:
        return now + RELEARN
    local = now - dt.timedelta(minutes=tz_offset_min)
    midnight = local.replace(hour=0, minute=0, second=0, microsecond=0)
    return midnight + dt.timedelta(days=interval, minutes=tz_offset_min)
