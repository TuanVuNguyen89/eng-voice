// The placement test, shared by web and mobile: its steps, level names, and how a result reads.

/** CEFR levels with a plain name for learners. */
export const LEVEL_NAMES = {
  A1: 'Beginner',
  A2: 'Elementary',
  B1: 'Intermediate',
  B2: 'Upper intermediate',
  C1: 'Advanced',
};

/** Practice difficulty names (Practice tab), by practice_level. */
export const PRACTICE_NAMES = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };

/** The sub-scores of a result, in display order. */
export const SCORE_NAMES = [
  ['pronunciation', 'Pronunciation'],
  ['grammar', 'Grammar'],
  ['vocabulary', 'Vocabulary'],
  ['fluency', 'Fluency'],
];

/**
 * The test as one list of steps: the sentences to read first, then the questions.
 * @param {{ reads: { id: string, level: string, text: string }[], questions: { id: string, text: string }[] }} test
 */
export function testSteps(test) {
  return [
    ...test.reads.map((r) => ({ kind: 'read', id: r.id, text: r.text })),
    ...test.questions.map((q) => ({ kind: 'question', id: q.id, text: q.text })),
  ];
}

/** The answers worth sending: trimmed, without empty ones. */
export function cleanAnswers(answers) {
  return Object.fromEntries(
    Object.entries(answers)
      .map(([id, text]) => [id, String(text ?? '').trim()])
      .filter(([, text]) => text),
  );
}

/** Adds a newly heard piece to an open answer (learners may record it in several goes). */
export function appendAnswer(previous, heard) {
  const a = String(previous ?? '').trim();
  const b = String(heard ?? '').trim();
  if (!a) return b;
  if (!b) return a;
  return `${a} ${b}`;
}

/** The sub-scores a result has (the rough rating without the AI has fewer). */
export function scoreRows(result) {
  return SCORE_NAMES.filter(([key]) => typeof result?.scores?.[key] === 'number').map(([key, label]) => ({
    key,
    label,
    value: result.scores[key],
  }));
}
