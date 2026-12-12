import assert from "node:assert/strict";
import { test } from "node:test";
import { compareWords } from "../words.js";

test("a perfect read scores 100, ignoring case and punctuation", () => {
  const r = compareWords("Hello, world!", "hello world");
  assert.equal(r.score, 100);
  assert.deepEqual(
    r.words.map((w) => w.ok),
    [true, true],
  );
});

test("a missed word is marked and lowers the score", () => {
  const r = compareWords("I like green tea", "I like tea");
  assert.equal(r.score, 75);
  assert.deepEqual(
    r.words.filter((w) => !w.ok).map((w) => w.w),
    ["green"],
  );
});

test("extra words the learner said are not counted against them", () => {
  assert.equal(compareWords("good morning", "um good uh morning").score, 100);
});

test("curly apostrophes match straight ones", () => {
  assert.equal(compareWords("I’m fine", "I'm fine").score, 100);
});

test("an empty target scores 0 instead of dividing by zero", () => {
  assert.equal(compareWords("", "anything").score, 0);
});

test("said is returned normalised", () => {
  assert.equal(compareWords("hi", "Hi, THERE!").said, "hi there");
});

test("words keep their capitals and punctuation for display", () => {
  const r = compareWords(
    "I catch the bus at 8:30, every morning.",
    "i catch the bus",
  );
  assert.deepEqual(
    r.words.map((w) => w.text),
    ["I", "catch", "the", "bus", "at", "8:", "30,", "every", "morning."],
  );
  assert.equal(
    r.words.map((w) => w.text + (w.space ? " " : "")).join(""),
    "I catch the bus at 8:30, every morning.",
  );
  assert.equal(r.words[0].w, "i");
});

test("display words: hyphens, dashes and leading quotes", () => {
  const r = compareWords("“Well-known” — she said.", "well known she said");
  assert.equal(r.score, 100);
  assert.equal(
    r.words.map((w) => w.text + (w.space ? " " : "")).join(""),
    "“Well-known” — she said.",
  );
});
