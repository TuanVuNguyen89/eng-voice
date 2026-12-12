"""How much AI one learner may use, so one person (or a script) cannot run up the OpenAI bill.

Every AI call (a turn, a transcription, a review, an explanation, a placement rating) spends one
unit. Two limits apply, both set by environment variables (0 turns a limit off):

- AI_PER_MINUTE (default 30): a burst limit, kept in memory (the backend runs one process).
- AI_PER_DAY (default 300): a daily budget, kept in the ai_usage table so a restart does not
  reset it. Days run midnight to midnight in Vietnam (UTC+7).

Registration is also limited per IP address (REGISTER_PER_HOUR, default 60, so a whole class
on one school network can still sign up), so the daily budget cannot be multiplied by opening
new accounts.

A paid plan would raise per_day for its learners: see daily_limit().
"""

import datetime as dt
import os
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session as DBSession

from .models import AiUsage, User

PER_MINUTE = int(os.getenv("AI_PER_MINUTE", "30"))
PER_DAY = int(os.getenv("AI_PER_DAY", "300"))
REGISTER_PER_HOUR = int(os.getenv("REGISTER_PER_HOUR", "60"))
VN = dt.timezone(dt.timedelta(hours=7))

MINUTE_MESSAGE = "You're going a little fast. Take a breath and try again in a minute."
DAY_MESSAGE = "You've practised a lot today! Sao's AI needs a rest. Come back tomorrow."
REGISTER_MESSAGE = "Too many new accounts from this network. Try again later."

_recent: dict[object, deque[float]] = defaultdict(deque)


class LimitReached(HTTPException):
    """429 with X-Limit: minute | day | register, so apps can show their own translated text."""

    def __init__(self, which: str, message: str):
        super().__init__(
            429, message, headers={"X-Limit": which, "Retry-After": "60" if which == "minute" else "3600"}
        )


def today(now: dt.datetime | None = None) -> dt.date:
    return (now or dt.datetime.now(dt.UTC)).astimezone(VN).date()


def daily_limit(user: User) -> int:
    """The learner's daily AI budget. One place to give a paid plan more."""
    return PER_DAY


def _within(key: object, limit: int, window: float, now: float) -> bool:
    """Records one event for key unless `limit` already happened in the last `window` seconds."""
    if limit <= 0:
        return True
    q = _recent[key]
    while q and q[0] <= now - window:
        q.popleft()
    if len(q) >= limit:
        return False
    q.append(now)
    if len(_recent) > 50_000:  # old keys from learners who left; cheap to rebuild
        _recent.clear()
    return True


def used_today(db: DBSession, user: User) -> int:
    return db.scalar(select(AiUsage.count).where(AiUsage.user_id == user.id, AiUsage.day == today())) or 0


def spend(db: DBSession, user: User) -> None:
    """Counts one AI call for the learner, or raises LimitReached. Call it just before the AI."""
    if not _within(("ai", user.id), PER_MINUTE, 60, time.monotonic()):
        raise LimitReached("minute", MINUTE_MESSAGE)
    limit = daily_limit(user)
    if limit > 0 and used_today(db, user) >= limit:
        raise LimitReached("day", DAY_MESSAGE)
    stmt = pg_insert(AiUsage).values(user_id=user.id, day=today(), count=1)
    db.execute(
        stmt.on_conflict_do_update(index_elements=["user_id", "day"], set_={"count": AiUsage.count + 1})
    )
    db.commit()


def can_spend(db: DBSession, user: User) -> bool:
    """spend() for optional AI extras (the automatic explanation of a saved word): False instead of 429."""
    try:
        spend(db, user)
    except LimitReached:
        return False
    return True


FEEDBACK_PER_HOUR = 10


def within_feedback(user: User) -> bool:
    """A few notes an hour is plenty; more is someone pasting in a loop."""
    return _within(("feedback", user.id), FEEDBACK_PER_HOUR, 3600, time.monotonic())


def client_ip(request: Request) -> str:
    # Behind Cloudflare and two nginx hops: CF-Connecting-IP, then the proxies' headers.
    h = request.headers
    forwarded = h.get("x-forwarded-for", "").split(",")[0].strip()
    return (
        h.get("cf-connecting-ip")
        or h.get("x-real-ip")
        or forwarded
        or (request.client.host if request.client else "?")
    )


def check_register(request: Request) -> None:
    if not _within(("register", client_ip(request)), REGISTER_PER_HOUR, 3600, time.monotonic()):
        raise LimitReached("register", REGISTER_MESSAGE)
