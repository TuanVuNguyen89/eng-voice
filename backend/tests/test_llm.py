import json

import httpx
import pytest

from app.services import llm


def completion(content) -> httpx.Response:
    text = content if isinstance(content, str) else json.dumps(content)
    return httpx.Response(200, json={"choices": [{"message": {"content": text}}]})


def test_chat_returns_reply_and_feedback(ai):
    ai.handler = lambda r: completion(
        {
            "reply": "Nice! What do you eat?",
            "score": "85",
            "corrections": [{"said": "I goes", "better": "I go", "why": "x"}],
            "pronunciation_tips": "not a list",
        }
    )
    out = llm.chat([{"role": "user", "content": "I goes"}], "Food", "Do you cook?")
    assert out == {
        "reply": "Nice! What do you eat?",
        "feedback": {
            "score": 85,
            "corrections": [{"said": "I goes", "better": "I go", "why": "x"}],
            "tips": [],
        },
    }
    body = json.loads(ai.requests[0].read())
    assert body["response_format"] == {"type": "json_object"}
    assert "Topic: Food" in body["messages"][0]["content"]
    assert body["messages"][-1] == {"role": "user", "content": "I goes"}


def test_chat_sends_only_the_last_twelve_messages(ai):
    ai.handler = lambda r: completion({"reply": "ok"})
    history = [{"role": "user", "content": str(i)} for i in range(20)]
    llm.chat(history, "Food", "Hi")
    body = json.loads(ai.requests[0].read())
    assert [m["content"] for m in body["messages"][1:]] == [str(i) for i in range(8, 20)]


@pytest.mark.parametrize("content", ["not json", "[1, 2]", ""])
def test_chat_rejects_a_reply_that_is_not_a_json_object(ai, content):
    ai.handler = lambda r: completion(content)
    with pytest.raises(llm.LLMError, match="unexpected format"):
        llm.chat([{"role": "user", "content": "hi"}], "Food", "Hi")


def test_chat_api_error(ai):
    ai.handler = lambda r: httpx.Response(500, text="boom")
    with pytest.raises(llm.LLMError, match="API error 500"):
        llm.chat([{"role": "user", "content": "hi"}], "Food", "Hi")


def test_review_note_sends_the_transcript_as_labelled_lines(ai):
    ai.handler = lambda r: completion({"overall": "Good", "next_step": "More"})
    out = llm.review_note(
        [{"role": "assistant", "content": "Do you cook?"}, {"role": "user", "content": "yes i cook pho"}],
        "Food",
    )
    assert out == {"overall": "Good", "next_step": "More"}
    body = json.loads(ai.requests[0].read())
    assert '"Food"' in body["messages"][0]["content"]
    assert body["messages"][1]["content"] == "Sao: Do you cook?\nLearner: yes i cook pho"


def test_chat_explains_in_english_by_default_and_vietnamese_on_request(ai):
    ai.handler = lambda r: completion({"reply": "ok"})
    llm.chat([{"role": "user", "content": "hi"}], "Food", "Hi")
    llm.chat([{"role": "user", "content": "hi"}], "Food", "Hi", lang="vi")
    en, vi = (json.loads(r.read())["messages"][0]["content"] for r in ai.requests)
    assert 'Write "why" and "tip" in English' in en and "Vietnamese" not in en.split("Topic")[1]
    assert 'Write "why" and "tip" in Vietnamese' in vi
    assert "{explain}" not in en and "{explain}" not in vi


def test_review_note_in_vietnamese_keeps_phrases_in_english(ai):
    ai.handler = lambda r: completion({"overall": "Tốt"})
    llm.review_note([{"role": "user", "content": "hi"}], "Food")
    llm.review_note([{"role": "user", "content": "hi"}], "Food", lang="vi")
    en, vi = (json.loads(r.read())["messages"][0]["content"] for r in ai.requests)
    assert "tiếng Việt" not in en
    assert "in Vietnamese (tiếng Việt)" in vi and 'keep each "phrase" in English' in vi


def test_chat_drops_corrections_and_tips_that_are_not_objects(ai):
    ai.handler = lambda r: completion(
        {
            "reply": "ok",
            "corrections": ["use 'went'", {"said": "I goes", "better": "I go", "why": ""}],
            "pronunciation_tips": [{"word": "three", "tip": "th"}, "say it slowly"],
        }
    )
    fb = llm.chat([{"role": "user", "content": "I goes"}], "Food", "Do you cook?")["feedback"]
    assert fb["corrections"] == [{"said": "I goes", "better": "I go", "why": ""}]
    assert fb["tips"] == [{"word": "three", "tip": "th"}]


def test_explain_vi_sends_the_item_and_returns_the_explanation(ai):
    ai.handler = lambda r: completion({"vi": "  Dùng 'go' với 'I'.  "})
    out = llm.explain_vi("fix", "I go to school", "I goes to school", "Use go with I.")
    assert out == "Dùng 'go' với 'I'."
    body = json.loads(ai.requests[0].read())
    assert "corrected version" in body["messages"][0]["content"]
    assert body["messages"][1]["content"] == (
        "English: I go to school\nThe learner said: I goes to school\nNote: Use go with I."
    )


