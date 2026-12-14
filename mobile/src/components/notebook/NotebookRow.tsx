// One notebook item: the English (a correction shows what was said, struck through), its meaning
// or note, the Vietnamese explanation (or a button to ask for one), when it is due, listen, delete.
import type { VocabItem } from '@shared/apiClient';
import { isDue } from '@shared/vocab';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import ListenButton from '@/components/learning/ListenButton';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { Txt } from '@/components/ui/Text';
import { dueText } from '@/lib/format';
import { useVocab } from '@/state/vocab';
import { useTheme } from '@/lib/theme';

export default function NotebookRow({
  item,
  now,
  aiEnabled,
  last,
  onDelete,
}: {
  item: VocabItem;
  now: number;
  aiEnabled: boolean;
  last: boolean;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const vocab = useVocab();
  const [explaining, setExplaining] = useState<'busy' | string | null>(null); // 'busy' or an error

  async function explain() {
    setExplaining('busy');
    try {
      await vocab!.explain(item.id);
      setExplaining(null);
    } catch (e) {
      setExplaining((e as Error).message);
    }
  }

  const due = isDue(item, now);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.line,
      }}
    >
      <View style={{ flex: 1, gap: 3 }}>
        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 2 }}
        >
          <Txt weight="semibold" tone="inkStrong">
            {item.text}
          </Txt>
          {item.kind === 'fix' && !!item.prompt && (
            <Txt size="small" tone="red" style={{ textDecorationLine: 'line-through' }}>
              {item.prompt}
            </Txt>
          )}
          <View
            style={{
              paddingHorizontal: 6,
              paddingVertical: 1,
              borderRadius: 6,
              backgroundColor: colors.chipBg,
            }}
          >
            <Txt size="caption" tone="mute">
              {t(`notebook.kindOne.${item.kind}`)}
            </Txt>
          </View>
        </View>
        {item.kind !== 'fix' && !!item.prompt && (
          <Txt size="small" tone="mute">
            {item.prompt}
          </Txt>
        )}
        {!!item.note && (
          <Txt size="small" tone="mute">
            {item.note}
          </Txt>
        )}
        {!!item.vi && (
          <Txt size="small" tone="blue">
            {item.vi}
          </Txt>
        )}
        {!item.vi && aiEnabled && (
          <View style={{ alignItems: 'flex-start' }}>
            <Button
              variant="text"
              icon="translate"
              title={explaining === 'busy' ? t('notebook.explaining') : t('notebook.explain')}
              onPress={explain}
              disabled={explaining === 'busy'}
            />
            {!!explaining && explaining !== 'busy' && (
              <Txt size="caption" tone="red">
                {explaining}
              </Txt>
            )}
          </View>
        )}
      </View>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <View
          accessible
          accessibilityLabel={t('notebook.dueTitle', { when: dueText(t, item, now) })}
          style={{
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 999,
            backgroundColor: due ? colors.amberSoft : 'transparent',
          }}
        >
          <Txt size="caption" weight="medium" tone={due ? 'amber' : 'faint'}>
            {due ? t('notebook.due') : dueText(t, item, now)}
          </Txt>
        </View>
        <View style={{ flexDirection: 'row' }}>
          <ListenButton text={item.text} />
          <Pressable
            onPress={onDelete}
            accessibilityRole="button"
            accessibilityLabel={t('notebook.deleteLabel', { text: item.text })}
            hitSlop={8}
            style={({ pressed }) => ({
              width: 32,
              height: 32,
              borderRadius: 8,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? colors.redSoft : 'transparent',
            })}
          >
            <Icon name="trash" size="sm" color={colors.mute} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
