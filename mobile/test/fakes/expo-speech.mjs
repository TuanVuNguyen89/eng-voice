// Stand-in for expo-speech in unit tests.
export const spoken = [];
export function speak(text, options) {
  spoken.push({ text, options });
}
export function stop() {}
export const VoiceQuality = { Default: 'Default', Enhanced: 'Enhanced' };
export async function getAvailableVoicesAsync() {
  return [
    { identifier: 'fr-1', name: 'Amélie', language: 'fr-FR' },
    { identifier: 'us-2', name: 'Samantha', language: 'en-US' },
    { identifier: 'gb-1', name: 'Daniel', language: 'en-GB' },
    { identifier: 'us-1', name: 'Alex', language: 'en-US' },
    { identifier: 'com.apple.voice.enhanced.en-US.Ava', name: 'Ava', language: 'en-US', quality: 'Enhanced' },
    { identifier: 'com.apple.speech.synthesis.voice.Bahh', name: 'Bahh', language: 'en-US' },
    { identifier: 'com.apple.eloquence.en-US.Grandma', name: 'Grandma', language: 'en-US' },
  ];
}
