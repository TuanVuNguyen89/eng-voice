import datetime as dt
import json
import random
import uuid
from pathlib import Path
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Query, Request, Response, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import exists, func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session as DBSession, aliased, selectinload

from . import admin, auth, limits, observability, placement, srs, storage, vocab
from .auth import current_user, forget_user, hash_password, validate_new_account
from .config import settings
from .db import get_db, init_db
from .llm import LLMError, chat, explain_vi, placement as rate_placement, review_note, roleplay
from .models import (
    AuthSession,
    Feedback,
    MasteredSentence,
    Message,
    PlacementResult,
    Session,
    User,
    VocabItem,
)
from .progress import average, summarize, turn_score
from .review import build as build_review, collect as collect_review, normalize_note
from .stt import STTError, transcribe

TOPICS = json.loads((Path(__file__).parent / "topics.json").read_text(encoding="utf-8"))
TOPIC_BY_ID = {t["id"]: t for t in TOPICS}
SCENARIOS = json.loads((Path(__file__).parent / "scenarios.json").read_text(encoding="utf-8"))
SCENARIO_BY_ID = {s["id"]: s for s in SCENARIOS}
SCENARIO_FIELDS = ("id", "name", "icon", "topic_id", "setting", "sao_role", "learner_role", "goals", "words")
ACK = ["Nice!", "Got it.", "Interesting!", "Thanks for sharing."]
MAX_AUDIO_BYTES = 15 * 1024 * 1024

observability.init()  # before the app, so Sentry hooks into FastAPI (only with SENTRY_DSN)
app = FastAPI(title="Speak English API")
app.include_router(admin.router)


@app.on_event("startup")
def on_startup() -> None:
    init_db()
    storage.ensure_bucket()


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


class CreateSession(BaseModel):
    topic_id: str | None = None
    scenario_id: str | None = None  # a role-play instead of a topic


# Language of the coach's explanations (Settings -> Explanations); the conversation stays English.
Lang = Literal["en", "vi"]

SentenceText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class MasteredIn(BaseModel):
    sentences: list[SentenceText] = Field(max_length=500)


class VocabIn(BaseModel):
    kind: Literal["phrase", "fix", "word"] = "phrase"
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]
    prompt: Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)] = ""
    note: Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)] = ""


AnswerText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)]


class PlacementIn(BaseModel):
    # What the learner said for each part of the test, by id (see placement.READS and QUESTIONS).
    answers: dict[Annotated[str, StringConstraints(max_length=8)], AnswerText] = Field(max_length=20)
    lang: Lang = "en"


class VocabReview(BaseModel):
    grade: Literal["again", "hard", "good", "easy"]
    tz: int = Field(0, ge=-14 * 60, le=14 * 60)  # Date.getTimezoneOffset() of the learner, in minutes


def message_out(m: Message) -> dict:
    return {
        "id": str(m.id),
        "role": m.role,
        "text": m.text,
        "audio_url": f"/api/audio/{m.audio_key}" if m.audio_key else None,
        "feedback": m.feedback,
        "created_at": m.created_at.isoformat(),
    }


def session_out(s: Session, include_messages: bool = True) -> dict:
    data = {
        "id": str(s.id),
        "topic_id": s.topic_id,
        "topic_name": display_name(s),
        "scenario": scenario_out(s),
        "title": s.title,
        "created_at": s.created_at.isoformat(),
    }
    if include_messages:
        data["messages"] = [message_out(m) for m in s.messages]
    return data


def scenario_public(sc: dict) -> dict:
    return {k: sc[k] for k in SCENARIO_FIELDS}


def scenario_out(s: Session) -> dict | None:
    sc = SCENARIO_BY_ID.get(s.scenario_id) if s.scenario_id else None
    return {**scenario_public(sc), "goals_done": list(s.goals_done or [])} if sc else None


def display_name(s: Session) -> str:
    """A role-play is named after its scenario, other conversations after their topic."""
    if s.scenario_id in SCENARIO_BY_ID:
        return SCENARIO_BY_ID[s.scenario_id]["name"]
    return TOPIC_BY_ID.get(s.topic_id, {}).get("name", s.topic_id)


def read_audio(audio: UploadFile) -> bytes:
    data = audio.file.read(MAX_AUDIO_BYTES + 1)
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(413, "The recording is too large")
    return data


def offline_reply(topic: dict, turn_index: int) -> str:
    follow = topic["followups"]
    return f"{ACK[turn_index % len(ACK)]} {follow[turn_index % len(follow)]}"


def load_owned_session(
    db: DBSession, session_id: uuid.UUID, user: User, with_messages: bool = True
) -> Session:
    query = select(Session).where(Session.id == session_id, Session.user_id == user.id)
    if with_messages:
        query = query.options(selectinload(Session.messages))
    s = db.execute(query).scalar_one_or_none()
    if not s:
        raise HTTPException(404, "Conversation not found")
    return s


