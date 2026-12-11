// Listen · the big mic · Next, under a sentence to read aloud, with what the mic does written
// under it ("Read aloud", "Listening…").
import { useTranslation } from 'react-i18next';
import { Animated, View } from 'react-native';
import Mic from '@/components/learning/Mic';
import Button from '@/components/ui/Button';
import { Txt } from '@/components/ui/Text';

export default function ReadControls({
  listening,
  level,
  micLabel,
  canRead,
  canNext,
  onListen,
  onRead,
  onNext,
}: {
  listening: boolean;
  level: Animated.Value;
  micLabel: string;
  canRead: boolean;
  canNext: boolean;
  onListen: () => void;
  onRead: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  const label = listening ? t('practice.listening') : micLabel;
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 28 }}>
        <Button
          variant="ghost"
          size="lg"
          icon="volume"
          iconOnly
          title={t('common.listen')}
          onPress={onListen}
        />
        <Mic
          state={listening ? 'live' : 'idle'}
          level={level}
          size={72}
          label={label}
          onPress={() => canRead && !listening && onRead()}
        />
        <Button
          variant="ghost"
          size="lg"
          icon="right"
          iconOnly
          title={t('practice.next')}
          onPress={onNext}
          disabled={!canNext}
        />
      </View>
      <Txt size="small" weight="medium" tone={listening ? 'blue' : 'mute'}>
        {label}
      </Txt>
    </View>
  );
}
