// Keeps the daily reminders in step with the settings and the learner's progress, and opens
// Talk when one is tapped. Used once, in the root layout.
import { useLastNotificationResponse } from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { clearReminders, syncReminders } from '@/lib/notifications';

export function useReminders({
  ready,
  signedIn,
  on,
  minutes,
  lang,
}: {
  ready: boolean;
  signedIn: boolean;
  on: boolean;
  minutes: number;
  lang: string | null; // a new language writes the reminders again
}) {
  const router = useRouter();
  const response = useLastNotificationResponse();
  const handled = useRef<string | null>(null);

  // On sign-in and on every change of the settings or the language; signed out, nobody is reminded.
  useEffect(() => {
    if (!ready) return;
    if (!signedIn) {
      clearReminders();
      return;
    }
    syncReminders({ on, minutes });
    // Back in the app: progress may have changed elsewhere (the website), and the two weeks
    // scheduled ahead move on.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncReminders({ on, minutes });
    });
    return () => sub.remove();
  }, [ready, signedIn, on, minutes, lang]);

  // A tapped reminder opens Talk (signed out, the login screen shows anyway).
  useEffect(() => {
    const id = response?.notification.request.identifier;
    if (!ready || !signedIn || !id || handled.current === id) return;
    handled.current = id;
    router.navigate('/');
  }, [ready, signedIn, response, router]);
}
