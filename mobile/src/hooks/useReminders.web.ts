// The web preview (npx expo start --web) has no local notifications: reminders do nothing there.
export function useReminders(_options: {
  ready: boolean;
  signedIn: boolean;
  on: boolean;
  minutes: number;
  lang: string | null;
}) {}
