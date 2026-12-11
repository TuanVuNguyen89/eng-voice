// The signed-in app: four tabs like the web (Talk, Practice, Notebook, Progress) under the AppHeader.
import { isOlderThan } from '@shared/version';
import Constants from 'expo-constants';
import { Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/api';
import AppHeader from '@/components/layout/AppHeader';
import Icon, { type IconName } from '@/components/ui/Icon';
import UpdateRequired from '@/components/UpdateRequired';
import { fonts, useTheme } from '@/theme';

const TABS: { name: string; label: string; icon: IconName }[] = [
  { name: 'index', label: 'nav.talk', icon: 'chat' },
  { name: 'practice', label: 'nav.practice', icon: 'mic' },
  { name: 'progress', label: 'nav.progress', icon: 'chart' },
];

// Screens still reachable by route but not shown as tabs.
const HIDDEN = ['drill'];

export default function TabsLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [minimum, setMinimum] = useState<string | null>(null);

  // Once per launch: is this app version still accepted? Offline, carry on.
  useEffect(() => {
    api
      .getConfig()
      .then((c) => setMinimum(c.min_app_version))
      .catch(() => {});
  }, []);

  if (minimum && isOlderThan(Constants.expoConfig?.version ?? '0', minimum)) {
    return <UpdateRequired minimum={minimum} />;
  }

  return (
    <Tabs
      screenOptions={{
        header: () => <AppHeader />,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line, borderTopWidth: 1 },
        tabBarActiveTintColor: colors.inkStrong,
        tabBarInactiveTintColor: colors.faint,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11.5 },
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
          }}
        />
      ))}
      {HIDDEN.map((name) => (
        <Tabs.Screen key={name} name={name} options={{ href: null }} />
      ))}
    </Tabs>
  );
}
