// "Save" next to a correction, a tip or a phrase: adds it to the notebook for review.
// kind/text/prompt/note: see backend/app/services/vocab.py. Shows "Saved" once it is in the notebook.
import type { VocabKind } from '@shared/apiClient';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Icon from '@/components/ui/Icon';
import { Txt } from '@/components/ui/Text';
import { useVocab } from '@/state/vocab';
import { useTheme } from '@/lib/theme';

const MAX_TEXT = 300; // the server's limits (backend/app/main.py, VocabIn)
const MAX_NOTE = 500;

export default function SaveButton({
  kind,
  text,
  prompt = '',
  note = '',
}: {
  kind: VocabKind;
  text: string;
  prompt?: string;
  note?: string;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const vocab = useVocab();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  if (!vocab || !text || text.trim().length > MAX_TEXT) return null;

  if (vocab.isSaved(text)) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32 }}>
        <Icon name="check" size="sm" color={colors.green} />
        <Txt size="small" weight="medium" tone="green">
          {t('save.saved')}
        </Txt>
      </View>
    );
  }

  async function save() {
    setSaving(true);
    setError('');
    try {
      await vocab!.add({ kind, text, prompt: prompt.slice(0, MAX_NOTE), note: note.slice(0, MAX_NOTE) });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const tone = error ? colors.red : colors.blue;
  return (
    <Pressable
      onPress={save}
      disabled={saving}
      accessibilityRole="button"
      accessibilityLabel={error ? t('save.failed', { error }) : t('save.label', { text })}
      hitSlop={8}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        minHeight: 32,
        opacity: saving ? 0.5 : pressed ? 0.7 : 1,
      })}
    >
      <Icon name={error ? 'refresh' : 'bookmark'} size="sm" color={tone} />
      <Txt size="small" weight="medium" style={{ color: tone }}>
        {saving ? t('save.saving') : error ? t('common.retry') : t('save.save')}
      </Txt>
    </Pressable>
  );
}
