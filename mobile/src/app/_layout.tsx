import { Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { Nunito_500Medium, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { PrefsProvider, usePrefs } from '@/state/prefs';
import { useTheme } from '@/theme';

// Keep the splash screen up until fonts and saved settings are ready, so nothing flashes.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <PrefsProvider>
      <App />
    </PrefsProvider>
  );
}

function App() {
  const [fontsLoaded, fontError] = useFonts({
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Nunito_500Medium,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });
  const { loaded: prefsLoaded } = usePrefs();
  const { dark, colors } = useTheme();
  const ready = (fontsLoaded || !!fontError) && prefsLoaded; // a font error falls back to system fonts

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.paper); // behind screens during transitions
  }, [colors.paper]);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }} />
    </>
  );
}
