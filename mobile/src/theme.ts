// Colors, fonts and shapes of the Meadow look, the same as the web app's (shared/tokens.js).
// Components read them with useTheme().
import { dark as darkTokens, light as lightTokens, radius } from '@shared/tokens';
import { useColorScheme } from 'react-native';
import { usePrefs } from '@/state/prefs';

function palette(t: typeof lightTokens) {
  return {
    ...t,
    // Names from the earlier comic look, kept until every screen uses the token names above.
    paper: t.bg,
    divider: t.line,
    shade: t.overlay,
    backdrop: t.overlay,
    onAccent: t.btnInk,
    muted: t.mute,
    note: t.amberSoft,
    soft: t.blueSoft,
    sun: t.amberSoft,
    sky: t.blueSoft,
    bubblegum: t.redSoft,
    mint: t.greenSoft,
    bar: t.blue,
    ok: t.green,
    okBg: t.greenSoft,
    bad: t.red,
    badBg: t.redSoft,
  };
}

const light = palette(lightTokens);
const dark = palette(darkTokens);

export type Colors = typeof light;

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
