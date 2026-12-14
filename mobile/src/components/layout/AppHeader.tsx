// The top bar of the signed-in app: the SAO logo, the streak, and the way to Settings.
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Logo from '@/components/brand/Logo';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { Txt } from '@/components/ui/Text';
import { useProgress } from '@/state/progress';
import { useTheme } from '@/lib/theme';

export default function AppHeader() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const streak = useProgress().data?.streak ?? 0;
  return (
    <View
      style={{
        paddingTop: insets.top,
        paddingHorizontal: 16,
        backgroundColor: colors.bg,
      }}
    >
      <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ flex: 1 }}>
          <Logo />
        </View>
        {streak > 0 && (
          <View
            accessible
            accessibilityLabel={t('nav.streak', { count: streak })}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8 }}
          >
            <Icon name="flame" size="sm" color={colors.flame} />
            <Txt size="small" weight="semibold" tone="flame">
              {String(streak)}
            </Txt>
          </View>
        )}
        <Button
          variant="ghost"
          icon="settings"
          iconOnly
          title={t('nav.settings')}
          onPress={() => router.push('/settings')}
        />
      </View>
    </View>
  );
}
