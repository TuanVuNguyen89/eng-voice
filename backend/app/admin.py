"""The admin API, for the Admin Hub console (a separate project that keeps this token secret).

Every route needs "Authorization: Bearer <ADMIN_API_TOKEN>"; without the setting the whole API
answers 404, as if it did not exist. Wrong tokens count like wrong passwords (per IP).

Privacy: the console sees counts, plans, devices and the feedback learners chose to send. It
never sees what learners said or typed in conversations, their recordings or their notebook.
Every change (a plan, signing a learner out, handling feedback) is written to admin_actions.
"""

import datetime as dt
import hmac
import json
import time
import uuid
from pathlib import Path
from types import SimpleNamespace
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session as DBSession

from . import auth, limits, observability
from .config import settings
from .db import get_db
from .models import AdminAction, AuthSession, Feedback, User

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


# ----- overview -----


@router.get("/overview")
def overview(db: DBSession = Depends(get_db)):
    today = limits.today()
    start = today - dt.timedelta(days=29)
    p = {"today": today, "start": start}
    act = f"SELECT DISTINCT s.user_id, {vn_day('m.created_at')} AS d FROM {TURNS}"

    def active(days: int) -> int:
        return _one(
            db,
            f"SELECT count(DISTINCT user_id) FROM ({act}) a WHERE d > :today - :n",
            today=today,
            n=days,
        )

    users = {
        "total": _one(db, "SELECT count(*) FROM users"),
        "new_7d": _one(db, f"SELECT count(*) FROM users WHERE {vn_day('created_at')} > :t - 7", t=today),
        "new_30d": _one(db, f"SELECT count(*) FROM users WHERE {vn_day('created_at')} > :t - 30", t=today),
        "premium": _one(db, f"SELECT count(*) FROM users u WHERE {PREMIUM_NOW}"),
        "active_today": active(1),
        "active_7d": active(7),
        "active_30d": active(30),
    }
    free_limit = limits.PER_DAY["free"]
    practice = {
        "turns_today": _one(db, f"SELECT count(*) FROM {TURNS} AND {vn_day('m.created_at')} = :t", t=today),
        "turns_7d": _one(db, f"SELECT count(*) FROM {TURNS} AND {vn_day('m.created_at')} > :t - 7", t=today),
        "conversations_7d": _one(
            db,
            f"SELECT count(DISTINCT s.id) FROM {TURNS} AND {vn_day('m.created_at')} > :t - 7",
            t=today,
        ),
        "ai_today": _one(db, "SELECT sum(count) FROM ai_usage WHERE day = :t", t=today),
        "ai_7d": _one(db, "SELECT sum(count) FROM ai_usage WHERE day > :t - 7", t=today),
        "at_free_limit_today": 0
        if free_limit <= 0
        else _one(
            db,
            f"SELECT count(*) FROM ai_usage a JOIN users u ON u.id = a.user_id "
            f"WHERE a.day = :t AND a.count >= :lim AND NOT {PREMIUM_NOW}",
            t=today,
            lim=free_limit,
        ),
    }
    series = _rows(
        db,
        f"""
        WITH days AS (SELECT generate_series(:start, :today, interval '1 day')::date AS day),
        su AS (SELECT {vn_day("created_at")} AS day, count(*) AS n FROM users GROUP BY 1),
        tu AS (SELECT {vn_day("m.created_at")} AS day, count(*) AS n,
                      count(DISTINCT s.user_id) AS people FROM {TURNS} GROUP BY 1),
        ai AS (SELECT day, sum(count) AS n FROM ai_usage GROUP BY 1)
        SELECT days.day, coalesce(su.n, 0) AS signups, coalesce(tu.people, 0) AS active,
               coalesce(tu.n, 0) AS turns, coalesce(ai.n, 0) AS ai
        FROM days LEFT JOIN su USING (day) LEFT JOIN tu USING (day) LEFT JOIN ai USING (day)
        ORDER BY days.day""",
        **p,
    )
    for row in series:
        row["day"] = row["day"].isoformat()
        for k in ("signups", "active", "turns", "ai"):
            row[k] = int(row[k])
    # Of the learners who signed up in a window, how many came back the next day / within a week.
    retention = _rows(
        db,
        f"""
        WITH act AS ({act}),
        joined AS (SELECT id, {vn_day("created_at")} AS d0 FROM users)
        SELECT
          count(*) FILTER (WHERE d0 BETWEEN :today - 30 AND :today - 1) AS d1_cohort,
          count(*) FILTER (WHERE d0 BETWEEN :today - 30 AND :today - 1 AND EXISTS
            (SELECT 1 FROM act WHERE act.user_id = joined.id AND act.d = d0 + 1)) AS d1_back,
          count(*) FILTER (WHERE d0 BETWEEN :today - 37 AND :today - 7) AS d7_cohort,
          count(*) FILTER (WHERE d0 BETWEEN :today - 37 AND :today - 7 AND EXISTS
            (SELECT 1 FROM act WHERE act.user_id = joined.id AND act.d BETWEEN d0 + 1 AND d0 + 7))
            AS d7_back
        FROM joined""",
        today=today,
    )[0]
    topics = _rows(
        db,
        f"""SELECT coalesce(s.scenario_id, s.topic_id) AS key, s.scenario_id IS NOT NULL AS roleplay,
                   count(DISTINCT s.id) AS conversations
            FROM {TURNS} AND {vn_day("m.created_at")} > :today - 30
            GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 10""",
        today=today,
    )
    levels = _rows(
        db,
        """SELECT level, count(*) AS learners FROM (
             SELECT DISTINCT ON (user_id) user_id, level FROM placement_results
             ORDER BY user_id, created_at DESC) latest
           GROUP BY level ORDER BY level""",
    )
    return {
        "today": today.isoformat(),
        "users": users,
        "practice": practice,
        "free_daily_limit": free_limit,
        "feedback_new": _one(db, "SELECT count(*) FROM feedback WHERE status = 'new'"),
        "series": series,
        "retention": {
            "d1": {"cohort": retention["d1_cohort"], "returned": retention["d1_back"]},
            "d7": {"cohort": retention["d7_cohort"], "returned": retention["d7_back"]},
        },
        "topics": [{**t, "name": _name(t["key"])} for t in topics],
        "levels": levels,
    }


