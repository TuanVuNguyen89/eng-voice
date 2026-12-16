"""Signing in: salted PBKDF2 password hashes and session tokens (standard library only).

A learner signs in with username and password once (POST /api/auth/session) and gets a session
token: "sao_" + 32 random bytes. Apps send it as "Authorization: Bearer <token>". The server keeps
only the token's SHA-256 (auth_sessions), so tokens can be revoked one by one (logging out) or all
at once (a new password), and expire after SESSION_DAYS without use.

The old way, the password itself in a Basic header on every request, still works until
BASIC_AUTH_UNTIL (unless ALLOW_BASIC_AUTH is false), so apps can swap a saved Basic login for a
token (see the apps' startup). Each account still using it is logged once ("[auth] old Basic
login"), to see how many are left.

Wrong passwords are limited (counted in LOGIN_WINDOW seconds) so passwords cannot be guessed by
trying many: LOGIN_FAILURES for one username from one IP, LOGIN_FAILURES_PER_USER for a username
from all IPs together, LOGIN_FAILURES_PER_IP for one IP across usernames. The per-username bound is
high on purpose: a stranger typing wrong passwords for someone else's name must not lock them out.
"""

import base64
import binascii
import datetime as dt
import hashlib
import hmac
import os
import re
import secrets
import time
import uuid
from collections import defaultdict, deque

from fastapi import Depends, Header, HTTPException, Request
from sqlalchemy import delete, select
from sqlalchemy.orm import Session as DBSession

from ..core.config import settings
from ..core.db import get_db
from ..models import AuthSession, User
from . import limits

ITERATIONS = 200_000
USERNAME_RE = re.compile(r"^[A-Za-z0-9_.-]{3,32}$")
MIN_PASSWORD_LEN = 6
TOKEN_PREFIX = "sao_"
SESSION_DAYS = 60  # a device unused this long signs out; each use moves the end forward
_TOUCH_EVERY = dt.timedelta(hours=1)  # write last_used_at at most this often per device
LOGIN_FAILURES = 10
LOGIN_FAILURES_PER_USER = 50
LOGIN_FAILURES_PER_IP = 50  # a whole class on one school network shares an IP
LOGIN_WINDOW = 15 * 60
LOGIN_MESSAGE = "Too many wrong passwords. Wait 15 minutes and try again."

# Verified Basic-auth header -> user id. Avoids re-running PBKDF2 on every request.
# Cleared when it grows too big, and per user by forget_user() (deleted account, new password).
_verified: dict[str, uuid.UUID] = {}
_VERIFIED_MAX = 1000
_failures: dict[str, deque[float]] = defaultdict(deque)


def validate_new_account(username: str, password: str) -> None:
    if not USERNAME_RE.match(username):
        raise HTTPException(400, "Username must be 3-32 characters: letters, digits, _ . -")
    validate_password(password)


def validate_password(password: str) -> None:
    if len(password) < MIN_PASSWORD_LEN:
        raise HTTPException(400, f"Password must be at least {MIN_PASSWORD_LEN} characters")


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, ITERATIONS)
    return f"pbkdf2_sha256${ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        algo, iterations, salt_hex, digest_hex = stored.split("$")
        if algo != "pbkdf2_sha256":
            return False
        digest = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), int(iterations)
        )
        return hmac.compare_digest(digest.hex(), digest_hex)
    except ValueError:
        return False


def parse_basic(authorization: str | None) -> tuple[str, str] | None:
    if not authorization or not authorization.lower().startswith("basic "):
        return None
    try:
        raw = base64.b64decode(authorization[6:].strip(), validate=True).decode("utf-8")
    except (binascii.Error, UnicodeDecodeError, ValueError):
        return None
    if ":" not in raw:
        return None
    username, password = raw.split(":", 1)
    return username, password


def basic_allowed(today: dt.date | None = None) -> bool:
    """Whether the old Basic login is still accepted (see the module docstring)."""
    if not settings.allow_basic_auth:
        return False
    if not settings.basic_auth_until:
        return True
    try:
        until = dt.date.fromisoformat(settings.basic_auth_until)
    except ValueError:
        return False  # a mistyped date errs on the safe side
    return (today or limits.today()) < until


def parse_bearer(authorization: str | None) -> str | None:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization[7:].strip()
    return token if token.startswith(TOKEN_PREFIX) else None


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def forget_user(user_id: uuid.UUID) -> None:
    """Drop cached Basic logins of an account (deleted, or its password changed)."""
    for key in [k for k, v in _verified.items() if v == user_id]:
        del _verified[key]


