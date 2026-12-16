import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { useReminders } from '@/hooks/useReminders';
import { useUpdateRequired } from '@/hooks/useUpdateRequired';
import { setLanguage } from '@/lib/i18n';
import { prepareAudio } from '@/lib/speech';
import { AuthProvider, useAuth } from '@/state/auth';
import { PrefsProvider, usePrefs } from '@/state/prefs';
import { ProgressProvider } from '@/state/progress';
import { VocabProvider } from '@/state/vocab';
import { WorkspaceProvider } from '@/state/workspace';
import { useTheme } from '@/lib/theme';
import UpdateRequired from '@/components/UpdateRequired';

// Keep the splash screen up until fonts, settings and the saved login are checked, so nothing flashes.
SplashScreen.preventAutoHideAsync();
prepareAudio(); // so Sao is heard through the loudspeaker, even with the silent switch on

export default function RootLayout() {
  return (
    <PrefsProvider>
      <AuthProvider>
        <WorkspaceProvider>
          <VocabProvider>
            <ProgressProvider>
              <App />
            </ProgressProvider>
          </VocabProvider>
        </WorkspaceProvider>
      </AuthProvider>
    </PrefsProvider>
  );
}

function App() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const { prefs, loaded: prefsLoaded } = usePrefs();
  const { status } = useAuth();
  const { dark, colors } = useTheme();
  const updateTo = useUpdateRequired();
  // A font error falls back to system fonts rather than blocking the app.
  const ready = (fontsLoaded || !!fontError) && prefsLoaded && status !== 'checking';
  const signedIn = status === 'signedIn';
  // The language first: the reminders are written in it.
  useEffect(() => {
    if (prefsLoaded) setLanguage(prefs.uiLang);
  }, [prefsLoaded, prefs.uiLang]);
  useReminders({ ready, signedIn, on: prefs.reminder, minutes: prefs.reminderMinutes, lang: prefs.uiLang });

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bg); // behind screens during transitions
  }, [colors.bg]);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;
  // Too old for the server: nothing else, not even the login screen.
  if (updateTo) return <UpdateRequired minimum={updateTo} />;

  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        {/* Signed out, only the login screen exists; signed in, only the app. */}
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
          <Stack.Screen name="topics" options={{ presentation: 'modal' }} />
          <Stack.Screen name="placement" options={{ presentation: 'modal' }} />
          <Stack.Screen name="voices" options={{ presentation: 'modal' }} />
          <Stack.Screen name="feedback" options={{ presentation: 'modal' }} />
          <Stack.Screen name="password" options={{ presentation: 'modal' }} />
          <Stack.Screen name="conversation/[id]" />
          <Stack.Screen name="voice-check" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
