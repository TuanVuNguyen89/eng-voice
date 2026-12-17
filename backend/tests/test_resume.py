import datetime as dt

from app.services import resume


def test_offers_conversations_from_the_last_seven_days():
    now = dt.datetime(2026, 12, 17, 12, tzinfo=dt.UTC)
    since = resume.resume_since(now)
    assert since == dt.datetime(2026, 12, 10, 12, tzinfo=dt.UTC)
    assert now - dt.timedelta(days=6, hours=23) >= since
    assert now - dt.timedelta(days=7, minutes=1) < since


def test_preview_keeps_a_short_line():
    assert resume.preview("What do you usually eat for lunch?") == "What do you usually eat for lunch?"


def test_preview_puts_it_on_one_line():
    assert resume.preview("  Nice!\n\nWhat   about you? ") == "Nice! What about you?"


def test_preview_cuts_a_long_line_at_a_word():
    text = "That sounds like a lovely weekend, " * 6
    out = resume.preview(text, limit=40)
    assert len(out) <= 40
    assert out.endswith("…")
    assert out == "That sounds like a lovely weekend…"  # no half word, no dangling comma


def test_preview_of_nothing_is_empty():
    assert resume.preview("") == ""
    assert resume.preview(None) == ""
