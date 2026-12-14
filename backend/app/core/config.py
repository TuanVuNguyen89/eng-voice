import os


class Settings:
    database_url: str = os.getenv("DATABASE_URL", "postgresql+psycopg://speak:speak@postgres:5432/speak")
    # AI: any OpenAI-compatible /chat/completions endpoint. Key stays on the server.
    openai_api_key: str = os.getenv("OPENAI_API_KEY", "")
    openai_base_url: str = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    openai_model: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    # Speech-to-text on the server (POST /api/transcribe), for browsers without built-in recognition.
    openai_stt_model: str = os.getenv("OPENAI_STT_MODEL", "gpt-4o-mini-transcribe")
    # MinIO object storage for recorded audio.
    minio_endpoint: str = os.getenv("MINIO_ENDPOINT", "minio:9000")
    minio_access_key: str = os.getenv("MINIO_ACCESS_KEY", "minioadmin")
    minio_secret_key: str = os.getenv("MINIO_SECRET_KEY", "minioadmin123")
    minio_secure: bool = os.getenv("MINIO_SECURE", "false").lower() == "true"
    minio_bucket: str = os.getenv("MINIO_BUCKET", "speak-audio")
    # Oldest mobile app version still allowed to talk to this server, e.g. "1.2.0". Empty: any version.
    min_app_version: str = os.getenv("MIN_APP_VERSION", "").strip()
    # The old login (the password itself, in a Basic header, on every request), accepted only while
    # apps move their saved logins to session tokens (see auth.basic_allowed). It stops by itself
    # on BASIC_AUTH_UNTIL (a date, Vietnam time; empty: no end); ALLOW_BASIC_AUTH=false stops it now.
    allow_basic_auth: bool = os.getenv("ALLOW_BASIC_AUTH", "true").lower() != "false"
    basic_auth_until: str = os.getenv("BASIC_AUTH_UNTIL", "2027-01-10").strip()
    # The admin console (Admin Hub) calls /api/admin/* with this bearer token. Empty: no admin API.
    admin_api_token: str = os.getenv("ADMIN_API_TOKEN", "").strip()


settings = Settings()