# ----- learners -----

USER_STATS = """
    LEFT JOIN (
      SELECT s.user_id, count(m.id) FILTER (WHERE m.role = 'user') AS turns,
             count(DISTINCT s.id) FILTER (WHERE m.role = 'user') AS conversations,
             max(m.created_at) FILTER (WHERE m.role = 'user') AS last_active_at
      FROM sessions s LEFT JOIN messages m ON m.session_id = s.id GROUP BY s.user_id
    ) st ON st.user_id = u.id
    LEFT JOIN ai_usage au ON au.user_id = u.id AND au.day = :today
    LEFT JOIN LATERAL (
      SELECT level FROM placement_results p WHERE p.user_id = u.id ORDER BY created_at DESC LIMIT 1
    ) pl ON true"""
SORTS = {
    "recent": "u.created_at DESC",
    "active": "st.last_active_at DESC NULLS LAST",
    "turns": "coalesce(st.turns, 0) DESC, u.created_at DESC",
}


def _user_row(r: dict) -> dict:
    return {
        "id": str(r["id"]),
        "username": r["username"],
        "plan": _plan(r),
        "plan_until": _iso(r["plan_until"]) if _plan(r) == "premium" else None,
        "created_at": _iso(r["created_at"]),
        "last_active_at": _iso(r["last_active_at"]),
        "turns": int(r["turns"] or 0),
        "conversations": int(r["conversations"] or 0),
        "ai_today": int(r["ai_today"] or 0),
        "level": r["level"],
    }


@router.get("/users")
def list_users(
    db: DBSession = Depends(get_db),
    q: Annotated[str, Query(max_length=32)] = "",
    plan: Literal["", "free", "premium"] = "",
    sort: Literal["recent", "active", "turns"] = "recent",
    page: Annotated[int, Query(ge=1, le=10_000)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 25,
):
    where = ["(:q = '' OR u.username ILIKE :pattern)"]
    if plan == "premium":
        where.append(PREMIUM_NOW)
    elif plan == "free":
        where.append(f"NOT {PREMIUM_NOW}")
    clause = " AND ".join(where)
    pattern = "%" + q.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
    params = {"q": q.strip(), "pattern": pattern, "today": limits.today()}
    total = _one(db, f"SELECT count(*) FROM users u WHERE {clause}", **params)
    rows = _rows(
        db,
        f"""SELECT u.id, u.username, u.created_at, u.plan, u.plan_until, st.turns, st.conversations,
                   st.last_active_at, au.count AS ai_today, pl.level
            FROM users u {USER_STATS} WHERE {clause}
            ORDER BY {SORTS[sort]} LIMIT :limit OFFSET :offset""",
        **params,
        limit=page_size,
        offset=(page - 1) * page_size,
    )
    return {"items": [_user_row(r) for r in rows], "total": total, "page": page, "page_size": page_size}


def _get_user(db: DBSession, user_id: uuid.UUID) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "No such learner")
    return user


