from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app import admin, auth, limits
from app.config import settings

TOKEN = "t" * 40


def _request(ip="1.2.3.4"):
    return SimpleNamespace(headers={"cf-connecting-ip": ip}, client=None)


def test_no_admin_api_without_a_long_enough_token(monkeypatch):
    for value in ("", "short-token"):
        monkeypatch.setattr(settings, "admin_api_token", value)
        with pytest.raises(HTTPException) as e:
            admin.require_admin(_request(), f"Bearer {value}")
        assert e.value.status_code == 404


def test_only_the_right_token_gets_in(monkeypatch):
    auth._failures.clear()
    monkeypatch.setattr(settings, "admin_api_token", TOKEN)
    assert admin.require_admin(_request(), f"Bearer {TOKEN}") is None
    assert admin.require_admin(_request(), f"bearer  {TOKEN} ") is None
    for header in (None, "", f"Basic {TOKEN}", f"Bearer {TOKEN}x", "Bearer " + "t" * 39):
        with pytest.raises(HTTPException) as e:
            admin.require_admin(_request(), header)
        assert e.value.status_code == 401


def test_wrong_tokens_lock_the_address_for_a_while(monkeypatch):
    auth._failures.clear()
    monkeypatch.setattr(settings, "admin_api_token", TOKEN)
    for _ in range(auth.LOGIN_FAILURES):
        with pytest.raises(HTTPException):
            admin.require_admin(_request("10.9.9.9"), "Bearer guess")
    # Even the right token waits now, from that address only.
    with pytest.raises(limits.LimitReached):
        admin.require_admin(_request("10.9.9.9"), f"Bearer {TOKEN}")
    assert admin.require_admin(_request("10.9.9.8"), f"Bearer {TOKEN}") is None
    auth._failures.clear()


def test_topics_and_role_plays_show_by_name():
    assert admin._name("daily") == "Daily routine"
    assert admin._name("cafe") == "Order at a café"
    assert admin._name("gone-topic") == "gone-topic"
