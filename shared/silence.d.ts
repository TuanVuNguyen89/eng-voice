export function loudness(samples: ArrayLike<number> & Iterable<number>): number;

export const SPEECH_LEVEL: number;
export const QUIET_LEVEL: number;

export function createSilenceDetector(options: {
  silenceMs: number;
  maxMs: number;
  noSpeechMs?: number;
  startedAt: number;
}): {
  heard(): boolean;
  push(level: number, now: number): null | 'done' | 'nothing';
};
