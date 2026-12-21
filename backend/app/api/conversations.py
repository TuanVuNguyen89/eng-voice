"""Talking with Sao: topics and role-plays, conversations and their turns, reviews, recordings."""

import random
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel
from sqlalchemy import exists, func, select
from sqlalchemy.orm import Session as DBSession, aliased, selectinload

from ..content import SCENARIO_BY_ID, SCENARIOS, TOPIC_BY_ID, TOPICS, display_name, scenario_public
from ..core import observability
from ..core.config import settings
from ..core.db import get_db
from ..models import Message, PlacementResult, Session, User, utcnow
from ..services import limits, resume, storage
from ..services.auth import current_user
from ..services.llm import LLMError, chat, review_note, roleplay
from ..services.progress import average, turn_score
from ..services.review import build as build_review, collect as collect_review, normalize_note
from ..services.stt import STTError, transcribe
from .common import Lang, read_audio

router = APIRouter(prefix="/api")

ACK = ["Nice!", "Got it.", "Interesting!", "Thanks for sharing."]


class CreateSession(BaseModel):
    topic_id: str | None = None
    scenario_id: str | None = None  # a role-play instead of a topic


def message_out(m: Message) -> dict:
    return {
        "id": str(m.id),
        "role": m.role,
        "text": m.text,
        "audio_url": f"/api/audio/{m.audio_key}" if m.audio_key else None,
        "feedback": m.feedback,
        "created_at": m.created_at.isoformat(),
    }


def scenario_out(s: Session) -> dict | None:
    sc = SCENARIO_BY_ID.get(s.scenario_id) if s.scenario_id else None
    return {**scenario_public(sc), "goals_done": list(s.goals_done or [])} if sc else None


def session_out(s: Session, include_messages: bool = True) -> dict:
    data = {
        "id": str(s.id),
        "topic_id": s.topic_id,
        "topic_name": display_name(s),
        "scenario": scenario_out(s),
        "title": s.title,
        "created_at": s.created_at.isoformat(),
        "last_active_at": s.last_active_at.isoformat() if s.last_active_at else None,
        "ended_at": s.ended_at.isoformat() if s.ended_at else None,
    }
    if include_messages:
        data["messages"] = [message_out(m) for m in s.messages]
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


def latest_level(db: DBSession, user: User) -> str | None:
    """The level from the learner's last placement test, so Sao can speak at that level."""
    return db.scalar(
        select(PlacementResult.level)
        .where(PlacementResult.user_id == user.id)
        .order_by(PlacementResult.created_at.desc())
        .limit(1)
    )


@router.get("/topics")
def topics(user: User = Depends(current_user)):
    return TOPICS


@router.get("/scenarios")
def scenarios(user: User = Depends(current_user)):
    """Role-plays: Sao plays a part (a barista, a doctor...) and the learner has goals to reach."""
    return [scenario_public(sc) for sc in SCENARIOS]


@router.get("/sessions")
def list_sessions(user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    # Only conversations where the learner actually said or typed something.
    # A separate alias, so the EXISTS subquery does not auto-correlate with the outer join.
    UserTurn = aliased(Message)
    spoke = exists().where(UserTurn.session_id == Session.id, UserTurn.role == "user")
    rows = db.execute(
        select(Session, func.count(Message.id), func.count(Message.id).filter(Message.role == "user"))
        .outerjoin(Message, Message.session_id == Session.id)
        .where(Session.user_id == user.id, spoke)
        .group_by(Session.id)
        .order_by(Session.last_active_at.desc())
    ).all()

    # Average score per conversation, from the feedback on the learner's turns.
    scores: dict[uuid.UUID, list[float]] = {}
    ids = [s.id for s, _, _ in rows]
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
            "message_count": n,  # Sao's lines too; the mobile app shows this
            "turns": turns,  # the learner's sentences
            "avg_score": average(scores.get(s.id, [])),
        }
        for s, n, turns in rows
    ]


@router.post("/sessions", status_code=201)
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


