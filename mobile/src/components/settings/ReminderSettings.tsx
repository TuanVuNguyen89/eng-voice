// Settings → Daily reminder: on/off and the time. Notification permission is asked for only when
// the learner turns it on; once refused, only the phone's settings can allow it again.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, View } from 'react-native';
import Button from '@/components/ui/Button';
import Stepper from '@/components/ui/Stepper';
import { Txt } from '@/components/ui/Text';
import Toggle from '@/components/ui/Toggle';
import {
  allowReminders,
  openNotificationSettings,
  reminderPermission,
  type Permission,
} from '@/lib/notifications';
import { formatTime } from '@/lib/reminderPlan';
import { usePrefs } from '@/state/prefs';
import SettingRow from './SettingRow';

export default function ReminderSettings() {
  const { t } = useTranslation();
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
  const on = prefs.reminder && !blocked;
  return (
    <>
      <SettingRow first label={t('reminder.on')}>
        <Toggle value={on} onChange={toggle} label={t('reminder.on')} />
      </SettingRow>
      {blocked && (
        <View style={{ gap: 8, alignItems: 'flex-start', paddingBottom: 12 }}>
          <Txt size="small" tone="mute">
            {t('reminder.blocked')}
          </Txt>
          <Button variant="ghost" title={t('reminder.openSettings')} onPress={openNotificationSettings} />
        </View>
      )}
      {on && (
        <SettingRow
          label={t('reminder.time')}
          hint={t('reminder.note', { time: formatTime(prefs.reminderMinutes) })}
        >
          <Stepper
            label={t('reminder.time')}
            value={prefs.reminderMinutes}
            min={0}
            max={23 * 60 + 45}
            step={15}
            format={formatTime}
            onChange={(reminderMinutes) => update({ reminderMinutes })}
            lessLabel={t('reminder.earlier')}
            moreLabel={t('reminder.later')}
          />
        </SettingRow>
      )}
    </>
  );
}
