// A turn's recording: uploading the one the speech recognizer kept (a WAV file in the phone's
// cache), and downloading saved ones to replay them.
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { api, type AudioFile } from '@/lib/api';
import { playableOn, sniffAudio, type AudioFormat } from '@/lib/audioFormat';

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

/**
 * Downloads a saved recording (an /api/audio/... path) into the cache and returns a local file the
 * phone can play, or null when the phone cannot play its format (old WebM recordings on iPhone).
 * The phone's player needs the file first: the server streams recordings without byte ranges,
 * and the right file extension tells the player the format.
 */
export async function downloadRecording(path: string): Promise<string | null> {
  const name = `clip-${path.replace(/[^a-z0-9]/gi, '').slice(-48)}`;
  for (const ext of ['wav', 'm4a', 'webm']) {
    const cached = new File(Paths.cache, `${name}.${ext}`);
    if (cached.exists) return playableOn(ext as AudioFormat, Platform.OS) ? cached.uri : null;
  }
  const file = await File.downloadFileAsync(api.absoluteUrl(path), new File(Paths.cache, name), {
    headers: api.authHeaders(),
    idempotent: true,
  });
  const format = sniffAudio(file.bytesSync().subarray(0, 16));
  if (!playableOn(format, Platform.OS)) {
    file.delete();
    return null;
  }
  const ext = format === 'unknown' ? 'wav' : format;
  file.rename(`${name}.${ext}`);
  return new File(Paths.cache, `${name}.${ext}`).uri;
}
