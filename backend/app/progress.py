"""Learning progress from a user's own turns: practice streak, turns per day, average score.

Pure functions over (created_at, feedback) pairs, so they can be tested without a database.
"""

import datetime as dt
from collections.abc import Iterable


def turn_score(feedback) -> float | None:
    """The 0-100 score the model gave a turn, or None when there is none."""
    if not isinstance(feedback, dict):
        return None
    score = feedback.get("score")
    if isinstance(score, bool) or not isinstance(score, (int, float)):
        return None
    return float(score) if 0 <= score <= 100 else None


def average(values: list[float]) -> float | None:
    return round(sum(values) / len(values)) if values else None


def summarize(
    turns: Iterable[tuple[dt.datetime, dict | None]],
    tz_offset_min: int = 0,
    today: dt.date | None = None,
    days: int = 14,
) -> dict:
    """Summarize turns in the learner's local time.

    tz_offset_min follows JavaScript's Date.getTimezoneOffset(): minutes *behind* UTC
    (Vietnam, UTC+7, is -420).
    """
    shift = dt.timedelta(minutes=tz_offset_min)
    if today is None:
        today = (dt.datetime.now(dt.timezone.utc) - shift).date()

    per_day: dict[dt.date, list] = {}
    total = 0
    for created_at, feedback in turns:
        if created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=dt.timezone.utc)
        local_day = (created_at.astimezone(dt.timezone.utc) - shift).date()
        bucket = per_day.setdefault(local_day, [0, []])
        bucket[0] += 1
        score = turn_score(feedback)
        if score is not None:
            bucket[1].append(score)
        total += 1

    # A streak stays alive until the end of today: count back from today, or from yesterday
    # if the learner has not practised yet today.
    streak = 0
    day = today if today in per_day else today - dt.timedelta(days=1)
    while day in per_day:
        streak += 1
        day -= dt.timedelta(days=1)

    window = [today - dt.timedelta(days=i) for i in range(days - 1, -1, -1)]
    week_scores = [s for d in window[-7:] for s in per_day.get(d, [0, []])[1]]

    return {
        "days": [
            {
                "date": d.isoformat(),
                "turns": per_day.get(d, [0, []])[0],
                "avg_score": average(per_day.get(d, [0, []])[1]),
            }
            for d in window
        ],
        "streak": streak,
        "today_turns": per_day.get(today, [0, []])[0],
        "total_turns": total,
        "avg_score_7d": average(week_scores),
    }
