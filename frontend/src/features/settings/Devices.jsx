import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import { getDevices, logoutOthers } from '../../lib/api';
import { Row } from './SetRow';

/** Settings → Signed-in devices: how many, and a button to sign the others out. */
export default function Devices({ open }) {
  const { t } = useTranslation();
  const [devices, setDevices] = useState(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    let live = true;
    setNote('');
    getDevices()
      .then((d) => live && setDevices(d))
      .catch(() => live && setDevices(null));
    return () => {
      live = false;
    };
  }, [open]);

  const others = devices ? devices.filter((d) => !d.current).length : 0;

  async function signOutOthers() {
    setBusy(true);
    try {
      const r = await logoutOthers();
      setNote(t('account.loggedOutOthers', { count: r.ended }));
      setDevices((d) => d?.filter((x) => x.current) ?? d);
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
    <Row
      icon="laptop"
      tone="gray"
      title={t('account.devices')}
      hint={<span aria-live="polite">{note || summary}</span>}
      stack={others > 0}
    >
      {others > 0 && (
        <Button variant="ghost" icon="logout" onClick={signOutOthers} disabled={busy}>
          {t('account.logoutOthers')}
        </Button>
      )}
    </Row>
  );
}
