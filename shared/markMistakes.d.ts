/** The learner's sentence in parts, the phrases Sao corrected marked `bad`. */
export function markMistakes(
  text: string,
  corrections?: { said?: string }[],
): { text: string; bad: boolean }[];
