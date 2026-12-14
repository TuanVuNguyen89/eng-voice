import httpx
import pytest

from app.core.config import settings
from app.services import stt


def test_sends_the_recording_and_returns_the_text(ai):
    ai.handler = lambda r: httpx.Response(200, json={"text": "  I goes to school.  "})

    assert stt.transcribe(b"abc", "turn.m4a", "audio/mp4") == "I goes to school."

    (req,) = ai.requests
    assert str(req.url) == "https://ai.test/v1/audio/transcriptions"
    assert req.headers["Authorization"] == "Bearer test-key"
    body = req.read()
    assert b'name="model"' in body and settings.openai_stt_model.encode() in body
    assert b'name="language"\r\n\r\nen' in body
    assert b'filename="turn.m4a"' in body and b"audio/mp4" in body


def test_api_error_becomes_stt_error(ai):
    ai.handler = lambda r: httpx.Response(429, text="slow down")
    with pytest.raises(stt.STTError, match="429"):
        stt.transcribe(b"abc", "turn.webm", "audio/webm")


def test_unexpected_reply_becomes_stt_error(ai):
    ai.handler = lambda r: httpx.Response(200, json={"nope": 1})
    with pytest.raises(stt.STTError, match="unexpected"):
        stt.transcribe(b"abc", "turn.webm", "audio/webm")


def test_network_failure_becomes_stt_error(ai):
    def fail(request):
        raise httpx.ConnectError("down", request=request)

    ai.handler = fail
    with pytest.raises(stt.STTError, match="Could not reach"):
        stt.transcribe(b"abc", "turn.webm", "audio/webm")


def test_needs_an_api_key(monkeypatch):
    monkeypatch.setattr(settings, "openai_api_key", "")
    with pytest.raises(stt.STTError, match="OPENAI_API_KEY"):
        stt.transcribe(b"abc", "turn.webm", "audio/webm")
