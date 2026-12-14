from app.services import placement as p


def answers(n_words: int) -> list[dict]:
    return p.collect_answers({q["id"]: " ".join(["word"] * n_words) for q in p.QUESTIONS})


def test_read_score_matches_words_in_order():
    assert p.read_score("My name is Lan.", "my name is lan") == 100
    assert p.read_score("My name is Lan.", "my name lan") == 75
    assert p.read_score("My name is Lan.", "") == 0
    assert p.read_score("", "anything") == 0


def test_score_reads_and_answers_keep_the_test_order():
    reads = p.score_reads({"r1": p.READS[0]["text"]})
    assert [r["id"] for r in reads] == ["r1", "r2", "r3", "r4"]
    assert reads[0]["score"] == 100 and reads[1]["score"] == 0 and reads[1]["said"] == ""
    qs = p.collect_answers({"q2": "Da Lat"})
    assert [a["said"] for a in qs] == ["", "Da Lat", ""]


def test_fallback_level_is_the_hardest_sentence_read_well():
    all_read = p.score_reads({r["id"]: r["text"] for r in p.READS})
    two_read = p.score_reads({r["id"]: r["text"] for r in p.READS[:2]})
    assert p.fallback(two_read, answers(10))["level"] == "A2"
    assert p.fallback(all_read, answers(10))["level"] == "B2"
    # a gap stops the climb: B1 failed, so B2 read well does not count
    gap = p.score_reads({"r1": p.READS[0]["text"], "r2": p.READS[1]["text"], "r4": p.READS[3]["text"]})
    assert p.fallback(gap, answers(10))["level"] == "A2"


def test_fallback_answer_length_nudges_the_level_within_a1_to_b2():
    two_read = p.score_reads({r["id"]: r["text"] for r in p.READS[:2]})
    assert p.fallback(two_read, answers(30))["level"] == "B1"
    assert p.fallback(two_read, answers(2))["level"] == "A1"
    nothing = p.score_reads({})
    assert p.fallback(nothing, answers(0))["level"] == "A1"
    all_read = p.score_reads({r["id"]: r["text"] for r in p.READS})
    assert p.fallback(all_read, answers(40))["level"] == "B2"  # C1 needs the AI


def test_fallback_scores_and_focus():
    reads = p.score_reads({"r1": p.READS[0]["text"]})
    out = p.fallback(reads, answers(10), "vi")
    assert out["scores"] == {"pronunciation": 25, "grammar": None, "vocabulary": None, "fluency": 40}
    assert len(out["focus"]) == 2 and out["focus"][0].startswith("Đọc to")
    good = p.fallback(p.score_reads({r["id"]: r["text"] for r in p.READS}), answers(25))
    assert good["focus"] == []


def test_normalize_keeps_valid_ai_fields_and_fills_the_rest():
    rough = p.fallback(p.score_reads({}), answers(10))
    out = p.normalize(
        {
            "level": "b1",
            "scores": {"pronunciation": 140, "grammar": "70", "vocabulary": "lots"},
            "summary": " Good ",
            "strengths": ["clear", 3, ""],
            "focus": [],
        },
        rough,
    )
    assert out["level"] == "B1"
    assert out["scores"] == {"pronunciation": 100, "grammar": 70, "vocabulary": None, "fluency": 40}
    assert out["summary"] == "Good" and out["strengths"] == ["clear"]
    assert out["focus"] == rough["focus"]
    assert p.normalize({"level": "Z9"}, rough)["level"] == rough["level"]


def test_build_adds_the_practice_level():
    rating = p.normalize({"level": "B2"}, p.fallback(p.score_reads({}), answers(0)))
    out = p.build(rating, True, "en")
    assert out["practice_level"] == 3 and out["ai"] is True and out["lang"] == "en"


def test_a_rough_estimate_keeps_an_earlier_ai_level():
    assert p.keeps_earlier(False, {"ai": True, "level": "B1"})
    assert not p.keeps_earlier(False, {"ai": False, "level": "A1"})  # rough replaces rough
    assert not p.keeps_earlier(False, None)  # a first test is saved even without the AI
    assert not p.keeps_earlier(True, {"ai": True, "level": "B1"})  # a new AI rating always saves
