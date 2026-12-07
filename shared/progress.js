// Labels for the 14-day progress chart, shared by the web and mobile progress cards.

// A calendar day ("2026-12-06") in the learner's own words. Noon avoids timezone date shifts.
export const dayName = (iso, opts) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', opts);

// Under the bars: "Today" for the last day, a short date for the first day of each week, else nothing.
export function axisLabel(days, i) {
  if (i === days.length - 1) return 'Today';
  if (i === 0 || i === 7) return dayName(days[i].date, { month: 'short', day: 'numeric' });
  return '';
}

// Near either edge the tooltip is anchored to that edge, so it is not cut off.
export function tipSide(i, count) {
  if (i < 2) return 'start';
  if (i > count - 3) return 'end';
  return '';
}

export const sentencesLabel = (n) => `${n} ${n === 1 ? 'sentence' : 'sentences'}`;
