from app.services import review


def fb(score=None, corrections=(), tips=()):
    return {"score": score, "corrections": list(corrections), "tips": list(tips)}


def test_collect_counts_turns_words_and_average():
    stats = review.collect(
        [
            ("I goes to school.", fb(70, [{"said": "I goes", "better": "I go", "why": "I + base verb"}])),
            ("It's fun!", fb(90)),
            ("typed without feedback", None),
        ]
    )
    assert stats["turns"] == 3
    assert stats["words"] == 4 + 2 + 3
    assert stats["avg_score"] == 80
    assert stats["corrections"] == [{"said": "I goes", "better": "I go", "why": "I + base verb"}]
    assert stats["tips"] == []


def test_collect_drops_duplicates_and_broken_items():
    c = {"said": "I goes", "better": "I go"}
    t = {"word": "Three", "tip": "th"}
    stats = review.collect(
        [
            (
                "a",
                fb(corrections=[c, {"said": "i GOES", "better": "x"}, "junk", {"said": "", "better": "?"}]),
            ),
            ("b", fb(tips=[t, {"word": "three"}, {"tip": "no word"}, 5])),
        ]
    )
    assert stats["corrections"] == [{"said": "I goes", "better": "I go", "why": ""}]
    assert stats["tips"] == [{"word": "Three", "tip": "th"}]
    assert stats["avg_score"] is None


def test_collect_keeps_at_most_five_of_each():
    many = [{"said": f"s{i}", "better": f"b{i}"} for i in range(8)]
    stats = review.collect([("x", fb(corrections=many))])
    assert [c["said"] for c in stats["corrections"]] == ["s0", "s1", "s2", "s3", "s4"]


def test_build_without_ai_gives_advice_from_the_numbers():
    stats = review.collect([("Hi", fb(corrections=[{"said": "a", "better": "b"}]))])
    out = review.build(stats, None)
    assert out["ai"] is False
    assert out["overall"] == "" and out["strengths"] == [] and out["phrases"] == []
    assert "corrected sentence" in out["next_step"]

    assert "three of Sao's questions" in review.build(review.collect([("Hi", None)]), None)["next_step"]
    tips = review.collect([("Hi", fb(tips=[{"word": "ship", "tip": "short i"}]))])
    assert "pronunciation tips" in review.build(tips, None)["next_step"]
    long = review.collect([("a", None)] * 3)
    assert "new topic" in review.build(long, None)["next_step"]


def test_normalize_note_keeps_expected_fields_only():
    note = review.normalize_note(
        {
            "overall": " Good job ",
            "strengths": ["clear answers", "", 3, {"x": 1}, "a", "b"],
            "phrases": [{"phrase": "on my way", "meaning": "going there now"}, {"phrase": ""}, "junk"],
            "next_step": "Use past tense.",
            "extra": "ignored",
        }
    )
    assert note == {
        "overall": "Good job",
        "strengths": ["clear answers", "3", "a"],
        "phrases": [{"phrase": "on my way", "meaning": "going there now"}],
        "next_step": "Use past tense.",
    }
    assert review.normalize_note({"strengths": "not a list", "phrases": None}) == {
        "overall": "",
        "strengths": [],
        "phrases": [],
        "next_step": "",
    }


def test_build_with_ai_fills_a_missing_next_step():
    stats = review.collect([("Hi", None)])
    note = review.normalize_note({"overall": "Nice"})
    out = review.build(stats, note)
    assert out["ai"] is True and out["overall"] == "Nice"
    assert out["next_step"]


def test_build_records_the_language_and_advises_in_vietnamese():
    stats = review.collect([("Hi", fb(corrections=[{"said": "a", "better": "b"}]))])
    assert review.build(stats, None)["lang"] == "en"
    out = review.build(stats, None, "vi")
    assert out["lang"] == "vi" and out["next_step"].startswith("Đọc to mỗi câu đã sửa")
    ai = review.build(stats, review.normalize_note({"overall": "Tốt lắm"}), "vi")
    assert ai["lang"] == "vi" and ai["next_step"].startswith("Đọc to")
    assert set(review.NEXT_STEPS["vi"]) == set(review.NEXT_STEPS["en"])
