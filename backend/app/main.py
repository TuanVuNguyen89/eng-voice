"""The Sao API: a FastAPI app made of one router per feature (see app/api).

Layout:
    core/      settings, database, error reports
    models.py  database tables
    content/   conversation topics and role-plays
    services/  the logic: sign-in, plans and limits, AI, speech, storage, scoring
    api/       HTTP routes, one module per feature
    cli/       admin commands run on the server
"""

from fastapi import FastAPI

from .api import account, admin, auth, conversations, notebook, placement, practice, progress, system
from .core import observability
from .core.db import init_db
from .services import storage

observability.init()  # before the app, so Sentry hooks into FastAPI (only with SENTRY_DSN)
app = FastAPI(title="Speak English API")

for module in (system, auth, account, conversations, practice, notebook, placement, progress, admin):
    app.include_router(module.router)


@app.on_event("startup")
def on_startup() -> None:
    init_db()
    storage.ensure_bucket()
