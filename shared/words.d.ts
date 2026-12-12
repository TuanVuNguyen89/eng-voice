export interface ScoredWord {
  /** Lower case, without punctuation: what is compared and spoken. */
  w: string;
  ok: boolean;
  /** As written in the target, with capitals and punctuation. */
  text: string;
  /** A space follows this word. */
  space: boolean;
}

export function compareWords(
  target: string,
  said: string,
): { words: ScoredWord[]; score: number; said: string };
