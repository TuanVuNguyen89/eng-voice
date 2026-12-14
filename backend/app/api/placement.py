"""The placement test: read sentences aloud and answer questions, then get a CEFR level."""

import datetime as dt
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import select
from sqlalchemy.orm import Session as DBSession

from ..core import observability
from ..core.config import settings
from ..core.db import get_db
from ..models import PlacementResult, User
from ..services import limits, placement
from ..services.auth import current_user
from ..services.llm import LLMError, placement as rate_placement
from .common import Lang

router = APIRouter(prefix="/api/placement")

AnswerText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)]


class PlacementIn(BaseModel):
    # What the learner said for each part of the test, by id (see placement.READS and QUESTIONS).
    answers: dict[Annotated[str, StringConstraints(max_length=8)], AnswerText] = Field(max_length=20)
    lang: Lang = "en"


def placement_out(r: PlacementResult) -> dict:
    return {**r.result, "level": r.level, "created_at": r.created_at.isoformat()}


@router.get("/test")
def placement_test(user: User = Depends(current_user)):
    """The placement test: sentences to read aloud, then open questions to answer."""
    return {
        "reads": [{k: r[k] for k in ("id", "level", "text")} for r in placement.READS],
        "questions": placement.QUESTIONS,
    }


@router.get("")
def get_placement(user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """The learner's latest placement result (null if they never took the test) and earlier levels."""
    rows = db.scalars(
        select(PlacementResult)
        .where(PlacementResult.user_id == user.id)
        .order_by(PlacementResult.created_at.desc())
        .limit(10)
    ).all()
    return {
        "latest": placement_out(rows[0]) if rows else None,
        "history": [{"level": r.level, "created_at": r.created_at.isoformat()} for r in rows],
    }


@router.post("", status_code=201)
def take_placement(body: PlacementIn, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """Rates a finished placement test and saves the result."""
    known = {r["id"] for r in placement.READS} | {q["id"] for q in placement.QUESTIONS}
    unknown = set(body.answers) - known
    if unknown:
        raise HTTPException(422, f"Unknown parts: {', '.join(sorted(unknown))}")
    if not any(body.answers.values()):
        raise HTTPException(400, "Say something first")
    reads = placement.score_reads(body.answers)
    answers = placement.collect_answers(body.answers)
    rough = placement.fallback(reads, answers, body.lang)
    rating, ai = rough, False
    if settings.openai_api_key and limits.can_spend(db, user):  # over the limit: the rough estimate
        try:
            rating, ai = placement.normalize(rate_placement(reads, answers, body.lang), rough), True
        except LLMError as exc:
            observability.report("placement", exc)
    out = {
        **placement.build(rating, ai, body.lang),
        "reads": [{"id": r["id"], "score": r["score"]} for r in reads],
    }
    earlier = db.scalar(
        select(PlacementResult)
        .where(PlacementResult.user_id == user.id)
        .order_by(PlacementResult.created_at.desc())
        .limit(1)
    )
    if placement.keeps_earlier(ai, earlier.result if earlier else None):
        # Shown to the learner, not saved: their AI-rated level stays.
        now = dt.datetime.now(dt.UTC).isoformat()
        return {**out, "created_at": now, "saved": False, "kept_level": earlier.level}
    row = PlacementResult(user_id=user.id, level=out["level"], result=out)
    db.add(row)
    db.commit()
    return placement_out(row)
