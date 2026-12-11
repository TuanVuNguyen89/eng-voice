// Something could not be loaded: what, why, and a button to try again.
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Button from './Button';
import Panel from './Panel';
import { Txt } from './Text';

export default function LoadError({
  what,
  message,
  onRetry,
}: {
  what: string;
  message: string;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Panel accessibilityRole="alert" style={{ gap: 12 }}>
      <Txt tone="red">{t('common.loadError', { what, message })}</Txt>
      <View style={{ alignItems: 'flex-start' }}>
        <Button variant="ghost" icon="refresh" title={t('common.tryAgain')} onPress={onRetry} />
      </View>
    </Panel>
  );
}
