// Stand-in for expo-speech in unit tests.
export const spoken = [];
export function speak(text, options) {
  spoken.push({ text, options });
}
export function stop() {}
export async function getAvailableVoicesAsync() {
  return [
    { identifier: 'fr-1', name: 'Amélie', language: 'fr-FR' },
    { identifier: 'us-2', name: 'Samantha', language: 'en-US' },
    { identifier: 'gb-1', name: 'Daniel', language: 'en-GB' },
    { identifier: 'us-1', name: 'Alex', language: 'en-US' },
  ];
}
