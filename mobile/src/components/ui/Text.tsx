// Text in the Meadow type scale. Every string on screen goes through <Txt> or <Title>,
// so sizes, weights and colors stay consistent and follow the theme.
import { Text, type TextProps } from 'react-native';
import { fonts, useTheme, type Colors } from '@/lib/theme';

const SIZES = {
  caption: { fontSize: 12, lineHeight: 16 },
  small: { fontSize: 13.5, lineHeight: 19 },
  body: { fontSize: 15.5, lineHeight: 22 },
  lead: { fontSize: 17, lineHeight: 25 },
  heading: { fontSize: 19, lineHeight: 25 },
} as const;

export type TxtSize = keyof typeof SIZES;
export type Tone =
  'ink' | 'inkStrong' | 'mute' | 'faint' | 'blue' | 'red' | 'green' | 'amber' | 'flame' | 'btnInk';
export type Weight = keyof Pick<typeof fonts, 'regular' | 'medium' | 'semibold' | 'bold'>;

export interface TxtProps extends TextProps {
  size?: TxtSize;
  tone?: Tone;
  weight?: Weight;
  center?: boolean;
}

export function Txt({ size = 'body', tone = 'ink', weight = 'regular', center, style, ...rest }: TxtProps) {
  const { colors } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[
        SIZES[size],
        { color: colors[tone as keyof Colors] as string, fontFamily: fonts[weight] },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}

/**
 * The two-line page title: a dark first line and a blue second line, like the web's .h1.
 * size: 'xl' for heroes, 'lg' for page heads, 'md' for focus screens.
 */
export function Title({
  children,
  accent,
  size = 'lg',
  center,
}: {
  children: string;
  accent?: string;
  size?: 'md' | 'lg' | 'xl';
  center?: boolean;
}) {
  const { colors } = useTheme();
  const fontSize = { md: 26, lg: 32, xl: 40 }[size];
  const line = {
    fontSize,
    lineHeight: fontSize * 1.08,
    letterSpacing: -fontSize * 0.035,
    fontFamily: fonts.bold,
  };
  return (
    <Text
      accessibilityRole="header"
      maxFontSizeMultiplier={1.3}
      style={[line, { color: colors.inkStrong }, center && { textAlign: 'center' }]}
    >
      {children}
      {accent ? <Text style={{ color: colors.blue }}>{`\n${accent}`}</Text> : null}
    </Text>
  );
}