@router.get("/users/{user_id}")
def user_detail(user_id: uuid.UUID, db: DBSession = Depends(get_db)):
    user = _get_user(db, user_id)
    today = limits.today()
    row = _rows(
        db,
        f"""SELECT u.id, u.username, u.created_at, u.plan, u.plan_until, st.turns, st.conversations,
                   st.last_active_at, au.count AS ai_today, pl.level
            FROM users u {USER_STATS} WHERE u.id = :id""",
        id=user.id,
        today=today,
    )[0]
    usage = _rows(
        db,
        """SELECT d::date AS day, coalesce(a.count, 0) AS ai
           FROM generate_series(:today - 13, :today, interval '1 day') d
           LEFT JOIN ai_usage a ON a.user_id = :id AND a.day = d::date ORDER BY d""",
        id=user.id,
        today=today,
    )
    topics = _rows(
        db,
        f"""SELECT coalesce(s.scenario_id, s.topic_id) AS key, s.scenario_id IS NOT NULL AS roleplay,
                   count(DISTINCT s.id) AS conversations, count(*) AS turns
            FROM {TURNS} AND s.user_id = :id GROUP BY 1, 2 ORDER BY 3 DESC""",
        id=user.id,
    )
    now = dt.datetime.now(dt.UTC)
    devices = db.scalars(
        select(AuthSession)
        .where(AuthSession.user_id == user.id, AuthSession.expires_at > now)
        .order_by(AuthSession.last_used_at.desc())
    ).all()
    feedback = db.scalars(
        select(Feedback).where(Feedback.user_id == user.id).order_by(Feedback.created_at.desc()).limit(20)
    ).all()
    return {
        **_user_row(row),
        "daily_limit": limits.daily_limit(user) or None,
        "usage": [{"day": u["day"].isoformat(), "ai": int(u["ai"])} for u in usage],
        "topics": [{**t, "name": _name(t["key"])} for t in topics],
        "placements": _rows(
            db,
            "SELECT level, created_at FROM placement_results WHERE user_id = :id ORDER BY created_at DESC",
            id=user.id,
        ),
        "notebook": {
            "items": _one(db, "SELECT count(*) FROM vocab_items WHERE user_id = :id", id=user.id),
            "mastered": _one(db, "SELECT count(*) FROM mastered_sentences WHERE user_id = :id", id=user.id),
        },
        "devices": [
            {"device": d.device, "created_at": _iso(d.created_at), "last_used_at": _iso(d.last_used_at)}
            for d in devices
        ],
        "feedback": [_feedback_out(f, user.username) for f in feedback],
    }


Reason = Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=500)]


class PlanChange(BaseModel):
    plan: Literal["free", "premium"]
    days: int | None = Field(default=None, ge=1, le=3650)  # premium only; None = no end
    reason: Reason


@router.post("/users/{user_id}/plan")
def set_plan(user_id: uuid.UUID, body: PlanChange, db: DBSession = Depends(get_db)):
    """Gives premium (for some days, or with no end) or puts the learner back on free."""
    user = _get_user(db, user_id)
    before = {"plan": limits.plan_of(user), "until": _iso(user.plan_until)}
    user.plan = body.plan
    user.plan_until = (
        dt.datetime.now(dt.UTC) + dt.timedelta(days=body.days)
        if body.plan == "premium" and body.days
        else None
    )
    db.add(
        AdminAction(
            action="plan",
            user_id=user.id,
            username=user.username,
            detail={"from": before, "to": {"plan": body.plan, "until": _iso(user.plan_until)}},
            reason=body.reason,
        )
    )
    db.commit()
    return limits.usage(db, user)


class Why(BaseModel):
    reason: Reason


@router.post("/users/{user_id}/sign-out")
def sign_out_everywhere(user_id: uuid.UUID, body: Why, db: DBSession = Depends(get_db)):
    """Ends every session of the learner (a lost phone, a shared login)."""
    user = _get_user(db, user_id)
    ended = auth.end_sessions(db, user)
    auth.forget_user(user.id)
    db.add(
        AdminAction(
            action="sign_out",
            user_id=user.id,
            username=user.username,
            detail={"ended": ended},
            reason=body.reason,
        )
    )
    db.commit()
    return {"ended": ended}


