// Settings → Developer (development builds only): what is scheduled, and a reminder in 10 s.
import { useCallback, useEffect, useState } from 'react';
import { Body, Button } from '@/components/ui';
import { scheduledSummary, testReminder } from '@/notifications';
import { usePrefs } from '@/state/prefs';

export default function ReminderDebug() {
  const { prefs } = usePrefs();
  const [summary, setSummary] = useState('');
  const [note, setNote] = useState('');

  const load = useCallback(() => {
    scheduledSummary().then(({ count, next, title }) =>
      setSummary(
        count
          ? `${count} reminders scheduled. Next: ${next?.toLocaleString() ?? '?'}, “${title}”`
          : 'No reminders scheduled.',
      ),
    );
  }, []);
  // The reminders are re-planned when the settings change; read them a moment later.
  const { reminder, reminderMinutes } = prefs;
  useEffect(() => {
    const t = setTimeout(load, 800);
    return () => clearTimeout(t);
  }, [load, reminder, reminderMinutes]);

  async function test() {
    setNote(
      (await testReminder()) ? 'Coming in 10 s: leave the app to see it.' : 'Notifications are not allowed.',
    );
  }

  return (
    <>
      <Body tone="muted" style={{ fontSize: 14 }}>
        {summary}
      </Body>
      <Button variant="ghost" label="Test reminder in 10 s" onPress={test} />
      {!!note && <Body tone="muted">{note}</Body>}
    </>
  );
}
