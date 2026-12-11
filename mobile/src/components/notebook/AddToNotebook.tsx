// A sheet to add a word or phrase by hand, with an optional meaning.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import Sheet from '@/components/ui/Sheet';
import { Txt } from '@/components/ui/Text';
import { useVocab } from '@/state/vocab';

export default function AddToNotebook({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const vocab = useVocab();
  const [text, setText] = useState('');
  const [meaning, setMeaning] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  async function submit() {
    const clean = text.trim();
    if (!clean || busy || !vocab) return;
    const known = vocab.isSaved(clean);
    setBusy(true);
    setStatus(null);
    try {
      const item = await vocab.add({ kind: 'phrase', text: clean, prompt: meaning.trim() });
      setStatus({ ok: true, message: t(known ? 'notebook.already' : 'notebook.added', { text: item.text }) });
      setText('');
      setMeaning('');
    } catch (e) {
      setStatus({ ok: false, message: t('notebook.addFailed', { error: (e as Error).message }) });
    } finally {
      setBusy(false);
    }
  }

  function close() {
    setStatus(null);
    onClose();
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title={t('notebook.add')}
      dismissable={!busy}
      footer={
        <Button
          icon="plus"
          block
          title={busy ? t('save.saving') : t('notebook.addButton')}
          onPress={submit}
          disabled={!text.trim()}
          busy={busy}
        />
      }
    >
      <View style={{ gap: 14 }}>
        <Field
          label={t('notebook.english')}
          value={text}
          onChangeText={setText}
          maxLength={300}
          placeholder={t('notebook.englishPlaceholder')}
          autoCapitalize="none"
          autoFocus
          returnKeyType="next"
        />
        <Field
          label={t('notebook.meaning')}
          value={meaning}
          onChangeText={setMeaning}
          maxLength={500}
          placeholder={t('notebook.meaningPlaceholder')}
          returnKeyType="done"
          onSubmitEditing={submit}
        />
        {status && (
          <Txt size="small" tone={status.ok ? 'green' : 'red'} accessibilityLiveRegion="polite">
            {status.message}
          </Txt>
        )}
      </View>
    </Sheet>
  );
}
