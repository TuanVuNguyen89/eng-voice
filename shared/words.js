// Word-level comparison of a target sentence with what the recognizer heard.

// Lower-case words without punctuation, so "Hello, world!" and "hello world" compare equal.
function normWords(s) {
  return s
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

// The target's words as written: `text` keeps capitals and punctuation ("Hello," for "hello"),
// `space` says whether a space follows. A chunk with no letters ("—") joins the word before it.
function displayWords(target) {
  const out = [];
  let pending = "";
  const chunks = target.trim().split(/\s+/).filter(Boolean);
  for (const chunk of chunks) {
    const starts = [
      ...chunk.replace(/[’`]/g, "'").matchAll(/[A-Za-z0-9']+/g),
    ].map((m) => m.index);
    if (!starts.length) {
      if (out.length) out[out.length - 1].text += ` ${chunk}`;
      else pending += `${chunk} `;
      continue;
    }
    starts.forEach((start, i) => {
      const text = chunk.slice(
        i === 0 ? 0 : start,
        i + 1 < starts.length ? starts[i + 1] : chunk.length,
      );
      out.push({ text: pending + text, space: i + 1 === starts.length });
      pending = "";
    });
  }
  if (out.length) out[out.length - 1].space = false;
  return out;
}

// LCS alignment: marks each target word as matched (ok) or missing/wrong (not ok).
// Each word: w (lower case, for comparing and speaking), text (as written), space (one follows).
export function compareWords(target, said) {
  const t = normWords(target);
  const shown = displayWords(target);
  const s = normWords(said);
  const n = t.length;
  const m = s.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] =
        t[i] === s[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const words = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (t[i] === s[j]) {
      words.push({ w: t[i], ok: true, ...shown[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      words.push({ w: t[i], ok: false, ...shown[i] });
      i++;
    } else {
      j++;
    }
  }
  while (i < n) {
    words.push({ w: t[i], ok: false, ...shown[i] });
    i++;
  }
  const okCount = words.filter((x) => x.ok).length;
  return {
    words,
    score: n ? Math.round((100 * okCount) / n) : 0,
    said: s.join(" "),
  };
}
