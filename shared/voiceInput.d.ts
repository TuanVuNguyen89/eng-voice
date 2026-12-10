export type VoiceInputPref = 'auto' | 'browser' | 'server';
export const VOICE_INPUTS: VoiceInputPref[];

export function chooseVoiceInput(
  pref: string,
  available: { browser: boolean; server: boolean },
): 'browser' | 'server' | null;
