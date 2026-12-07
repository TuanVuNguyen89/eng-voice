export const SILENCE_MS: number;
export const PAUSE_MS: number;

export function silenceBeforeSend(
  text: string,
  options?: { silenceMs?: number; pauseMs?: number },
): number | null;
