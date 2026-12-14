"""Speech-to-text through an OpenAI-compatible /audio/transcriptions endpoint.

Used by browsers that have no built-in speech recognition (e.g. Firefox): they record the
learner and send the audio here instead.
"""

import httpx

from ..core.config import settings


class STTError(Exception):
    pass


# Transcription models quietly fix grammar. Sao's feedback needs the learner's own words.
PROMPT = (
    "A Vietnamese learner practising spoken English. Transcribe exactly what is said, "
    "keeping grammar mistakes and unfinished sentences as they are."
)


def transcribe(data: bytes, filename: str, content_type: str) -> str:
    """Returns the English text in the recording ('' if nothing was said)."""
    if not settings.openai_api_key:
        raise STTError("The server has no OPENAI_API_KEY")
    try:
        with httpx.Client(timeout=60.0) as client:
            res = client.post(
                f"{settings.openai_base_url}/audio/transcriptions",
                headers={"Authorization": f"Bearer {settings.openai_api_key}"},
                data={
                    "model": settings.openai_stt_model,
                    "language": "en",
                    "response_format": "json",
                    "prompt": PROMPT,
                },
                files={"file": (filename, data, content_type)},
            )
    except httpx.HTTPError as exc:
        raise STTError(f"Could not reach the speech service: {exc}") from exc

    if res.status_code >= 400:
        raise STTError(f"Speech service error {res.status_code}: {res.text[:200]}")
    try:
        return str(res.json()["text"]).strip()
    except (KeyError, ValueError, TypeError) as exc:
        raise STTError("The speech service returned an unexpected format") from exc
