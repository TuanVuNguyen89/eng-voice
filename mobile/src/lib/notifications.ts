// Daily practice reminders: local notifications, no push server. Permission is asked only when
// the learner turns reminders on in Settings. The next two weeks are scheduled one by one (see
// reminderPlan.ts) and scheduled again whenever the app is opened or a turn is sent, so today's
// reminder disappears once the learner has practised.
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { api } from '@/lib/api';
import i18n from '@/lib/i18n';
import { planReminders } from '@/lib/reminderPlan';

const CHANNEL = 'practice-reminders';

// While the app is open the learner is already practising: no banner, no sound.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export type Permission = 'granted' | 'denied' | 'undetermined';

export async function reminderPermission(): Promise<Permission> {
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (granted) return 'granted';
  return canAskAgain ? 'undetermined' : 'denied';
}

/** Asks for permission if it was never refused. */
export async function allowReminders(): Promise<Permission> {
  const now = await reminderPermission();
  if (now !== 'undetermined') return now;
  const { granted } = await Notifications.requestPermissionsAsync();
  return granted ? 'granted' : 'denied';
}

/** Where the learner can allow notifications again after refusing them. */
export const openNotificationSettings = () => Linking.openSettings();

// The settings in use, so a sent turn can re-plan without knowing them.
let current: { on: boolean; minutes: number } = { on: false, minutes: 20 * 60 };
let running: Promise<void> = Promise.resolve();

async function apply() {
  const { on, minutes } = current;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!on || (await reminderPermission()) !== 'granted') return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: i18n.t('reminder.channel'),
      description: i18n.t('reminder.channelHint'),
      importance: AndroidImportance.DEFAULT,
    });
  }
  // Offline: still remind, just without the streak.
  const progress = await api
    .getProgress()
    .then((p) => ({ streak: p.streak, todayTurns: p.today_turns }))
    .catch(() => null);
  if (current.on !== on || current.minutes !== minutes) return; // changed meanwhile: the next run plans
  for (const r of planReminders(new Date(), minutes, progress)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body, data: { url: '/', at: r.at.getTime() } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
    });
  }
}

/** Schedules (or clears) the reminders for these settings. Runs one at a time. */
export function syncReminders(settings: { on: boolean; minutes: number }) {
  current = settings;
  running = running.then(apply).catch(() => {}); // a failure here must not break the app
  return running;
}

/** Plans again with the latest progress, e.g. after a turn so today's reminder goes away. */
export const refreshReminders = () => syncReminders(current);

/** Signed out: nobody to remind. */
export const clearReminders = () => syncReminders({ ...current, on: false });

// ----- development only (Settings → Developer) -----

/** How many reminders are scheduled, and the next one. */
export async function scheduledSummary() {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  const times = all
    .map((n) => n.content.data?.at)
    .filter((at): at is number => typeof at === 'number')
    .sort((x, y) => x - y);
  const next = times.length ? new Date(times[0]) : null;
  const title = all.find((n) => n.content.data?.at === times[0])?.content.title ?? '';
  return { count: all.length, next, title };
}

/** A reminder in 10 seconds, to see how it looks: leave the app to get it. */
export async function testReminder() {
  if ((await allowReminders()) !== 'granted') return false;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: i18n.t('reminder.streak', { count: 3 }),
      body: i18n.t('reminder.streakBody'),
      data: { url: '/' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 10,
      channelId: CHANNEL,
    },
  });
  return true;
}
