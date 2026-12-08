// Stand-in for expo-speech-recognition in unit tests: records calls and lets a test fire the
// events the phone's recognizer would send.
const listeners = new Map();

export const ExpoSpeechRecognitionModule = {
  calls: [],
  permission: { granted: true, canAskAgain: true },
  recording: true,
  addListener(name, cb) {
    if (!listeners.has(name)) listeners.set(name, new Set());
    listeners.get(name).add(cb);
    return { remove: () => listeners.get(name)?.delete(cb) };
  },
  emit(name, payload = null) {
    [...(listeners.get(name) ?? [])].forEach((cb) => cb(payload));
  },
  listenerCount: () => [...listeners.values()].reduce((n, s) => n + s.size, 0),
  reset() {
    listeners.clear();
    this.calls = [];
    this.permission = { granted: true, canAskAgain: true };
    this.recording = true;
  },
  start(options) {
    this.calls.push(['start', options]);
  },
  stop() {
    this.calls.push(['stop']);
  },
  abort() {
    this.calls.push(['abort']);
  },
  getPermissionsAsync: async () => ExpoSpeechRecognitionModule.permission,
  requestPermissionsAsync: async () => ExpoSpeechRecognitionModule.permission,
  isRecognitionAvailable: () => true,
  supportsRecording: () => ExpoSpeechRecognitionModule.recording,
  setCategoryIOS(options) {
    this.calls.push(['setCategoryIOS', options]);
  },
};
