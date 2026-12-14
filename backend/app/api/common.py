"""Small pieces several routers share."""

from typing import Literal

from fastapi import HTTPException, UploadFile

# Language of the coach's explanations (Settings -> Explanations); the conversation stays English.
Lang = Literal["en", "vi"]

MAX_AUDIO_BYTES = 15 * 1024 * 1024


def read_audio(audio: UploadFile) -> bytes:
    data = audio.file.read(MAX_AUDIO_BYTES + 1)
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(413, "The recording is too large")
    return data
