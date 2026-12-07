// The signed-in app: four tabs, like the web, with Settings behind the gear in the header.
import { Tabs, useRouter } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { fonts, shape, useTheme } from '@/theme';

const TABS = [
  { name: 'index', title: 'Chat', icon: '💬' },
  { name: 'practice', title: 'Practice', icon: '🎯' },
  { name: 'drill', title: 'Fix mistakes', icon: '🛠️' },
  { name: 'history', title: 'History', icon: '📜' },
] as const;

export default function TabsLayout() {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.sky },
        headerTintColor: colors.onAccent,
        headerTitleStyle: { fontFamily: fonts.displayBold, fontSize: 20 },
        headerShadowVisible: false,
        headerRight: () => (
          <Pressable
            onPress={() => router.push('/settings')}
            accessibilityRole="button"
            accessibilityLabel="Settings"
            hitSlop={8}
            style={{
              width: shape.touch,
              height: shape.touch,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 6,
            }}
          >
            <Text style={{ fontSize: 22 }}>⚙️</Text>
          </Pressable>
        ),
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line, borderTopWidth: 2 },
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.bodyBold, fontSize: 12 },
        sceneStyle: { backgroundColor: colors.paper },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ focused }) => (
              <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.55 }}>{t.icon}</Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
