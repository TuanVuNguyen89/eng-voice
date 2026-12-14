// A small speaker button that says `text` in the learner's chosen voice and speed.
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';
import Icon from '@/components/ui/Icon';
import { useSay } from '@/hooks/useSay';
import { shape, useTheme } from '@/lib/theme';

export default function ListenButton({ text }: { text: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const say = useSay();
  return (
    <Pressable
      onPress={() => say(text)}
      accessibilityRole="button"
      accessibilityLabel={t('common.listenTo', { text })}
      hitSlop={8}
      style={({ pressed }) => ({
        width: 32,
        height: 32,
        borderRadius: shape.radiusSm,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.surface2 : 'transparent',
      })}
    >
      <Icon name="volume" size="sm" color={colors.mute} />
    </Pressable>
  );
}
