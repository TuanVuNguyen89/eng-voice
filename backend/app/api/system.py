"""Server health and the settings apps read: before sign-in (error reports) and after (AI, updates)."""

from fastapi import APIRouter, Depends

from ..core import observability
from ..core.config import settings
from ..models import User
from ..services.auth import current_user

router = APIRouter(prefix="/api")


@router.get("/health")
def health():
    return {"ok": True}


@router.get("/client-config")
def client_config():
    """Settings the apps need before anyone logs in: where to send their error reports, and the
    oldest mobile app version still accepted (so an old app can ask for an update on its login
    screen too, in case the login is what changed)."""
    return {
        "sentry_dsn": observability.WEB_DSN or None,
        "environment": observability.ENVIRONMENT,
        "min_app_version": settings.min_app_version or None,
    }


@router.get("/config")
def config(user: User = Depends(current_user)):
    # The model name is deliberately not exposed to the client.
    # min_app_version: the mobile app asks the learner to update when it is older than this.
    # stt_enabled: POST /api/transcribe works, so browsers without speech recognition can still listen.
    return {
        "ai_enabled": bool(settings.openai_api_key),
        "stt_enabled": bool(settings.openai_api_key),
        "min_app_version": settings.min_app_version or None,
    }
