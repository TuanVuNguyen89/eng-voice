export interface ScoredWord {
  w: string;
  ok: boolean;
}

export function compareWords(
  target: string,
  said: string,
): { words: ScoredWord[]; score: number; said: string };
