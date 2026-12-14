// The mobile app's API client: the shared createApi() pointed at the real server.
// For a local backend, start Expo with EXPO_PUBLIC_API_ORIGIN=http://<your computer's IP>:8080.
import { createApi, type ApiError } from '@shared/apiClient';
import i18n from '@/lib/i18n';

export const API_ORIGIN = process.env.EXPO_PUBLIC_API_ORIGIN || 'https://eng.ntuanvu89.id.vn';

/** The privacy policy page, in the app's language. */
export const privacyUrl = (lang: string) => `${API_ORIGIN}/privacy?lang=${lang}`;

// A recording as React Native's FormData expects it: a file on the phone.
export interface AudioFile {
  uri: string;
  name: string; // e.g. turn.m4a
  type: string; // e.g. audio/mp4
}

export const api = createApi<AudioFile>({
  origin: API_ORIGIN,
  // React Native's FormData takes { uri, name, type } in place of a Blob.
  appendAudio: (form, file) => form.append('audio', file as unknown as Blob),
  limitMessage: (which) => i18n.t(`limit.${which}`),
});

// True when the server answered "not signed in", as opposed to no answer at all (offline).
export const isAuthError = (e: unknown) => (e as ApiError)?.status === 401;
