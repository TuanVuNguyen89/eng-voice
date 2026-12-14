// Settings → Signed-in devices: how many, and a button to sign the others out.
import type { Device } from '@shared/apiClient';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/api';
import SettingRow from '@/components/settings/SettingRow';
import Button from '@/components/ui/Button';

export default function Devices() {
  const { t } = useTranslation();
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  useFocusEffect(
    useCallback(() => {
      let live = true;
      setNote('');
      api
        .getDevices()
        .then((d) => live && setDevices(d))
        .catch(() => live && setDevices(null));
      return () => {
        live = false;
      };
    }, []),
  );

  const others = devices ? devices.filter((d) => !d.current).length : 0;

  async function signOutOthers() {
    setBusy(true);
    try {
      const r = await api.logoutOthers();
      setNote(t('account.loggedOutOthers', { count: r.ended }));
      setDevices((d) => (d ? d.filter((x) => x.current) : d));
    } catch {
      setNote(t('account.failed'));
    }
    setBusy(false);
  }

  let summary = t('account.devicesLoading');
  if (devices) {
    summary = others ? t('account.devicesOthers', { count: others }) : t('account.devicesOnlyThis');
  }

  return (
    <SettingRow label={t('account.devices')} hint={note || summary}>
      {others > 0 ? (
        <Button
          variant="ghost"
          icon="logout"
          iconOnly
          title={t('account.logoutOthers')}
          onPress={signOutOthers}
          disabled={busy}
        />
      ) : null}
    </SettingRow>
  );
}
