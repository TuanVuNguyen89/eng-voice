// Native speech helpers: the same functions as the web's frontend/src/speech.js, so screens ported
// from the web keep their logic. Text-to-speech uses expo-speech; speech-to-text uses the phone's
// own recognizer through expo-speech-recognition, which can also keep a recording of the turn.
import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule as Recognizer, type SetCategoryOptions } from 'expo-speech-recognition';
import { Platform } from 'react-native';

// ---------------------------------------------------------------------------------------------
// Audio session (iOS)

// One category for the whole app: Sao can speak and listen without the session flipping between
// calls, speech comes out of the loudspeaker (not the earpiece) and is heard with the silent
// switch on, and Bluetooth headsets work for both directions.
const IOS_AUDIO: SetCategoryOptions = {
  category: 'playAndRecord',
  categoryOptions: ['defaultToSpeaker', 'allowBluetooth', 'allowBluetoothA2DP'],
  mode: 'default',
};

/** Call once at start-up, before Sao says anything. Does nothing on Android. */
export function prepareAudio() {
  if (Platform.OS !== 'ios') return;
  try {
    Recognizer.setCategoryIOS(IOS_AUDIO);
  } catch {
    /* speech still works, only quieter routing defaults apply */
  }
}

// ---------------------------------------------------------------------------------------------
// Text to speech

export type Voice = { id: string; name: string; lang: string };

export async function englishVoices(): Promise<Voice[]> {
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    return voices
      .filter((v) => /^en/i.test(v.language))
      .map((v) => ({ id: v.identifier, name: v.name, lang: v.language }))
      .sort((a, b) => a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

/** Speaks once and resolves when finished, stopped or failed. `voiceName` is a Voice id. */
export function speak(text: string, { voiceName, rate = 0.95 }: { voiceName?: string; rate?: number } = {}) {
  return new Promise<void>((resolve) => {
    if (!text) return resolve();
    Speech.stop();
    Speech.speak(text, {
      language: 'en-US',
      voice: voiceName || undefined,
      rate: Number(rate) || 1,
      onDone: () => resolve(),
      onStopped: () => resolve(),
      onError: () => resolve(),
    });
  });
}

export function stopSpeaking() {
  Speech.stop();
}