def test_explain_vi_without_an_explanation_is_an_error(ai):
    ai.handler = lambda r: completion({"vi": "  "})
    with pytest.raises(llm.LLMError, match="no explanation"):
        llm.explain_vi("word", "three")
    ai.handler = lambda r: completion({"vi": "x" * 900})
    assert len(llm.explain_vi("word", "three")) == 500


def test_chat_adapts_to_the_learners_level_when_known(ai):
    ai.handler = lambda r: completion({"reply": "ok"})
    llm.chat([{"role": "user", "content": "hi"}], "Food", "Hi")
    llm.chat([{"role": "user", "content": "hi"}], "Food", "Hi", level="A2")
    plain, leveled = (json.loads(r.read())["messages"][0]["content"] for r in ai.requests)
    assert "CEFR" not in plain
    assert "about A2 (CEFR)" in leveled


SCENARIO = {
    "sao_role": "the barista",
    "learner_role": "a customer",
    "setting": "a café",
    "opening": "Hi, what can I get you?",
    "goals": ["Order a drink", "Ask for food", "Pay"],
}


def test_roleplay_stays_in_character_and_reports_goals(ai):
    ai.handler = lambda r: completion(
        {"reply": "One latte, coming up!", "goals_done": [1, "2", 7, -1, "x", 2.0], "score": 90}
    )
    out = llm.roleplay([{"role": "user", "content": "A latte please"}], SCENARIO, lang="vi", level="B1")
    assert out["reply"] == "One latte, coming up!"
    assert out["goals_done"] == [0, 1]  # 1-based from the AI, 0-based here; unknown numbers dropped
    assert out["feedback"]["score"] == 90
    system = json.loads(ai.requests[0].read())["messages"][0]["content"]
    assert "playing the barista" in system and "plays a customer" in system
    assert "1. Order a drink\n2. Ask for food\n3. Pay" in system
    assert "in Vietnamese" in system and "about B1" in system


def test_roleplay_reads_goal_numbers_written_as_floats(ai):
    ai.handler = lambda r: completion({"reply": "Sure.", "goals_done": [2.0, "3.0", 1.5, True, "nan", None]})
    assert llm.roleplay([{"role": "user", "content": "hi"}], SCENARIO)["goals_done"] == [1, 2]


def test_roleplay_without_goals_done(ai):
    ai.handler = lambda r: completion({"reply": "Sure.", "goals_done": "all"})
    assert llm.roleplay([{"role": "user", "content": "hi"}], SCENARIO)["goals_done"] == []


def test_placement_sends_both_parts(ai):
    ai.handler = lambda r: completion({"level": "B1"})
    out = llm.placement(
        [{"text": "My name is Lan.", "said": "my name is lan", "score": 100}],
        [{"question": "Tell me about you.", "said": "I am a student"}, {"question": "Why?", "said": ""}],
        lang="vi",
    )
    assert out == {"level": "B1"}
    body = json.loads(ai.requests[0].read())
    assert "CEFR" in body["messages"][0]["content"] and "tiếng Việt" in body["messages"][0]["content"]
    assert body["messages"][1]["content"] == (
        'Part 1\n- target: "My name is Lan." | heard: "my name is lan" | score: 100\n'
        "Part 2\n- Q: Tell me about you.\n  A: I am a student\n- Q: Why?\n  A: (no answer)"
    )


TIP = {"word": "ship", "tip": "Short /ɪ/."}


def test_a_spoken_message_is_a_transcript_and_keeps_its_pronunciation_tips(ai):
    ai.handler = lambda r: completion({"reply": "ok", "pronunciation_tips": [TIP]})
    out = llm.chat([{"role": "user", "content": "I like sheep"}], "Food", "Hi")
    system = json.loads(ai.requests[0].read())["messages"][0]["content"]
    assert "speech-to-text transcript" in system and "typed" not in system
    assert "{source}" not in system
    assert out["feedback"]["tips"] == [TIP]


def test_a_typed_message_gets_no_pronunciation_tips(ai):
    ai.handler = lambda r: completion({"reply": "ok", "pronunciation_tips": [TIP]})
    out = llm.chat([{"role": "user", "content": "I like sheep"}], "Food", "Hi", typed=True)
    system = json.loads(ai.requests[0].read())["messages"][0]["content"]
    assert "typed their last message" in system and "speech-to-text" not in system
    assert out["feedback"]["tips"] == []  # even when the AI gives some


def test_a_typed_role_play_message_gets_no_pronunciation_tips(ai):
    ai.handler = lambda r: completion({"reply": "ok", "goals_done": [1], "pronunciation_tips": [TIP]})
    spoken = llm.roleplay([{"role": "user", "content": "A latte"}], SCENARIO)
    typed = llm.roleplay([{"role": "user", "content": "A latte"}], SCENARIO, typed=True)
    first, second = (json.loads(r.read())["messages"][0]["content"] for r in ai.requests)
    assert "speech-to-text" in first and "typed their last message" in second
    assert "{source}" not in first and "{source}" not in second
    assert spoken["feedback"]["tips"] == [TIP] and typed["feedback"]["tips"] == []
    assert typed["goals_done"] == [0]
