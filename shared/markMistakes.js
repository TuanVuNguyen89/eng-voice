// Used by the web and mobile apps to underline what Sao corrected in a learner's message.

/**
 * Splits a learner's sentence into parts, marking the phrases Sao corrected (`said` of each
 * correction) so they can be underlined. Matching ignores case; overlapping phrases keep the first.
 * @returns {{ text: string, bad: boolean }[]}
 */
export function markMistakes(text, corrections = []) {
  const lower = text.toLowerCase();
  const ranges = [];
  for (const c of corrections) {
    const said = (c.said || '').trim().toLowerCase();
    if (!said) continue;
    const start = lower.indexOf(said);
    if (start < 0) continue;
    const end = start + said.length;
    if (ranges.some((r) => start < r.end && end > r.start)) continue;
    ranges.push({ start, end });
  }
  ranges.sort((a, b) => a.start - b.start);

  const parts = [];
  let at = 0;
  for (const r of ranges) {
    if (r.start > at) parts.push({ text: text.slice(at, r.start), bad: false });
    parts.push({ text: text.slice(r.start, r.end), bad: true });
    at = r.end;
  }
  if (at < text.length) parts.push({ text: text.slice(at), bad: false });
  return parts;
}
