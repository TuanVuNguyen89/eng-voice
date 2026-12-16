// The signed-in app: four tabs like the web (Talk, Practice, Notebook, Progress) under the AppHeader.
import { dueItems } from '@shared/vocab';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppHeader from '@/components/layout/AppHeader';
import Icon, { type IconName } from '@/components/ui/Icon';
import { useVocab } from '@/state/vocab';
import { fonts, useTheme } from '@/lib/theme';

const TABS: { name: string; label: string; icon: IconName }[] = [
  { name: 'index', label: 'nav.talk', icon: 'chat' },
  { name: 'practice', label: 'nav.practice', icon: 'mic' },
  { name: 'notebook', label: 'nav.notebook', icon: 'book' },
  { name: 'progress', label: 'nav.progress', icon: 'chart' },
];

export default function TabsLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const vocab = useVocab();
  const dueCount = vocab?.items ? dueItems(vocab.items, vocab.now).length : 0;

  return (
    <Tabs
      screenOptions={{
        header: () => <AppHeader />,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          borderTopWidth: 1,
          height: 58 + insets.bottom, // a little taller than the default, for two-line Vietnamese marks
          paddingTop: 4,
        },
        tabBarActiveTintColor: colors.inkStrong,
        tabBarInactiveTintColor: colors.faint,
        tabBarBadgeStyle: {
          backgroundColor: colors.blue,
          color: '#fff',
          fontFamily: fonts.semibold,
          fontSize: 11,
        },
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 15 }, // room for Vietnamese marks
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.label),
            tabBarIcon: ({ color }) => <Icon name={tab.icon} size="lg" color={String(color)} />,
            // Cards to review, on the Notebook tab.
            tabBarBadge: tab.name === 'notebook' && dueCount ? dueCount : undefined,
          }}
        />
      ))}
    </Tabs>
  );
}
