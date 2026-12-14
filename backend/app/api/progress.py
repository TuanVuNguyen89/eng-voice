"""The learner's progress: streak, turns per day and recent scores."""

import datetime as dt

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session as DBSession

from ..core.db import get_db
from ..models import Message, Session, User
from ..services.auth import current_user
from ..services.progress import summarize

router = APIRouter(prefix="/api")


@router.get("/progress")
def progress(
    tz: int = Query(
        0, ge=-14 * 60, le=14 * 60, description="Date.getTimezoneOffset() of the learner, in minutes"
    ),
    user: User = Depends(current_user),
    db: DBSession = Depends(get_db),
):
    """Practice streak, turns per day for the last two weeks, and recent average score."""
    owned_turns = (
        select(Message.created_at, Message.feedback)
        .join(Session, Message.session_id == Session.id)
        .where(Session.user_id == user.id, Message.role == "user")
    )
    since = dt.datetime.now(dt.UTC) - dt.timedelta(days=400)  # enough for any realistic streak
    rows = db.execute(owned_turns.where(Message.created_at >= since)).all()
    out = summarize(rows, tz_offset_min=tz)
    out["total_turns"] = db.scalar(select(func.count()).select_from(owned_turns.subquery()))
    return out
