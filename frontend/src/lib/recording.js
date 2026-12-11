// Recording the learner's voice in the browser (MediaRecorder).

// AAC in MP4 plays everywhere, iPhones included; WebM (the browser default) does not play on iOS.
const RECORDING_TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4'];

/** The best supported recording format, or '' to let the browser pick its default. */
export const recordingType = () =>
  RECORDING_TYPES.find((t) => window.MediaRecorder?.isTypeSupported?.(t)) || '';

export const canRecord = () => Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
