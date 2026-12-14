"""The learner's own account: plan and AI use, feedback to the team, deleting everything."""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, StringConstraints
from sqlalchemy import select
from sqlalchemy.orm import Session as DBSession

from ..core.db import get_db
from ..models import Feedback, Session, User
from ..services import limits, storage
from ..services.auth import current_user, forget_user

router = APIRouter(prefix="/api")


class FeedbackIn(BaseModel):
    kind: Literal["bug", "idea", "other"] = "other"
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
    app: Annotated[str, StringConstraints(strip_whitespace=True, max_length=64)] = ""


@router.get("/usage")
def usage(user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """The learner's plan and today's AI use against its daily budget (Settings shows it)."""
    return limits.usage(db, user)


@router.post("/feedback", status_code=201)
def send_feedback(body: FeedbackIn, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """A note from the learner to the team: a bug, an idea, anything. Read them on the Admin Hub."""
    if not limits.within_feedback(user):
        raise limits.LimitReached("minute", limits.MINUTE_MESSAGE)
    db.add(Feedback(user_id=user.id, kind=body.kind, message=body.message, app=body.app))
    db.commit()
    print(f"[feedback] {body.kind} from {user.id}", flush=True)
    return {"ok": True}


@router.delete("/account", status_code=204)
def delete_account(user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """Delete the signed-in account with all its conversations and recordings. Cannot be undone."""
    session_ids = db.scalars(select(Session.id).where(Session.user_id == user.id)).all()
    # Recordings first: if MinIO fails, the account stays and the learner can try again,
    # instead of losing the account while their voice recordings remain stored.
    try:
        for sid in session_ids:
            storage.delete_prefix(f"{sid}/")
    except Exception as exc:  # noqa: BLE001
        print(f"[minio] {exc}", flush=True)
        raise HTTPException(503, "Could not delete your recordings right now. Please try again.") from exc
    db.delete(user)  # sessions and messages go with it (ON DELETE CASCADE)
    db.commit()
    forget_user(user.id)
