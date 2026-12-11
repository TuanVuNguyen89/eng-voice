// Colors, fonts and shapes of the Meadow look, the same as the web app's (shared/tokens.js).
// Components read them with useTheme().
import { dark as darkTokens, light as lightTokens, radius } from '@shared/tokens';
import { useColorScheme } from 'react-native';
import { usePrefs } from '@/state/prefs';

export type Colors = typeof lightTokens;

const light: Colors = lightTokens;
const dark: Colors = darkTokens;

// Font family names as loaded in src/app/_layout.tsx.
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  // earlier names
  display: 'Inter_600SemiBold',
  displayBold: 'Inter_700Bold',
  body: 'Inter_400Regular',
  bodyBold: 'Inter_600SemiBold',
  bodyHeavy: 'Inter_700Bold',
};

export const shape = {
  radiusSm: radius.sm, // buttons, inputs
  radius: radius.md, // cards
  radiusLg: radius.lg, // sheets
  hairline: 1, // borders
  touch: 44, // smallest tap target
  // earlier comic outlines and drop shadows, now flat
  edge: 1,
  pop: 0,
  popSm: 0,
};

export interface Theme {
  dark: boolean;
  colors: Colors;
}

// The learner's choice in Settings, or the phone's setting when it is 'system'.
export function useTheme(): Theme {
  const scheme = useColorScheme();
  const { prefs } = usePrefs();
  const isDark = prefs.theme === 'dark' || (prefs.theme === 'system' && scheme === 'dark');
  return { dark: isDark, colors: isDark ? dark : light };
}
