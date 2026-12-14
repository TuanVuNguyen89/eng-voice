"""The vocabulary notebook: phrases, corrected sentences and words the learner saved to review.

kind "phrase": text is the phrase, prompt its meaning.
kind "fix":    text is the corrected sentence, prompt what the learner said, note why.
kind "word":   text is a word to pronounce, prompt the pronunciation tip.
"""

import re

KINDS = ("phrase", "fix", "word")
MAX_ITEMS = 1000  # per learner
SPACES = re.compile(r"\s+")
END_PUNCT = re.compile(r"[\s.!?,;:]+$")


def key(text: str) -> str:
    """What makes two saved texts the same item: case, spacing and final punctuation are ignored.

    Matches vocabKey() in shared/vocab.js.
    """
    return END_PUNCT.sub("", SPACES.sub(" ", text.strip().lower()))
