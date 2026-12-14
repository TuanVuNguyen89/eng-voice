import datetime as dt

from app.services import limits


def test_burst_window_allows_the_limit_then_refuses_until_it_slides():
    key = ("test", "burst")
    limits._recent.pop(key, None)
    assert all(limits._within(key, 3, 60, t) for t in (0, 1, 2))
    assert not limits._within(key, 3, 60, 30)
    assert limits._within(key, 3, 60, 60.5)  # the first one left the window


def test_zero_turns_a_limit_off():
    assert all(limits._within(("test", "off"), 0, 60, t) for t in range(100))


def test_days_run_on_vietnam_time():
    # 17:30 UTC is 00:30 the next day in Vietnam
    assert limits.today(dt.datetime(2026, 12, 12, 17, 30, tzinfo=dt.UTC)) == dt.date(2026, 12, 13)
    assert limits.today(dt.datetime(2026, 12, 12, 16, 30, tzinfo=dt.UTC)) == dt.date(2026, 12, 12)


def test_limit_reached_tells_apps_which_limit():
    e = limits.LimitReached("day", limits.DAY_MESSAGE)
    assert e.status_code == 429
    assert e.headers["X-Limit"] == "day"


def _user(plan, until=None):
    from app.models import User

    return User(username="t", password_hash="x", plan=plan, plan_until=until)


def test_premium_counts_only_until_it_ends():
    now = dt.datetime(2026, 12, 12, tzinfo=dt.UTC)
    assert limits.plan_of(_user("free"), now) == "free"
    assert limits.plan_of(_user("premium"), now) == "premium"  # no end date
    assert limits.plan_of(_user("premium", now + dt.timedelta(days=1)), now) == "premium"
    assert limits.plan_of(_user("premium", now - dt.timedelta(seconds=1)), now) == "free"
    assert limits.plan_of(_user("something-else"), now) == "free"


def test_daily_budget_follows_the_plan():
    assert limits.daily_limit(_user("free")) == limits.PER_DAY["free"]
    assert limits.daily_limit(_user("premium")) == limits.PER_DAY["premium"]
    assert limits.PER_DAY["premium"] > limits.PER_DAY["free"]


def test_day_limit_says_the_plan():
    assert limits.LimitReached("day", limits.DAY_MESSAGE, "free").headers["X-Plan"] == "free"
    assert "X-Plan" not in limits.LimitReached("minute", limits.MINUTE_MESSAGE).headers
