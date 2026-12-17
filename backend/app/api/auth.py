"""Accounts and devices: sign up, sign in (session tokens), sign out, change password."""

import datetime as dt
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, StringConstraints
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session as DBSession

from ..core.db import get_db
from ..models import AuthSession, User
from ..services import auth, limits
from ..services.auth import current_user, forget_user, hash_password, validate_new_account

router = APIRouter(prefix="/api/auth")

Device = Annotated[str, StringConstraints(strip_whitespace=True, max_length=64)]


class Credentials(BaseModel):
    username: str
    password: str
    device: Device = ""  # where the learner signs in, e.g. "web Chrome/147" or "ios 0.2.0"


class SignIn(BaseModel):
    # Without username and password: swaps the Basic login in the Authorization header for a token.
    username: str | None = None
    password: str | None = None
    device: Device = ""


class NewPassword(BaseModel):
    current_password: str
    new_password: str


@router.post("/register", status_code=201)
def register(body: Credentials, request: Request, db: DBSession = Depends(get_db)):
    username = body.username.strip()
    validate_new_account(username, body.password)
    if db.scalar(select(User).where(User.username == username)):
        raise HTTPException(409, "That username is already taken")
    limits.check_register(request)
    user = User(username=username, password_hash=hash_password(body.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        # Two sign-ups for the same name at once: the check above passed for both.
        db.rollback()
        raise HTTPException(409, "That username is already taken") from None
    return {"username": username, "token": auth.new_session(db, user, body.device)}


@router.post("/session", status_code=201)
def sign_in(
    request: Request,
    body: SignIn | None = None,
    authorization: str | None = Header(default=None),
    db: DBSession = Depends(get_db),
):
    """Signs a device in and returns its session token (send it as "Authorization: Bearer ...")."""
    if body and body.username is not None and body.password is not None:
        user = auth.check_password(request, db, body.username.strip(), body.password)
    else:
        # An app moving its saved Basic login to a token.
        creds = auth.parse_basic(authorization)
        if not creds or not auth.basic_allowed():
            raise HTTPException(401, "Please log in")
        user = auth.check_password(request, db, *creds)
    return {"username": user.username, "token": auth.new_session(db, user, body.device if body else "")}


# ----- signed in: every route below needs a session token (or, for now, a Basic login) -----


@router.get("/me")
def me(user: User = Depends(current_user)):
    return {"username": user.username}


@router.post("/login")
def login(user: User = Depends(current_user)):
    """What apps before session tokens called to check a saved login; same as GET /api/auth/me."""
    return {"username": user.username}


@router.post("/logout", status_code=204)
def logout(request: Request, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """Signs this device out: its token stops working at once."""
    s = request.state.auth_session
    if s is not None:
        db.delete(s)
        db.commit()


@router.post("/password")
def change_password(
    body: NewPassword, request: Request, user: User = Depends(current_user), db: DBSession = Depends(get_db)
):
    """A new password: every other device is signed out; this one stays signed in."""
    auth.check_password(request, db, user.username, body.current_password)  # wrong tries count
    auth.validate_password(body.new_password)
    user.password_hash = hash_password(body.new_password)
    db.commit()
    forget_user(user.id)  # old Basic logins stop working
    current = request.state.auth_session
    return {"ended": auth.end_sessions(db, user, keep=current.id if current else None)}


@router.get("/sessions")
def list_devices(request: Request, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """The devices signed in to this account, most recently used first."""
    current = request.state.auth_session
    rows = db.scalars(
        select(AuthSession).where(AuthSession.user_id == user.id).order_by(AuthSession.last_used_at.desc())
    ).all()
    return [
        {
            "id": str(s.id),
            "device": s.device,
            "created_at": s.created_at.isoformat(),
            "last_used_at": s.last_used_at.isoformat(),
            "current": current is not None and s.id == current.id,
        }
        for s in rows
        if s.expires_at > dt.datetime.now(dt.UTC)
    ]


@router.post("/logout-others")
def logout_others(request: Request, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """Signs every other device out (a lost phone, a shared school computer)."""
    current = request.state.auth_session
    return {"ended": auth.end_sessions(db, user, keep=current.id if current else None)}