# ----- wrong passwords -----


def _failure_keys(request: Request, username: str) -> list[tuple[str, int]]:
    """Each counter of wrong passwords this try belongs to, with how many it allows."""
    name, ip = username.lower(), limits.client_ip(request)
    return [
        (f"pair:{name}|{ip}", LOGIN_FAILURES),
        (f"user:{name}", LOGIN_FAILURES_PER_USER),
        (f"ip:{ip}", LOGIN_FAILURES_PER_IP),
    ]


def check_login_allowed(request: Request, username: str, now: float | None = None) -> None:
    """429 when this username, this IP, or the two together had too many wrong passwords lately."""
    now = time.monotonic() if now is None else now
    for key, limit in _failure_keys(request, username):
        q = _failures[key]
        while q and q[0] <= now - LOGIN_WINDOW:
            q.popleft()
        if len(q) >= limit:
            raise limits.LimitReached("login", LOGIN_MESSAGE)


def record_login_failure(request: Request, username: str, now: float | None = None) -> None:
    now = time.monotonic() if now is None else now
    if len(_failures) > 50_000:
        _failures.clear()
    for key, _ in _failure_keys(request, username):
        _failures[key].append(now)


def check_password(request: Request, db: DBSession, username: str, password: str) -> User:
    """The user these credentials belong to, or 401 (and one more wrong try counted)."""
    check_login_allowed(request, username)
    user = db.scalar(select(User).where(User.username == username))
    if user is None or not verify_password(password, user.password_hash):
        record_login_failure(request, username)
        raise HTTPException(401, "Wrong username or password")
    return user


# ----- sessions -----


def new_session(db: DBSession, user: User, device: str = "") -> str:
    """Signs a device in: returns the token to give the app (shown once, never stored)."""
    token = TOKEN_PREFIX + secrets.token_urlsafe(32)
    now = dt.datetime.now(dt.UTC)
    db.add(
        AuthSession(
            user_id=user.id,
            token_hash=token_hash(token),
            device=device[:64],
            created_at=now,
            last_used_at=now,
            expires_at=now + dt.timedelta(days=SESSION_DAYS),
        )
    )
    db.commit()
    return token


def end_sessions(db: DBSession, user: User, keep: uuid.UUID | None = None) -> int:
    """Signs the user out everywhere, except the session `keep`. Returns how many ended."""
    q = delete(AuthSession).where(AuthSession.user_id == user.id)
    if keep is not None:
        q = q.where(AuthSession.id != keep)
    n = db.execute(q).rowcount
    db.commit()
    return n


def _session_user(db: DBSession, token: str) -> tuple[User, AuthSession] | None:
    s = db.scalar(select(AuthSession).where(AuthSession.token_hash == token_hash(token)))
    now = dt.datetime.now(dt.UTC)
    if s is None or s.expires_at <= now:
        return None
    user = db.get(User, s.user_id)
    if user is None:
        return None
    if now - s.last_used_at >= _TOUCH_EVERY:
        s.last_used_at = now
        s.expires_at = now + dt.timedelta(days=SESSION_DAYS)
        db.commit()
    return user, s


def _basic_user(request: Request, db: DBSession, authorization: str) -> User:
    creds_key = hashlib.sha256(authorization.encode("utf-8")).hexdigest()
    cached_id = _verified.get(creds_key)
    if cached_id is not None:
        user = db.get(User, cached_id)
        if user is not None:
            return user
    creds = parse_basic(authorization)
    if not creds:
        raise HTTPException(401, "Please log in")
    user = check_password(request, db, *creds)
    print(f"[auth] old Basic login used by {user.id}", flush=True)  # once per account (cached below)
    if len(_verified) >= _VERIFIED_MAX:
        _verified.clear()
    _verified[creds_key] = user.id
    return user


def current_user(
    request: Request,
    authorization: str | None = Header(default=None),
    db: DBSession = Depends(get_db),
) -> User:
    """The signed-in learner. request.state.auth_session is their session (None with Basic)."""
    # No WWW-Authenticate header on purpose: it would make the browser show its own login popup.
    request.state.auth_session = None
    token = parse_bearer(authorization)
    if token:
        found = _session_user(db, token)
        if found is None:
            raise HTTPException(401, "Please log in again")
        user, request.state.auth_session = found
        return user
    if authorization and basic_allowed() and authorization.lower().startswith("basic "):
        return _basic_user(request, db, authorization)
    raise HTTPException(401, "Please log in")
