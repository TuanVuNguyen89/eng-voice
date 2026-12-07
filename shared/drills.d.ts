export interface SoundDrill {
  word: string;
  pair?: string; // a word that is easy to confuse with it
  tip: string;
}

export const SOUND_PAIRS: SoundDrill[];
