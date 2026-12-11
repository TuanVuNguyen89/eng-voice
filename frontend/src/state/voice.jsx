import { createContext, useContext } from 'react';

// Sao's voice settings ({ voiceName, rate }), for every button that reads English aloud.
// Provided by the workspace from the learner's settings, so components need no voice props.
const VoiceContext = createContext({ voiceName: '', rate: 0.95 });

export const VoiceProvider = VoiceContext.Provider;
export const useVoice = () => useContext(VoiceContext);
