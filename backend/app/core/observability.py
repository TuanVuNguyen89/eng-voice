"""Error reports to Sentry, when SENTRY_DSN is set; without it everything here only prints.

No personal data is sent: no usernames, no request bodies (what learners said), no IP
addresses. Only the error, where it happened and the request's path.
"""

import os

import sentry_sdk

DSN = os.getenv("SENTRY_DSN", "").strip()
WEB_DSN = os.getenv("SENTRY_DSN_WEB", "").strip()  # the web app's project; public by design
ENVIRONMENT = os.getenv("SENTRY_ENVIRONMENT", "production")


def init() -> None:
    if not DSN:
        return
    sentry_sdk.init(
        dsn=DSN,
        environment=ENVIRONMENT,
        traces_sample_rate=0,
        max_request_body_size="never",
        # What learners said lives in request bodies and in local variables; passwords in the
        # Authorization header. None of it goes out: only a few harmless headers are kept.
        data_collection={
            "user_info": False,
            "cookies": {"mode": "off"},
            "http_headers": {"request": {"mode": "allowlist", "terms": ["user-agent", "content-type"]}},
            "http_bodies": [],
            "url_query_params": {"mode": "off"},
            "stack_frame_variables": False,
            "gen_ai": {"inputs": False, "outputs": False},
        },
    )


def report(where: str, exc: Exception) -> None:
    """An error the learner was spared (the app went on without the AI) but we want to see."""
    print(f"[{where}] {exc}", flush=True)
    if DSN:
        with sentry_sdk.new_scope() as scope:
            scope.set_tag("where", where)
            sentry_sdk.capture_exception(exc)
