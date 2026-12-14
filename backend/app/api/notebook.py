"""The notebook: saved phrases, fixes and words, reviewed with spaced repetition."""

import datetime as dt
import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session as DBSession

from ..core import observability
from ..core.config import settings
from ..core.db import get_db
from ..models import User, VocabItem
from ..services import limits, srs, vocab
from ..services.auth import current_user
from ..services.llm import LLMError, explain_vi

router = APIRouter(prefix="/api/vocab")


class VocabIn(BaseModel):
    kind: Literal["phrase", "fix", "word"] = "phrase"
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]
    prompt: Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)] = ""
    note: Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)] = ""


class VocabReview(BaseModel):
    grade: Literal["again", "hard", "good", "easy"]
    tz: int = Field(0, ge=-14 * 60, le=14 * 60)  # Date.getTimezoneOffset() of the learner, in minutes


def vocab_out(v: VocabItem) -> dict:
    return {
        "id": str(v.id),
        "kind": v.kind,
        "text": v.text,
        "prompt": v.prompt,
        "note": v.note,
        "vi": v.vi,
        "reps": v.reps,
        "lapses": v.lapses,
        "interval": v.interval,
        "due_at": v.due_at.isoformat(),
        "reviewed_at": v.reviewed_at.isoformat() if v.reviewed_at else None,
        "created_at": v.created_at.isoformat(),
        # Days until the next review for each grade, shown on the grade buttons (0: in ten minutes).
        "next": srs.intervals(v.ease, v.interval, v.reps),
    }


def load_owned_vocab(db: DBSession, item_id: uuid.UUID, user: User) -> VocabItem:
    v = db.scalar(select(VocabItem).where(VocabItem.id == item_id, VocabItem.user_id == user.id))
    if not v:
        raise HTTPException(404, "Not in your notebook")
    return v


def try_explain_vi(db: DBSession, user: User, v: VocabItem) -> None:
    """Adds a Vietnamese explanation when the AI is available; the item is useful without one."""
    if not settings.openai_api_key or not limits.can_spend(db, user):
        return
    try:
        v.vi = explain_vi(v.kind, v.text, v.prompt, v.note)
    except LLMError as exc:
        observability.report("vocab", exc)


@router.get("")
def list_vocab(user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """The learner's notebook, newest first, with when each item is next due for review."""
    rows = db.scalars(
        select(VocabItem)
        .where(VocabItem.user_id == user.id)
        .order_by(VocabItem.created_at.desc(), VocabItem.id)
    ).all()
    return {"items": [vocab_out(v) for v in rows]}


@router.post("", status_code=201)
def add_vocab(
    body: VocabIn,
    response: Response,
    user: User = Depends(current_user),
    db: DBSession = Depends(get_db),
):
    """Saves an item, due for review at once. Saving the same text again returns the saved item (200)."""
    text_key = vocab.key(body.text)
    if not text_key:
        raise HTTPException(422, "Nothing to save")
    owned = select(VocabItem).where(VocabItem.user_id == user.id)
    existing = db.scalar(owned.where(VocabItem.text_key == text_key))
    if existing:
        response.status_code = 200
        return vocab_out(existing)
    count = db.scalar(select(func.count()).select_from(owned.subquery()))
    if count >= vocab.MAX_ITEMS:
        raise HTTPException(409, f"Your notebook is full ({vocab.MAX_ITEMS} items). Delete some first.")

    v = VocabItem(
        user_id=user.id, kind=body.kind, text=body.text, text_key=text_key, prompt=body.prompt, note=body.note
    )
    try_explain_vi(db, user, v)
    db.add(v)
    try:
        db.commit()
    except IntegrityError:  # the same text saved twice at once: keep the first
        db.rollback()
        response.status_code = 200
        return vocab_out(db.scalar(owned.where(VocabItem.text_key == text_key)))
    return vocab_out(v)


@router.post("/{item_id}/review")
def review_vocab(
    item_id: uuid.UUID,
    body: VocabReview,
    user: User = Depends(current_user),
    db: DBSession = Depends(get_db),
):
    """Records how well the learner remembered the item and schedules its next review."""
    v = load_owned_vocab(db, item_id, user)
    state = srs.schedule(v.ease, v.interval, v.reps, v.lapses, body.grade)
    now = dt.datetime.now(dt.UTC)
    v.ease, v.interval, v.reps, v.lapses = state["ease"], state["interval"], state["reps"], state["lapses"]
    v.due_at = srs.due_at(v.interval, now, body.tz)
    v.reviewed_at = now
    db.commit()
    return vocab_out(v)


@router.post("/{item_id}/explain")
def explain_vocab(item_id: uuid.UUID, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """Asks the AI again for the Vietnamese explanation (for items saved while it was unavailable)."""
    v = load_owned_vocab(db, item_id, user)
    if not settings.openai_api_key:
        raise HTTPException(503, "Explanations are not set up on this server")
    limits.spend(db, user)
    try:
        v.vi = explain_vi(v.kind, v.text, v.prompt, v.note)
    except LLMError as exc:
        observability.report("ai", exc)
        raise HTTPException(502, str(exc)) from exc
    db.commit()
    return vocab_out(v)


@router.delete("/{item_id}", status_code=204)
def delete_vocab(item_id: uuid.UUID, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    db.delete(load_owned_vocab(db, item_id, user))
    db.commit()
