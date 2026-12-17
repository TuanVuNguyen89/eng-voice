import time

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import settings


class Base(DeclarativeBase):
    pass


engine = create_engine(settings.database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db(retries: int = 30, delay: float = 2.0) -> None:
    """Create tables once PostgreSQL accepts connections (compose starts it in parallel)."""
    from .. import models  # noqa: F401  (registers the models on Base)

    for attempt in range(1, retries + 1):
        try:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            Base.metadata.create_all(engine)
            # Conversations with no learner turn (opened but never spoken) are not history.
            with engine.begin() as conn:
                conn.execute(
                    text(
                        "DELETE FROM sessions s WHERE NOT EXISTS ("
                        "SELECT 1 FROM messages m WHERE m.session_id = s.id AND m.role = 'user')"
                    )
                )
            # Migration for databases created before accounts existed.
            with engine.begin() as conn:
                conn.execute(
                    text(
                        "ALTER TABLE sessions ADD COLUMN IF NOT EXISTS "
                        "user_id uuid REFERENCES users(id) ON DELETE CASCADE"
                    )
                )
                conn.execute(text("CREATE INDEX IF NOT EXISTS ix_sessions_user_id ON sessions (user_id)"))
                # Conversation reviews (added later than the table).
                conn.execute(text("ALTER TABLE sessions ADD COLUMN IF NOT EXISTS review jsonb"))
                # Role-play conversations.
                conn.execute(text("ALTER TABLE sessions ADD COLUMN IF NOT EXISTS scenario_id varchar(64)"))
                conn.execute(text("ALTER TABLE sessions ADD COLUMN IF NOT EXISTS goals_done jsonb"))
                # "Continue where you left off": last activity (from the last message) and an end mark.
                conn.execute(text("ALTER TABLE sessions ADD COLUMN IF NOT EXISTS last_active_at timestamptz"))
                conn.execute(
                    text(
                        "UPDATE sessions s SET last_active_at = COALESCE("
                        "(SELECT max(m.created_at) FROM messages m WHERE m.session_id = s.id), s.created_at) "
                        "WHERE last_active_at IS NULL"
                    )
                )
                conn.execute(text("ALTER TABLE sessions ALTER COLUMN last_active_at SET DEFAULT now()"))
                conn.execute(text("ALTER TABLE sessions ALTER COLUMN last_active_at SET NOT NULL"))
                conn.execute(text("ALTER TABLE sessions ADD COLUMN IF NOT EXISTS ended_at timestamptz"))
                conn.execute(
                    text(
                        "CREATE INDEX IF NOT EXISTS ix_sessions_user_active "
                        "ON sessions (user_id, last_active_at DESC)"
                    )
                )
                # Plans (free / premium) and their daily AI budgets.
                conn.execute(
                    text(
                        "ALTER TABLE users ADD COLUMN IF NOT EXISTS plan varchar(16) NOT NULL DEFAULT 'free'"
                    )
                )
                conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS plan_until timestamptz"))
                # Feedback handled in the admin console.
                conn.execute(
                    text(
                        "ALTER TABLE feedback ADD COLUMN IF NOT EXISTS "
                        "status varchar(16) NOT NULL DEFAULT 'new'"
                    )
                )
                conn.execute(
                    text("ALTER TABLE feedback ADD COLUMN IF NOT EXISTS admin_note text NOT NULL DEFAULT ''")
                )
                conn.execute(text("ALTER TABLE feedback ADD COLUMN IF NOT EXISTS handled_at timestamptz"))
            # Signed-in devices that have not been used for too long.
            with engine.begin() as conn:
                conn.execute(text("DELETE FROM auth_sessions WHERE expires_at < now()"))
            return
        except Exception as exc:  # noqa: BLE001
            if attempt == retries:
                raise
            print(f"[db] waiting for PostgreSQL ({attempt}/{retries}): {exc}", flush=True)
            time.sleep(delay)
