// Colors, fonts and shapes, taken from the web app's CSS variables (frontend/src/styles.css),
// so both apps look like the same product. Components read them with useTheme().
import { useColorScheme } from 'react-native';
import { usePrefs } from '@/state/prefs';

const light = {
  ink: '#1f2140', // text
  line: '#1f2140', // comic outlines
  shade: '#1f2140', // hard drop shadows
  onAccent: '#1f2140', // text on sun / mint / bubblegum / sky, in both themes
  muted: '#5b6078',
  paper: '#fff9ec', // screen background
  surface: '#ffffff', // cards
  surface2: '#fff9ec',
  note: '#fff3b0',
  soft: '#f3f0ff',
  divider: 'rgba(31, 33, 64, 0.25)',
  backdrop: 'rgba(31, 33, 64, 0.45)',
  sun: '#ffd43b',
  sky: '#6ec6ff',
  bubblegum: '#ff7a9a',
  mint: '#5ed6a4',
  bar: '#3a9bdc',
  ok: '#0f7a4a',
  okBg: '#b9f5d0',
  bad: '#b3263e',
  badBg: '#ffd3dc',
};

export type Colors = typeof light;

const dark: Colors = {
  ...light,
  ink: '#f2eee3',
  line: '#d9d4c5',
  shade: '#05060f',
  muted: '#aeb2cc',
  paper: '#15172c',
  surface: '#23264a',
  surface2: '#1b1e3a',
  note: '#3d3820',
  soft: '#2b2e55',
  divider: 'rgba(255, 255, 255, 0.22)',
  backdrop: 'rgba(0, 0, 0, 0.6)',
  sky: '#4aa3e0',
  bar: '#4aa3e0',
  ok: '#6fe3a8',
  okBg: '#133d2b',
  bad: '#ff8fa3',
  badBg: '#4a1a28',
};

// Font family names as loaded in src/app/_layout.tsx.
export const fonts = {
  display: 'Fredoka_600SemiBold', // headings and buttons, like the web's --display
  displayBold: 'Fredoka_700Bold',
  body: 'Nunito_500Medium',
  bodyBold: 'Nunito_700Bold',
  bodyHeavy: 'Nunito_800ExtraBold',
};

export const shape = {
  radius: 22,
  radiusSm: 14,
  edge: 3, // outline width
  pop: 6, // drop-shadow offset
  popSm: 3,
  touch: 44, // smallest tap target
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
