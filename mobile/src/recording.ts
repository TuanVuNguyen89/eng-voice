// A turn's recording, as kept by the speech recognizer (a WAV file in the phone's cache).
import { File } from 'expo-file-system';
import type { AudioFile } from '@/api';

/** The recording in the shape the API uploads. */
export const recordingUpload = (uri: string): AudioFile => ({ uri, name: 'turn.wav', type: 'audio/wav' });

/** Removes a recording from the phone once it is uploaded or no longer needed. */
export function discardRecording(uri: string | null) {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    /* the cache is cleared by the system eventually */
  }
}
