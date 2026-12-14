from app.content import SCENARIO_BY_ID, TOPIC_BY_ID, name_of, scenario_public


def test_topics_and_role_plays_show_by_name():
    assert name_of("daily") == "Daily routine"
    assert name_of("cafe") == "Order at a café"
    assert name_of("gone-topic") == "gone-topic"


def test_every_role_play_belongs_to_a_topic_and_hides_its_script():
    for sc in SCENARIO_BY_ID.values():
        assert sc["topic_id"] in TOPIC_BY_ID
        public = scenario_public(sc)
        assert "followups" not in public and "opening" not in public
