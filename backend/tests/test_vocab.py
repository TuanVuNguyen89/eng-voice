import pytest

from app.services.vocab import key


@pytest.mark.parametrize(
    "a,b",
    [
        ("I go to school.", "i go to school"),
        ("  How   are you?! ", "how are you"),
        ("It's\tfine", "it's fine"),
    ],
)
def test_key_ignores_case_spacing_and_final_punctuation(a, b):
    assert key(a) == b


def test_key_keeps_inner_punctuation():
    assert key("Well, I think so.") == "well, i think so"
