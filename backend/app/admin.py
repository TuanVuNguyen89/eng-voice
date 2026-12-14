"""The admin API, for the Admin Hub console (a separate project that keeps this token secret).

Every route needs "Authorization: Bearer <ADMIN_API_TOKEN>"; without the setting the whole API
answers 404, as if it did not exist. Wrong tokens count like wrong passwords (per IP).

Privacy: the console sees counts, plans, devices and the feedback learners chose to send. It
never sees what learners said or typed in conversations, their recordings or their notebook.
Every change (a plan, signing a learner out, handling feedback) is written to admin_actions.
"""

import hmac
import json
import time
from pathlib import Path
from types import SimpleNamespace

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from sqlalchemy import text
from sqlalchemy.orm import Session as DBSession

from . import auth, limits
from .config import settings
from .models import Feedback

MIN_TOKEN_LEN = 32
VN_DAY = "(({col}) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date"
_names: dict[str, str] = {}


def _name(key: str) -> str:
    """A topic's or role-play's display name, from the same files the app uses."""
    if not _names:
        here = Path(__file__).parent
        for file in ("topics.json", "scenarios.json"):
            for item in json.loads((here / file).read_text(encoding="utf-8")):
                _names[item["id"]] = item["name"]
    return _names.get(key, key)


def vn_day(col: str) -> str:
    return VN_DAY.format(col=col)


# ----- the token -----


def require_admin(request: Request, authorization: str | None = Header(default=None)) -> None:
    token = settings.admin_api_token
    if len(token) < MIN_TOKEN_LEN:  # unset, or too short to be safe: no admin API at all
        raise HTTPException(404, "Not Found")
    key = f"admin-ip:{limits.client_ip(request)}"
    now = time.monotonic()
    q = auth._failures[key]
    while q and q[0] <= now - auth.LOGIN_WINDOW:
        q.popleft()
    if len(q) >= auth.LOGIN_FAILURES:
        raise limits.LimitReached("login", auth.LOGIN_MESSAGE)
    given = authorization[7:].strip() if authorization and authorization.lower().startswith("bearer ") else ""
    if not given or not hmac.compare_digest(given.encode(), token.encode()):
        q.append(now)
        raise HTTPException(401, "Wrong admin token")


router = APIRouter(prefix="/api/admin", dependencies=[Depends(require_admin)])

PREMIUM_NOW = "(u.plan = 'premium' AND (u.plan_until IS NULL OR u.plan_until > now()))"
# Learner turns (what "active" and "turns" count): messages the learner sent.
TURNS = "messages m JOIN sessions s ON s.id = m.session_id WHERE m.role = 'user'"


def _rows(db: DBSession, sql: str, **params) -> list[dict]:
    return [dict(r._mapping) for r in db.execute(text(sql), params)]


def _one(db: DBSession, sql: str, **params):
    return db.execute(text(sql), params).scalar() or 0


def _plan(row) -> str:
    return limits.plan_of(SimpleNamespace(plan=row["plan"], plan_until=row["plan_until"]))


def _iso(value):
    return value.isoformat() if value else None


def _feedback_out(f: Feedback, username: str | None) -> dict:
    return {
        "id": str(f.id),
        "user_id": str(f.user_id),
        "username": username,
        "kind": f.kind,
        "message": f.message,
        "app": f.app,
        "status": f.status,
        "admin_note": f.admin_note,
        "created_at": _iso(f.created_at),
        "handled_at": _iso(f.handled_at),
    }
