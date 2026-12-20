export interface SoundDrill {
  word: string;
  pair?: string; // a word that is easy to confuse with it
  tip: string;
  tip_vi: string; // the same tip in Vietnamese
}

export const SOUND_PAIRS: SoundDrill[];