# ----- feedback -----


@router.get("/feedback")
def list_feedback(
    db: DBSession = Depends(get_db),
    kind: Literal["", "bug", "idea", "other"] = "",
    status: Literal["", "new", "done"] = "",
    page: Annotated[int, Query(ge=1, le=10_000)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 25,
):
    query = select(Feedback, User.username).join(User, User.id == Feedback.user_id)
    if kind:
        query = query.where(Feedback.kind == kind)
    if status:
        query = query.where(Feedback.status == status)
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    rows = db.execute(
        query.order_by(Feedback.created_at.desc()).limit(page_size).offset((page - 1) * page_size)
    ).all()
    counts = _rows(db, "SELECT kind, status, count(*) AS n FROM feedback GROUP BY 1, 2")
    return {
        "items": [_feedback_out(f, username) for f, username in rows],
        "total": total,
        "page": page,
        "page_size": page_size,
        "counts": counts,
    }


class FeedbackChange(BaseModel):
    status: Literal["new", "done"] | None = None
    note: Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)] | None = None


@router.patch("/feedback/{feedback_id}")
def handle_feedback(feedback_id: uuid.UUID, body: FeedbackChange, db: DBSession = Depends(get_db)):
    f = db.get(Feedback, feedback_id)
    if f is None:
        raise HTTPException(404, "No such feedback")
    if body.status is not None:
        f.status = body.status
        f.handled_at = dt.datetime.now(dt.UTC) if body.status == "done" else None
    if body.note is not None:
        f.admin_note = body.note
    user = db.get(User, f.user_id)
    db.add(
        AdminAction(
            action="feedback",
            user_id=f.user_id,
            username=user.username if user else "",
            detail={"feedback_id": str(f.id), **body.model_dump(exclude_none=True)},
        )
    )
    db.commit()
    return _feedback_out(f, user.username if user else None)


# ----- audit log and system -----


@router.get("/audit")
def audit(
    db: DBSession = Depends(get_db),
    action: Literal["", "plan", "sign_out", "feedback"] = "",
    page: Annotated[int, Query(ge=1, le=10_000)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 50,
):
    query = select(AdminAction)
    if action:
        query = query.where(AdminAction.action == action)
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    rows = db.scalars(
        query.order_by(AdminAction.created_at.desc()).limit(page_size).offset((page - 1) * page_size)
    ).all()
    return {
        "items": [
            {
                "id": str(a.id),
                "action": a.action,
                "user_id": str(a.user_id) if a.user_id else None,
                "username": a.username,
                "detail": a.detail,
                "reason": a.reason,
                "created_at": _iso(a.created_at),
            }
            for a in rows
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/system")
def system(db: DBSession = Depends(get_db)):
    """The settings the server runs with (no secrets) and a few sizes."""
    now = dt.datetime.now(dt.UTC)
    return {
        "time": now.isoformat(),
        "ai": {
            "enabled": bool(settings.openai_api_key),
            "model": settings.openai_model,
            "stt_model": settings.openai_stt_model,
        },
        "limits": {
            "ai_per_minute": limits.PER_MINUTE,
            "ai_per_day_free": limits.PER_DAY["free"],
            "ai_per_day_premium": limits.PER_DAY["premium"],
            "register_per_hour": limits.REGISTER_PER_HOUR,
            "feedback_per_hour": limits.FEEDBACK_PER_HOUR,
        },
        "auth": {
            "session_days": auth.SESSION_DAYS,
            "basic_auth_allowed": auth.basic_allowed(),
            "basic_auth_until": settings.basic_auth_until or None,
            "active_sessions": db.scalar(
                select(func.count()).select_from(AuthSession).where(AuthSession.expires_at > now)
            ),
        },
        "error_reports": {
            "backend": bool(observability.DSN),
            "web": bool(observability.WEB_DSN),
            "environment": observability.ENVIRONMENT,
        },
        "min_app_version": settings.min_app_version or None,
        "database": {
            "size_bytes": _one(db, "SELECT pg_database_size(current_database())"),
            "users": _one(db, "SELECT count(*) FROM users"),
            "conversations": _one(db, "SELECT count(*) FROM sessions"),
            "messages": _one(db, "SELECT count(*) FROM messages"),
            "notebook_items": _one(db, "SELECT count(*) FROM vocab_items"),
        },
    }
