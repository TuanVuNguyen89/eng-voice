// Settings → Daily reminder: on/off and the time. Notification permission is asked for only when
// the learner turns it on; once refused, only the phone's settings can allow it again.
import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import Stepper from '@/components/ui/Stepper';
import { Body, Button, Checkbox } from '@/components/ui';
import {
  allowReminders,
  openNotificationSettings,
  reminderPermission,
  type Permission,
} from '@/notifications';
import { formatTime } from '@/reminderPlan';
import { usePrefs } from '@/state/prefs';

export default function ReminderSettings() {
  const { prefs, update } = usePrefs();
  const [permission, setPermission] = useState<Permission | null>(null);

  // Checked on open and on return from the phone's settings.
  useEffect(() => {
    const check = () => reminderPermission().then(setPermission);
    check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => sub.remove();
  }, []);

  async function toggle(on: boolean) {
    if (!on) return update({ reminder: false });
    const now = await allowReminders();
    setPermission(now);
    if (now === 'granted') update({ reminder: true });
  }

  const blocked = permission === 'denied';
  return (
    <>
      <Checkbox
        label="Remind me to practise every day"
        value={prefs.reminder && !blocked}
        onChange={toggle}
      />
      {blocked && (
        <View style={{ gap: 8 }}>
          <Body tone="muted">Notifications for Sao are turned off in your phone’s settings.</Body>
          <Button
            label="Open phone settings"
            onPress={openNotificationSettings}
            style={{ alignSelf: 'flex-start' }}
          />
        </View>
      )}
      {prefs.reminder && !blocked && (
        <>
          <Stepper
            label="Reminder time"
            value={prefs.reminderMinutes}
            min={0}
            max={23 * 60 + 45}
            step={15}
            format={formatTime}
            onChange={(reminderMinutes) => update({ reminderMinutes })}
            lessLabel="Earlier"
            moreLabel="Later"
          />
          <Body tone="muted">
            {`Sao reminds you at ${formatTime(prefs.reminderMinutes)}, except on days you have already practised.`}
          </Body>
        </>
      )}
    </>
  );
}