# ----- public -----


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/client-config")
def client_config():
    """Settings the apps need before anyone logs in: where to send their error reports."""
    return {"sentry_dsn": observability.WEB_DSN or None, "environment": observability.ENVIRONMENT}


@app.post("/api/auth/register", status_code=201)
def register(body: Credentials, request: Request, db: DBSession = Depends(get_db)):
    username = body.username.strip()
    validate_new_account(username, body.password)
    if db.scalar(select(User).where(User.username == username)):
        raise HTTPException(409, "That username is already taken")
    limits.check_register(request)
    user = User(username=username, password_hash=hash_password(body.password))
    db.add(user)
    db.commit()
    return {"username": username, "token": auth.new_session(db, user, body.device)}


@app.post("/api/auth/session", status_code=201)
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


# ----- protected: every route below needs a session token (or, for now, a Basic login) -----


@app.get("/api/auth/me")
def me(user: User = Depends(current_user)):
    return {"username": user.username}


@app.post("/api/auth/login")
def login(user: User = Depends(current_user)):
    """What apps before session tokens called to check a saved login; same as GET /api/auth/me."""
    return {"username": user.username}


@app.post("/api/auth/logout", status_code=204)
def logout(request: Request, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """Signs this device out: its token stops working at once."""
    s = request.state.auth_session
    if s is not None:
        db.delete(s)
        db.commit()


class NewPassword(BaseModel):
    current_password: str
    new_password: str


@app.post("/api/auth/password")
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


@app.get("/api/auth/sessions")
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


@app.post("/api/auth/logout-others")
def logout_others(request: Request, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """Signs every other device out (a lost phone, a shared school computer)."""
    current = request.state.auth_session
    return {"ended": auth.end_sessions(db, user, keep=current.id if current else None)}


@app.get("/api/usage")
def usage(user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """The learner's plan and today's AI use against its daily budget (Settings shows it)."""
    return limits.usage(db, user)


@app.get("/api/config")
def config(user: User = Depends(current_user)):
    # The model name is deliberately not exposed to the client.
    # min_app_version: the mobile app asks the learner to update when it is older than this.
    # stt_enabled: POST /api/transcribe works, so browsers without speech recognition can still listen.
    return {
        "ai_enabled": bool(settings.openai_api_key),
        "stt_enabled": bool(settings.openai_api_key),
        "min_app_version": settings.min_app_version or None,
    }


@app.post("/api/transcribe")
def transcribe_audio(
    audio: UploadFile = File(...), user: User = Depends(current_user), db: DBSession = Depends(get_db)
):
    """Turns one recorded sentence into text, for browsers that cannot recognise speech themselves."""
    if not settings.openai_api_key:
        raise HTTPException(503, "Speech recognition is not set up on this server")
    data = read_audio(audio)
    if not data:
        raise HTTPException(400, "The recording is empty")
    limits.spend(db, user)
    try:
        text = transcribe(data, audio.filename or "speech.webm", audio.content_type or "audio/webm")
    except STTError as exc:
        observability.report("transcribe", exc)
        raise HTTPException(502, str(exc)) from exc
    return {"text": text}


@app.get("/api/drills")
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
            said = str(c.get("said") or "").strip()
            better = str(c.get("better") or "").strip()
            key = said.lower()
            if said and better and key not in seen_said:
                seen_said.add(key)
                sentences.append({"said": said, "better": better, "why": str(c.get("why") or "")})
        for t in fb.get("tips") or []:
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


@app.get("/api/mastered")
def list_mastered(user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """Practice sentences this learner has read at 100%, on any device."""
    return mastered_out(db, user)


@app.post("/api/mastered")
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


@app.get("/api/vocab")
def list_vocab(user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """The learner's notebook, newest first, with when each item is next due for review."""
    rows = db.scalars(
        select(VocabItem)
        .where(VocabItem.user_id == user.id)
        .order_by(VocabItem.created_at.desc(), VocabItem.id)
    ).all()
    return {"items": [vocab_out(v) for v in rows]}


@app.post("/api/vocab", status_code=201)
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


@app.post("/api/vocab/{item_id}/review")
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


@app.post("/api/vocab/{item_id}/explain")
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


@app.delete("/api/vocab/{item_id}", status_code=204)
def delete_vocab(item_id: uuid.UUID, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    db.delete(load_owned_vocab(db, item_id, user))
    db.commit()


def latest_level(db: DBSession, user: User) -> str | None:
    """The level from the learner's last placement test, so Sao can speak at that level."""
    return db.scalar(
        select(PlacementResult.level)
        .where(PlacementResult.user_id == user.id)
        .order_by(PlacementResult.created_at.desc())
        .limit(1)
    )


def placement_out(r: PlacementResult) -> dict:
    return {**r.result, "level": r.level, "created_at": r.created_at.isoformat()}


@app.get("/api/placement/test")
def placement_test(user: User = Depends(current_user)):
    """The placement test: sentences to read aloud, then open questions to answer."""
    return {
        "reads": [{k: r[k] for k in ("id", "level", "text")} for r in placement.READS],
        "questions": placement.QUESTIONS,
    }


@app.get("/api/placement")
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


@app.post("/api/placement", status_code=201)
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


class FeedbackIn(BaseModel):
    kind: Literal["bug", "idea", "other"] = "other"
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
    app: Annotated[str, StringConstraints(strip_whitespace=True, max_length=64)] = ""


@app.post("/api/feedback", status_code=201)
def send_feedback(body: FeedbackIn, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """A note from the learner to the team: a bug, an idea, anything. Read them in the feedback table."""
    if not limits.within_feedback(user):
        raise limits.LimitReached("minute", limits.MINUTE_MESSAGE)
    db.add(Feedback(user_id=user.id, kind=body.kind, message=body.message, app=body.app))
    db.commit()
    print(f"[feedback] {body.kind} from {user.id}", flush=True)
    return {"ok": True}


@app.get("/api/topics")
def topics(user: User = Depends(current_user)):
    return TOPICS


@app.get("/api/scenarios")
def scenarios(user: User = Depends(current_user)):
    """Role-plays: Sao plays a part (a barista, a doctor...) and the learner has goals to reach."""
    return [scenario_public(sc) for sc in SCENARIOS]


@app.get("/api/sessions")
def list_sessions(user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    # Only conversations where the learner actually said or typed something.
    # A separate alias, so the EXISTS subquery does not auto-correlate with the outer join.
    UserTurn = aliased(Message)
    spoke = exists().where(UserTurn.session_id == Session.id, UserTurn.role == "user")
    rows = db.execute(
        select(Session, func.count(Message.id))
        .outerjoin(Message, Message.session_id == Session.id)
        .where(Session.user_id == user.id, spoke)
        .group_by(Session.id)
        .order_by(Session.created_at.desc())
    ).all()

    # Average score per conversation, from the feedback on the learner's turns.
    scores: dict[uuid.UUID, list[float]] = {}
    ids = [s.id for s, _ in rows]
    if ids:
        for session_id, feedback in db.execute(
            select(Message.session_id, Message.feedback).where(
                Message.session_id.in_(ids), Message.role == "user", Message.feedback.is_not(None)
            )
        ).all():
            score = turn_score(feedback)
            if score is not None:
                scores.setdefault(session_id, []).append(score)

    return [
        {
            **session_out(s, include_messages=False),
            "message_count": n,
            "avg_score": average(scores.get(s.id, [])),
        }
        for s, n in rows
    ]


@app.get("/api/progress")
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


@app.post("/api/sessions", status_code=201)
def create_session(body: CreateSession, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    if body.scenario_id is not None:
        scenario = SCENARIO_BY_ID.get(body.scenario_id)
        if not scenario:
            raise HTTPException(404, "No such role-play")
        s = Session(
            user_id=user.id,
            topic_id=scenario["topic_id"],
            scenario_id=scenario["id"],
            goals_done=[],
            title="",
        )
        opening = scenario["opening"]
    else:
        topic = TOPIC_BY_ID.get(body.topic_id or "")
        if not topic:
            raise HTTPException(404, "No such topic")
        s = Session(user_id=user.id, topic_id=topic["id"], title="")
        # A different opening question each time; the first entry is the default.
        opening = random.choice(topic.get("starters") or [topic["starter"]])
    db.add(s)
    db.flush()
    db.add(Message(session_id=s.id, role="assistant", text=opening))
    db.commit()
    db.refresh(s)
    return session_out(s)


@app.get("/api/sessions/{session_id}")
def get_session(session_id: uuid.UUID, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    return session_out(load_owned_session(db, session_id, user))


@app.get("/api/sessions/{session_id}/has-turns")
def session_has_turns(
    session_id: uuid.UUID, user: User = Depends(current_user), db: DBSession = Depends(get_db)
):
    load_owned_session(db, session_id, user, with_messages=False)
    has = db.scalar(select(exists().where(Message.session_id == session_id, Message.role == "user")))
    return {"has_turns": bool(has)}


@app.get("/api/sessions/{session_id}/review")
def session_review(
    session_id: uuid.UUID,
    lang: Lang = "en",
    user: User = Depends(current_user),
    db: DBSession = Depends(get_db),
):
    """What went well and what to practise, for the conversation so far."""
    s = load_owned_session(db, session_id, user)
    turns = [(m.text, m.feedback) for m in s.messages if m.role == "user"]
    if not turns:
        raise HTTPException(400, "Say at least one sentence first")
    cached = s.review if isinstance(s.review, dict) else {}
    if cached.get("turns") == len(turns) and cached.get("lang", "en") == lang:
        return cached  # nothing new was said since the last review

    stats = collect_review(turns)
    note, keep = None, True
    if settings.openai_api_key and not limits.can_spend(db, user):
        keep = False  # over the limit: the counted part only, the AI note next time
    elif settings.openai_api_key:
        transcript = [{"role": m.role, "content": m.text} for m in s.messages]
        try:
            note = normalize_note(review_note(transcript, display_name(s), lang))
        except LLMError as exc:
            observability.report("review", exc)
            keep = False  # the counted part still helps; try the AI again next time
    out = build_review(stats, note, lang)
    if keep:
        s.review = out
        db.commit()
    return out


@app.delete("/api/sessions/{session_id}", status_code=204)
def delete_session(
    session_id: uuid.UUID, user: User = Depends(current_user), db: DBSession = Depends(get_db)
):
    s = load_owned_session(db, session_id, user, with_messages=False)
    db.delete(s)
    db.commit()
    # The conversation is gone either way; a recording MinIO fails to delete is only wasted space.
    try:
        storage.delete_prefix(f"{session_id}/")
    except Exception as exc:  # noqa: BLE001
        print(f"[minio] {exc}", flush=True)


@app.delete("/api/account", status_code=204)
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


@app.post("/api/sessions/{session_id}/turns")
def add_turn(
    session_id: uuid.UUID,
    text: str = Form(...),
    audio: UploadFile | None = File(None),
    lang: Lang = Form("en"),
    user: User = Depends(current_user),
    db: DBSession = Depends(get_db),
):
    s = load_owned_session(db, session_id, user)
    text = text.strip()
    if not text:
        raise HTTPException(400, "The sentence is empty")
    if settings.openai_api_key:
        limits.spend(db, user)  # before anything is saved, so a refused turn leaves no trace

    topic = TOPIC_BY_ID.get(s.topic_id, TOPICS[0])
    scenario = SCENARIO_BY_ID.get(s.scenario_id) if s.scenario_id else None
    user_msg = Message(session_id=s.id, role="user", text=text)
    db.add(user_msg)
    db.flush()

    if audio is not None:
        data = read_audio(audio)
        if data:
            key = f"{s.id}/{user_msg.id}"
            storage.put_audio(key, data, audio.content_type or "audio/webm")
            user_msg.audio_key = key

    if not s.title:
        s.title = text[:60]
    db.commit()

    # History from stored messages; the new user message was appended above.
    history = [{"role": m.role, "content": m.text} for m in s.messages]
    history.append({"role": "user", "content": text})

    try:
        if settings.openai_api_key and scenario:
            out = roleplay(history, scenario, lang, latest_level(db, user))
        elif settings.openai_api_key:
            opening_line = next((m.text for m in s.messages if m.role == "assistant"), topic["starter"])
            out = chat(history, topic["name"], opening_line, lang, latest_level(db, user))
        else:
            turn_index = sum(1 for m in s.messages if m.role == "assistant")
            if scenario:  # its scripted lines, in order: the scene goes on without the AI
                lines = scenario["followups"]
                out = {"reply": lines[(turn_index - 1) % len(lines)], "feedback": None}
            else:
                out = {"reply": offline_reply(topic, turn_index), "feedback": None}
    except LLMError as exc:
        observability.report("ai", exc)
        raise HTTPException(502, str(exc)) from exc

    assistant_msg = Message(session_id=s.id, role="assistant", text=out["reply"])
    db.add(assistant_msg)
    user_msg.feedback = out["feedback"]
    if scenario:
        # Goals stay done once reached; without the AI nothing is checked.
        s.goals_done = sorted(set(s.goals_done or []) | set(out.get("goals_done", [])))
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)
    result = {"user_message": message_out(user_msg), "assistant_message": message_out(assistant_msg)}
    if scenario:
        result["goals_done"] = list(s.goals_done)
    return result


@app.get("/api/audio/{key:path}")
def get_audio(key: str, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    # Object keys look like "<session_id>/<message_id>": only the owner may read them.
    try:
        session_id = uuid.UUID(key.split("/", 1)[0])
    except ValueError as exc:
        raise HTTPException(404, "Recording not found") from exc
    load_owned_session(db, session_id, user, with_messages=False)

    try:
        obj = storage.get_audio(key)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(404, "Recording not found") from exc

    def stream():
        try:
            yield from obj.stream(32 * 1024)
        finally:
            obj.close()
            obj.release_conn()

    return StreamingResponse(stream(), media_type=obj.headers.get("Content-Type", "audio/webm"))
