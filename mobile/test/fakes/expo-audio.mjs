// Stand-in for expo-audio in unit tests.
export const modes = [];
export async function setAudioModeAsync(mode) {
  modes.push(mode);
}
