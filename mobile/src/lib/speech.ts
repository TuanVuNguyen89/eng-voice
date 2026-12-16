// Native speech helpers: the same functions as the web's frontend/src/speech.js, so screens ported
// from the web keep their logic. Text-to-speech uses expo-speech; speech-to-text uses the phone's
// own recognizer through expo-speech-recognition, which can also keep a recording of the turn.
import { setAudioModeAsync } from 'expo-audio';
import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule as Recognizer, type SetCategoryOptions } from 'expo-speech-recognition';
import { Platform } from 'react-native';

import { silenceBeforeSend } from '@shared/turnLogic';
import i18n from '@/lib/i18n';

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

/** Call once at start-up, before Sao says anything. */
export function prepareAudio() {
  // expo-audio (replaying recordings) keeps its own idea of the session: give it the same one,
  // so playing a recording does not switch the phone to a mode where Sao cannot be heard.
  setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true, interruptionMode: 'doNotMix' }).catch(
    () => {},
  );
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

// iPhones also list sound-effect voices (Bahh, Bells, Bubbles...) and the old Eloquence voices
// (Grandma, Rocko...): fun, but no model for learners.
const NOVELTY = /^com\.apple\.(speech\.synthesis\.voice|eloquence)\./;

export async function englishVoices(): Promise<Voice[]> {
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    return voices
      .filter((v) => /^en/i.test(v.language) && !NOVELTY.test(v.identifier))
      .map((v) => ({
        id: v.identifier,
        name: v.quality === Speech.VoiceQuality.Enhanced ? `${v.name} (Enhanced)` : v.name,
        lang: v.language,
      }))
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

// ---------------------------------------------------------------------------------------------
// Speech to text

export function hasRecognition() {
  try {
    return Recognizer.isRecognitionAvailable();
  } catch {
    return false;
  }
}

// While the system's permission dialog is up, the app is briefly "inactive" (iOS) or in the
// "background" (Android): that is not the learner leaving.
let asking = 0;

/** Whether the microphone permission dialog is open right now. */
export const askingForMic = () => asking > 0;

/** Asks for the microphone and speech recognition once; true when both are allowed. */
export async function ensureMicPermission() {
  const current = await Recognizer.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  asking += 1;
  try {
    return (await Recognizer.requestPermissionsAsync()).granted;
  } finally {
    asking -= 1;
  }
}

/** Turns an error code into a sentence the learner can act on, in the app's language. */
export function micErrorMessage(code: string) {
  if (i18n.exists(`voice.phone.${code}`)) return i18n.t(`voice.phone.${code}`);
  if (i18n.exists(`voice.${code}`)) return i18n.t(`voice.${code}`);
  return i18n.t('voice.unknown', { code });
}

// expo-speech-recognition reports loudness from -2 to 10; below 0 is silence.
const toLevel = (value: number) => Math.max(0, Math.min(1, value / 8));

// Errors that only mean "nothing was said in this stretch": keep listening.
const HARMLESS = new Set(['no-speech', 'speech-timeout', 'aborted', 'nomatch']);

// The phone has one recognizer: starting a new listener ends the one before it.
let active: { stop(): void } | null = null;

type Subscription = { remove(): void };

function claim(owner: { stop(): void }) {
  if (active && active !== owner) active.stop();
  active = owner;
}

function release(owner: { stop(): void }) {
  if (active === owner) active = null;
}

export type TurnListener = {
  /** Starts listening; asks for permission first. Problems arrive through onError. */
  start(): Promise<void>;
  /** Sends what was heard right away. */
  finish(): void;
  /** Stops without sending. */
  stop(): void;
  isRunning(): boolean;
};

export type TurnListenerOptions = {
  silenceMs?: number;
  pauseMs?: number;
  /** Keep a WAV recording of the turn and pass its file uri to onFinal (null when unavailable). */
  record?: boolean;
  onPartial?: (text: string) => void;
  onFinal?: (text: string, audioUri: string | null) => void;
  onError?: (code: string) => void;
  /** Loudness of the learner's voice from 0 to 1, about 10 times a second. */
  onLevel?: (level: number) => void;
  /**
   * Called with every recording file the turn will not use (a silent session, a turn split over
   * several sessions, a stopped turn), so the caller can delete it. The one passed to onFinal is
   * the caller's to delete.
   */
  onDiscard?: (audioUri: string) => void;
};

/**
 * Turn-based listener, like the web's: keeps listening across pauses and calls onFinal(text) only
 * after the learner has been silent long enough (silenceMs after a complete-looking phrase,
 * pauseMs after one that trails off). The phone's recognizer ends sessions on its own (iOS after
 * about a minute, some Android phones after a silence); the listener then quietly starts a new one.
 */
export function createTurnListener({
  silenceMs,
  pauseMs,
  record = false,
  onPartial,
  onFinal,
  onError,
  onLevel,
  onDiscard,
}: TurnListenerOptions): TurnListener {
  let running = false;
  let finishing = false;
  let committed = '';
  let hypothesis = '';
  let timer: ReturnType<typeof setTimeout> | undefined;
  let subscriptions: Subscription[] = [];

  // Recording: each recognizer session writes its own file. A turn keeps its recording only when
  // all the speech landed in one session, which is nearly always the case.
  let sessionUri: string | null = null;
  let sessionHeard = false;
  let spokenFiles: string[] = [];
  let sessionStartedAt = 0;
  let quickEnds = 0;

  const current = () => `${committed} ${hypothesis}`.trim();

  function arm() {
    clearTimeout(timer);
    const wait = silenceBeforeSend(current(), { silenceMs, pauseMs });
    if (wait !== null) timer = setTimeout(finish, wait); // null: nothing said yet, wait as long as needed
  }

  function unsubscribe() {
    subscriptions.forEach((s) => s.remove());
    subscriptions = [];
  }

  function discard(uris: (string | null)[]) {
    for (const uri of uris) if (uri) onDiscard?.(uri);
  }

  function closeSession() {
    if (sessionHeard && sessionUri) spokenFiles.push(sessionUri);
    else discard([sessionUri]); // nothing heard: about a minute of silence nobody will play
    sessionUri = null;
    sessionHeard = false;
  }

  function fail(code: string) {
    stop();
    onError?.(code);
  }

  function launch() {
    sessionStartedAt = Date.now();
    Recognizer.start({
      lang: 'en-US',
      interimResults: true,
      continuous: true,
      maxAlternatives: 1,
      iosCategory: IOS_AUDIO,
      recordingOptions:
        record && supportsRecording()
          ? { persist: true, outputSampleRate: 16000, outputEncoding: 'pcmFormatInt16' }
          : undefined,
      volumeChangeEventOptions: { enabled: Boolean(onLevel), intervalMillis: 100 },
    });
  }

  function subscribe() {
    subscriptions = [
      Recognizer.addListener('result', (e) => {
        if (!running) return;
        const text = e.results[0]?.transcript?.trim() ?? '';
        if (text) sessionHeard = true;
        if (e.isFinal) {
          committed = `${committed} ${text}`.trim();
          hypothesis = '';
        } else {
          hypothesis = text;
        }
        quickEnds = 0;
        if (!finishing) {
          onPartial?.(current());
          arm();
        }
      }),
      Recognizer.addListener('audiostart', (e) => {
        sessionUri = e.uri ?? null;
      }),
      Recognizer.addListener('audioend', (e) => {
        if (e.uri) sessionUri = e.uri;
      }),
      Recognizer.addListener('volumechange', (e) => {
        if (running && !finishing) onLevel?.(toLevel(e.value));
      }),
      Recognizer.addListener('error', (e) => {
        if (!running || HARMLESS.has(e.error)) return; // a restart follows on "end"
        if (finishing) return; // the turn is already being sent
        fail(e.error);
      }),
      Recognizer.addListener('end', () => {
        if (!running) return;
        // Words still in flight belong to the turn.
        if (hypothesis) {
          committed = `${committed} ${hypothesis}`.trim();
          hypothesis = '';
        }
        closeSession();
        if (finishing) return deliver();
        // Restart sessions the phone ended on its own, but not in a tight loop.
        quickEnds = Date.now() - sessionStartedAt < 1000 ? quickEnds + 1 : 0;
        if (quickEnds >= 3) return fail('keeps-stopping');
        try {
          launch();
        } catch {
          fail('keeps-stopping');
        }
      }),
    ];
  }

  let deliverTimer: ReturnType<typeof setTimeout> | undefined;

  function deliver() {
    clearTimeout(deliverTimer);
    if (!running) return;
    const text = current();
    const audio = spokenFiles.length === 1 ? spokenFiles[0] : null;
    if (!audio) discard(spokenFiles); // speech split over several files: none of them is the turn
    spokenFiles = [];
    stop();
    onFinal?.(text, audio);
  }

  function finish() {
    if (!running || finishing) return;
    finishing = true;
    clearTimeout(timer);
    onLevel?.(0);
    // Stop (not abort) so the last words and the recording file are completed; "end" delivers.
    // If the phone never says "end", send what we have anyway.
    deliverTimer = setTimeout(deliver, 1500);
    try {
      Recognizer.stop();
    } catch {
      deliver();
    }
  }

  function stop() {
    const wasRunning = running;
    running = false;
    finishing = false;
    clearTimeout(timer);
    clearTimeout(deliverTimer);
    unsubscribe();
    release(listener);
    // A stopped (or failed) turn keeps no recording.
    discard([...spokenFiles, sessionUri]);
    spokenFiles = [];
    sessionUri = null;
    sessionHeard = false;
    if (wasRunning) {
      onLevel?.(0);
      try {
        Recognizer.abort();
      } catch {
        /* already stopped */
      }
    }
  }

  const listener: TurnListener = {
    async start() {
      claim(listener);
      let allowed: boolean;
      try {
        allowed = await ensureMicPermission();
      } catch {
        allowed = false; // the phone could not even say: treat it like a refusal, never hang
      }
      if (!allowed) {
        release(listener);
        return onError?.('not-allowed');
      }
      if (active !== listener) return; // something else took over while the dialog was open
      committed = '';
      hypothesis = '';
      spokenFiles = [];
      sessionUri = null;
      sessionHeard = false;
      quickEnds = 0;
      finishing = false;
      running = true;
      subscribe();
      try {
        launch();
      } catch (err) {
        fail(err instanceof Error ? err.message : String(err));
      }
    },
    finish,
    stop,
    isRunning: () => running,
  };
  return listener;
}

/** Whether the phone can keep a recording while recognizing (Android 13+ and iOS). */
export function supportsRecording() {
  try {
    return Recognizer.supportsRecording();
  } catch {
    return false;
  }
}

/** Stops any listening in progress (for leaving a screen while listenOnce is waiting). */
export function stopListening() {
  active?.stop();
}

/** One sentence of recognition for Practice and Fix mistakes. Rejects with a readable Error. */
export function listenOnce({ onLevel }: { onLevel?: (level: number) => void } = {}) {
  return new Promise<string>((resolve, reject) => {
    let subscriptions: Subscription[] = [];
    let settled = false;

    const owner = {
      stop() {
        settle(() => reject(new Error(micErrorMessage('no-speech'))), true);
      },
    };

    function settle(done: () => void, abort: boolean) {
      if (settled) return;
      settled = true;
      subscriptions.forEach((s) => s.remove());
      subscriptions = [];
      release(owner);
      onLevel?.(0);
      if (abort) {
        try {
          Recognizer.abort();
        } catch {
          /* already stopped */
        }
      }
      done();
    }

    (async () => {
      claim(owner);
      const allowed = await ensureMicPermission().catch(() => false);
      if (!allowed) {
        return settle(() => reject(new Error(micErrorMessage('not-allowed'))), false);
      }
      if (settled || active !== owner) return;
      let heard = '';
      subscriptions = [
        Recognizer.addListener('result', (e) => {
          heard = e.results[0]?.transcript?.trim() || heard;
          if (e.isFinal && heard) settle(() => resolve(heard), true);
        }),
        Recognizer.addListener('volumechange', (e) => onLevel?.(toLevel(e.value))),
        Recognizer.addListener('error', (e) => {
          if (e.error === 'aborted') return;
          const message = micErrorMessage(HARMLESS.has(e.error) ? 'no-speech' : e.error);
          settle(() => reject(new Error(message)), false);
        }),
        Recognizer.addListener('end', () => {
          settle(() => (heard ? resolve(heard) : reject(new Error(micErrorMessage('no-speech')))), false);
        }),
      ];
      try {
        Recognizer.start({
          lang: 'en-US',
          interimResults: true, // lets a final-looking result arrive sooner on iOS
          continuous: false,
          maxAlternatives: 1,
          iosCategory: IOS_AUDIO,
          volumeChangeEventOptions: { enabled: Boolean(onLevel), intervalMillis: 100 },
        });
      } catch (err) {
        settle(() => reject(err instanceof Error ? err : new Error(String(err))), false);
      }
    })();
  });
}
