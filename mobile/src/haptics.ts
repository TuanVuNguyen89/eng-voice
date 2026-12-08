// Small taps the learner feels: when the mic opens, when a turn is sent, and on a perfect reading.
// Phones with vibration turned off (or without a haptic engine) simply ignore them.
import * as Haptics from 'expo-haptics';

const ignore = () => {};

export const micOpened = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore);
export const turnSent = () => Haptics.selectionAsync().catch(ignore);
export const perfect = () =>
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