# Before /sessions/{session_id}, which would otherwise take "latest" for an id.
@router.get("/sessions/latest")
def latest_session(user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """The conversation the start screen offers to continue: the learner's most recent one that is
    not finished, where they said something, in the last RESUME_DAYS days. 204 when there is none."""
    UserTurn = aliased(Message)
    spoke = exists().where(UserTurn.session_id == Session.id, UserTurn.role == "user")
    s = db.scalar(
        select(Session)
        .where(
            Session.user_id == user.id,
            Session.ended_at.is_(None),
            Session.last_active_at >= resume.resume_since(utcnow()),
            spoke,
        )
        .order_by(Session.last_active_at.desc())
        .limit(1)
    )
    if not s:
        return Response(status_code=204)
    turns = db.scalar(
        select(func.count(Message.id)).where(Message.session_id == s.id, Message.role == "user")
    )
    last_reply = db.scalar(
        select(Message.text)
        .where(Message.session_id == s.id, Message.role == "assistant")
        .order_by(Message.created_at.desc())
        .limit(1)
    )
    return {
        **session_out(s, include_messages=False),
        "turns": turns or 0,
        "last_reply": resume.preview(last_reply or ""),
    }


@router.get("/sessions/{session_id}")
def get_session(session_id: uuid.UUID, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    return session_out(load_owned_session(db, session_id, user))


@router.get("/sessions/{session_id}/has-turns")
def session_has_turns(
    session_id: uuid.UUID, user: User = Depends(current_user), db: DBSession = Depends(get_db)
):
    load_owned_session(db, session_id, user, with_messages=False)
    has = db.scalar(select(exists().where(Message.session_id == session_id, Message.role == "user")))
    return {"has_turns": bool(has)}


@router.get("/sessions/{session_id}/review")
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


@router.post("/sessions/{session_id}/end", status_code=204)
def end_session(session_id: uuid.UUID, user: User = Depends(current_user), db: DBSession = Depends(get_db)):
    """The learner is done with this conversation: it is no longer offered on the start screen.
    Ending it twice keeps the first time."""
    s = load_owned_session(db, session_id, user, with_messages=False)
    if s.ended_at is None:
        s.ended_at = utcnow()
        db.commit()


@router.delete("/sessions/{session_id}", status_code=204)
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


@router.post("/sessions/{session_id}/turns")
def add_turn(
    session_id: uuid.UUID,
    text: str = Form(...),
    audio: UploadFile | None = File(None),
    lang: Lang = Form("en"),
    typed: bool = Form(False),  # typed instead of spoken: Sao gives no pronunciation tips
    user: User = Depends(current_user),
    db: DBSession = Depends(get_db),
):
    s = load_owned_session(db, session_id, user)
    text = text.strip()
    if not text:
        raise HTTPException(400, "The sentence is empty")
    data = read_audio(audio) if audio is not None else b""  # a 413 here costs no AI unit
    if settings.openai_api_key:
        limits.spend(db, user)  # before anything is saved, so a refused turn leaves no trace

    topic = TOPIC_BY_ID.get(s.topic_id, TOPICS[0])
    scenario = SCENARIO_BY_ID.get(s.scenario_id) if s.scenario_id else None
    said_at = utcnow()  # the learner spoke before Sao answers, whatever order the rows are written in

    # History from the stored messages plus the new sentence, which is saved only once Sao answers.
    history = [{"role": m.role, "content": m.text} for m in s.messages]
    history.append({"role": "user", "content": text})

    try:
        if settings.openai_api_key:
            level = latest_level(db, user)
            db.commit()  # hand the connection back to the pool while the AI answers
            if scenario:
                out = roleplay(history, scenario, lang, level, typed=typed)
            else:
                opening_line = next((m.text for m in s.messages if m.role == "assistant"), topic["starter"])
                out = chat(history, topic["name"], opening_line, lang, level, typed=typed)
        else:
            turn_index = sum(1 for m in s.messages if m.role == "assistant")
            if scenario:  # its scripted lines, in order: the scene goes on without the AI
                lines = scenario["followups"]
                out = {"reply": lines[(turn_index - 1) % len(lines)], "feedback": None}
            else:
                out = {"reply": offline_reply(topic, turn_index), "feedback": None}
    except LLMError as exc:
        # Nothing of the turn was saved: give the unit back so the learner can simply try again.
        observability.report("ai", exc)
        limits.refund(db, user)
        raise HTTPException(502, str(exc)) from exc

    user_msg = Message(session_id=s.id, role="user", text=text, created_at=said_at)
    db.add(user_msg)
    db.flush()
    if data:
        key = f"{s.id}/{user_msg.id}"
        storage.put_audio(key, data, audio.content_type or "audio/webm")
        user_msg.audio_key = key
    if not s.title:
        s.title = text[:60]

    assistant_msg = Message(session_id=s.id, role="assistant", text=out["reply"])
    db.add(assistant_msg)
    user_msg.feedback = out["feedback"]
    # Talking again makes it the latest conversation, and an unfinished one even if it was ended.
    s.last_active_at = utcnow()
    s.ended_at = None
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


@router.post("/transcribe")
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


@router.get("/audio/{key:path}")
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
