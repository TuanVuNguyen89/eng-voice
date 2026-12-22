import datetime as dt

import pytest

from app.services import srs

NOW = dt.datetime(2026, 12, 10, 14, 30, tzinfo=dt.UTC)


def test_new_item_intervals():
    # every grade a different wait, so the four buttons never offer the same thing
    assert srs.intervals(2.5, 0, 0) == {"again": 0, "hard": 1, "good": 2, "easy": 4}


def test_intervals_grow_and_stay_in_order():
    state = {"ease": 2.5, "interval": 0, "reps": 0, "lapses": 0}
    seen = []
    for _ in range(6):
        days = srs.intervals(state["ease"], state["interval"], state["reps"])
        assert days["again"] < days["hard"] < days["good"] < days["easy"]
        state = srs.schedule(**state, grade="good")
        seen.append(state["interval"])
    assert seen == [2, 3, 8, 20, 50, 125]
    assert state["reps"] == 6


def test_interval_is_capped_at_a_year():
    assert srs.intervals(3.0, 300, 9)["easy"] == srs.MAX_INTERVAL


def test_again_resets_and_counts_a_lapse():
    out = srs.schedule(2.5, 20, 4, 1, "again")
    assert out == {"ease": 2.3, "interval": 0, "reps": 0, "lapses": 2}


def test_ease_moves_with_hard_and_easy_within_bounds():
    assert srs.schedule(2.5, 3, 2, 0, "hard")["ease"] == 2.35
    assert srs.schedule(2.5, 3, 2, 0, "easy")["ease"] == 2.65
    assert srs.schedule(1.3, 3, 2, 0, "hard")["ease"] == 1.3
    assert srs.schedule(1.3, 3, 2, 0, "again")["ease"] == 1.3
    assert srs.schedule(3.0, 3, 2, 0, "easy")["ease"] == 3.0


def test_hard_is_shorter_than_good_but_at_least_a_day():
    days = srs.intervals(1.3, 1, 1)
    assert days["hard"] == 1 and days["good"] == 3
    days = srs.intervals(2.5, 10, 3)
    assert days == {"again": 0, "hard": 12, "good": 25, "easy": 32}


def test_unknown_grade():
    with pytest.raises(ValueError):
        srs.schedule(2.5, 0, 0, 0, "perfect")


def test_again_is_due_in_ten_minutes():
    assert srs.due_at(0, NOW) == NOW + dt.timedelta(minutes=10)


def test_later_days_are_due_from_local_midnight():
    # UTC: 14:30 on the 10th -> due at 00:00 UTC on the 13th.
    assert srs.due_at(3, NOW) == dt.datetime(2026, 12, 13, 0, 0, tzinfo=dt.UTC)
    # Vietnam (UTC+7, getTimezoneOffset -420): it is 21:30 on the 10th there,
    # so tomorrow starts at 00:00 local on the 11th = 17:00 UTC on the 10th.
    assert srs.due_at(1, NOW, -420) == dt.datetime(2026, 12, 10, 17, 0, tzinfo=dt.UTC)
    # New York (UTC-5, offset 300): 09:30 on the 10th; next day 00:00 local = 05:00 UTC on the 11th.
    assert srs.due_at(1, NOW, 300) == dt.datetime(2026, 12, 11, 5, 0, tzinfo=dt.UTC)
