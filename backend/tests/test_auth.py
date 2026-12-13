import base64
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app import auth


def _request(ip="1.2.3.4"):
    return SimpleNamespace(headers={"cf-connecting-ip": ip}, client=None)


def test_password_hash_round_trip():
    stored = auth.hash_password("secret123")
    assert auth.verify_password("secret123", stored)
    assert not auth.verify_password("secret124", stored)
    assert "secret123" not in stored


def test_tokens_are_random_and_only_their_hash_is_kept():
    a, b = (auth.TOKEN_PREFIX + "x" * 43, auth.TOKEN_PREFIX + "y" * 43)
    assert auth.token_hash(a) != auth.token_hash(b)
    assert len(auth.token_hash(a)) == 64
    assert auth.parse_bearer(f"Bearer {a}") == a
    assert auth.parse_bearer("Bearer not-ours") is None
    assert auth.parse_bearer("Basic abc") is None


def test_basic_header_parsing():
    header = "Basic " + base64.b64encode(b"ana:pa:ss").decode()
    assert auth.parse_basic(header) == ("ana", "pa:ss")
    assert auth.parse_basic("Basic !!!") is None
    assert auth.parse_basic("Bearer x") is None


def test_wrong_passwords_lock_the_username_for_a_while():
    auth._failures.clear()
    req = _request("10.0.0.1")
    for i in range(auth.LOGIN_FAILURES):
        auth.check_login_allowed(req, "Ana", now=i)
        auth.record_login_failure(req, "Ana", now=i)
    with pytest.raises(HTTPException) as e:
        auth.check_login_allowed(_request("10.0.0.2"), "ana", now=20)  # same name, other IP
    assert e.value.status_code == 429 and e.value.headers["X-Limit"] == "login"
    auth.check_login_allowed(_request("10.0.0.2"), "bob", now=20)  # others are fine
    auth.check_login_allowed(
        req.__class__(headers={"cf-connecting-ip": "10.0.0.3"}, client=None),
        "ana",
        now=auth.LOGIN_WINDOW + 10,
    )


def test_wrong_passwords_lock_the_ip_across_usernames():
    auth._failures.clear()
    req = _request("10.0.0.9")
    for i in range(auth.LOGIN_FAILURES):
        auth.record_login_failure(req, f"user{i}", now=i)
    with pytest.raises(HTTPException):
        auth.check_login_allowed(req, "someone-new", now=20)
