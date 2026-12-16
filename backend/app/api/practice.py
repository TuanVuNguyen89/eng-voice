"""Practice beyond conversations: the learner's own mistakes as drills, and sentences read at 100%."""

from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session as DBSession

from ..core.db import get_db
from ..models import MasteredSentence, Message, Session, User
from ..services.auth import current_user

router = APIRouter(prefix="/api")

SentenceText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class MasteredIn(BaseModel):
    sentences: list[SentenceText] = Field(max_length=500)


@router.get("/drills")
def drills(user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """Corrections and pronunciation tips from this user's own past turns (newest first, de-duplicated)."""
    rows = (
        db.execute(
            select(Message.feedback)
            .join(Session, Message.session_id == Session.id)
            .where(Session.user_id == user.id, Message.role == "user", Message.feedback.is_not(None))
            .order_by(Message.created_at.desc())
            .limit(300)
        )
        .scalars()
        .all()
    )

    sentences, words = [], []
    seen_said, seen_word = set(), set()
    for fb in rows:
        if not isinstance(fb, dict):
            continue
        for c in fb.get("corrections") or []:
            if not isinstance(c, dict):  # the model sent a bare string: nothing to drill
                continue
            said = str(c.get("said") or "").strip()
            better = str(c.get("better") or "").strip()
            key = said.lower()
            if said and better and key not in seen_said:
                seen_said.add(key)
                sentences.append({"said": said, "better": better, "why": str(c.get("why") or "")})
        for t in fb.get("tips") or []:
            if not isinstance(t, dict):
                continue
            word = str(t.get("word") or "").strip().lower()
            if word and word not in seen_word:
                seen_word.add(word)
                words.append({"word": word, "tip": str(t.get("tip") or "")})
    return {"sentences": sentences[:30], "words": words[:40]}


def mastered_out(db: DBSession, user: User) -> dict:
    rows = db.scalars(
        select(MasteredSentence.text)
        .where(MasteredSentence.user_id == user.id)
        .order_by(MasteredSentence.created_at, MasteredSentence.text)
    ).all()
    return {"sentences": list(rows)}


@router.get("/mastered")
def list_mastered(user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """Practice sentences this learner has read at 100%, on any device."""
    return mastered_out(db, user)


@router.post("/mastered")
def add_mastered(body: MasteredIn, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """Adds sentences (already-known ones are ignored) and returns the whole list."""
    texts = list(dict.fromkeys(body.sentences))  # unique, in order
    if texts:
        db.execute(
            pg_insert(MasteredSentence)
            .values([{"user_id": user.id, "text": t} for t in texts])
            .on_conflict_do_nothing()
        )
        db.commit()
    return mastered_out(db, user)
