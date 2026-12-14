// Shown instead of the app when the server says this version is too old (min_app_version).
import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';
import Mascot from '@/components/brand/Mascot';
import Scene from '@/components/brand/Scene';
import { Title, Txt } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

export default function UpdateRequired({ minimum }: { minimum: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const store = Platform.OS === 'ios' ? 'App Store' : 'Google Play';
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Scene height="low" />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 28 }}>
        <Mascot mood="thinking" size={96} />
        <Title size="md" center>
          {t('update.title')}
        </Title>
        <Txt tone="mute" center>
          {t('update.body', { version: Constants.expoConfig?.version, minimum, store })}
        </Txt>
      </View>
    </View>
  );
}
