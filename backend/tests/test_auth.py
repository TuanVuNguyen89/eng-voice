import base64
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.services import auth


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


def test_wrong_passwords_lock_the_username_from_that_ip_for_a_while():
    auth._failures.clear()
    req = _request("10.0.0.1")
    for i in range(auth.LOGIN_FAILURES):
        auth.check_login_allowed(req, "Ana", now=i)
        auth.record_login_failure(req, "Ana", now=i)
    with pytest.raises(HTTPException) as e:
        auth.check_login_allowed(_request("10.0.0.1"), "ana", now=20)
    assert e.value.status_code == 429 and e.value.headers["X-Limit"] == "login"
    auth.check_login_allowed(
        req.__class__(headers={"cf-connecting-ip": "10.0.0.1"}, client=None),
        "ana",
        now=auth.LOGIN_WINDOW + 10,
    )


def test_a_stranger_cannot_lock_someone_else_out():
    auth._failures.clear()
    stranger = _request("10.0.0.66")
    for i in range(auth.LOGIN_FAILURES):
        auth.record_login_failure(stranger, "ana", now=i)
    with pytest.raises(HTTPException):
        auth.check_login_allowed(stranger, "ana", now=20)
    auth.check_login_allowed(_request("10.0.0.2"), "ana", now=20)  # Ana, from her own network


def test_guessing_one_username_from_many_ips_is_still_limited():
    auth._failures.clear()
    for i in range(auth.LOGIN_FAILURES_PER_USER):
        auth.record_login_failure(_request(f"10.1.{i // 250}.{i % 250}"), "ana", now=i)
    with pytest.raises(HTTPException):
        auth.check_login_allowed(_request("10.9.9.9"), "ana", now=100)


def test_wrong_passwords_lock_the_ip_across_usernames():
    auth._failures.clear()
    req = _request("10.0.0.9")
    for i in range(auth.LOGIN_FAILURES_PER_IP):
        auth.record_login_failure(req, f"user{i}", now=i)
    with pytest.raises(HTTPException):
        auth.check_login_allowed(req, "someone-new", now=20)


def test_the_old_basic_login_ends_on_its_date(monkeypatch):
    import datetime as dt

    from app.core.config import settings

    monkeypatch.setattr(settings, "allow_basic_auth", True)
    monkeypatch.setattr(settings, "basic_auth_until", "2027-01-10")
    assert auth.basic_allowed(dt.date(2027, 1, 9))
    assert not auth.basic_allowed(dt.date(2027, 1, 10))
    monkeypatch.setattr(settings, "basic_auth_until", "")
    assert auth.basic_allowed(dt.date(2030, 1, 1))  # no end date
    monkeypatch.setattr(settings, "basic_auth_until", "10/01/2027")
    assert not auth.basic_allowed(dt.date(2026, 1, 1))  # a mistyped date: off
    monkeypatch.setattr(settings, "basic_auth_until", "2027-01-10")
    monkeypatch.setattr(settings, "allow_basic_auth", False)
    assert not auth.basic_allowed(dt.date(2026, 12, 13))  # switched off by hand


def test_two_sign_ups_for_the_same_name_at_once_give_409_not_500():
    from sqlalchemy.exc import IntegrityError

    from app.api.auth import Credentials, register

    class RacingDB:
        rolled_back = False

        def scalar(self, _query):
            return None  # the other sign-up has not committed yet

        def add(self, _row):
            pass

        def commit(self):
            raise IntegrityError("INSERT INTO users", {}, Exception("duplicate key"))

        def rollback(self):
            self.rolled_back = True

    db = RacingDB()
    with pytest.raises(HTTPException) as err:
        register(Credentials(username="minh", password="a-good-password"), _request("9.9.9.9"), db)
    assert err.value.status_code == 409
    assert db.rolled_back
