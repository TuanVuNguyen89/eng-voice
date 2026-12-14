import httpx
import pytest

from app.core.config import settings


@pytest.fixture
def ai(monkeypatch):
    """Points the AI client code at a fake server. Set `ai.handler` to a function(request) -> Response."""

    class Fake:
        handler = None
        requests: list[httpx.Request] = []

    fake = Fake()
    real_client = httpx.Client

    def client(*args, **kwargs):
        def handle(request: httpx.Request) -> httpx.Response:
            fake.requests.append(request)
            return fake.handler(request)

        kwargs["transport"] = httpx.MockTransport(handle)
        return real_client(*args, **kwargs)

    monkeypatch.setattr(httpx, "Client", client)
    monkeypatch.setattr(settings, "openai_api_key", "test-key")
    monkeypatch.setattr(settings, "openai_base_url", "https://ai.test/v1")
    fake.requests = []
    return fake
