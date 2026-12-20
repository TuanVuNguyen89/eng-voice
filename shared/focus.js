// What a practice sentence trains ("stress in 'recommend'", "/θ/ in 'think'"), as the server's
// content writes it in English, said in the learner's explanation language. The quoted words and
// the sounds stay as they are; anything unknown is shown in English rather than half-translated.

const WHOLE = {
  'rising intonation in questions': 'lên giọng ở cuối câu hỏi',
  'stress in a question': 'nhấn giọng trong câu hỏi',
  '/p/ with a puff of air': '/p/ có bật hơi',
};

// Applied in order to the text, once " vs " and " and " are "và".
const RULES = [
  [/^stress in (.+)$/, 'trọng âm của $1'],
  [/^linking in (.+)$/, 'nối âm trong $1'],
  [/^consonant cluster in (.+)$/, 'cụm phụ âm trong $1'],
  [/^schwa in (.+)$/, 'âm /ə/ trong $1'],
  [/^long vowel in (.+)$/, 'nguyên âm dài trong $1'],
  [/^long vowel (\/\S+\/)$/, 'nguyên âm dài $1'],
  [/^final (.+?) sound$/, 'âm cuối $1'],
  [/^final (.+?) in (.+)$/, 'âm cuối $1 trong $2'],
  [/^(\/.+\/) sounds$/, 'các âm $1'],
  [/^(\/.+\/) in (.+)$/, 'âm $1 trong $2'],
];

/**
 * @param {string} focus a sample's focus, in English
 * @param {string} lang 'vi' or 'en'
 * @returns {string}
 */
export function focusText(focus, lang) {
  if (!focus || lang !== 'vi') return focus;
  if (WHOLE[focus]) return WHOLE[focus];
  const text = focus.replace(/ (vs|and) /g, ' và ');
  for (const [pattern, replacement] of RULES) {
    if (pattern.test(text)) return text.replace(pattern, replacement);
  }
  return focus;
}
