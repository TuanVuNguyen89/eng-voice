// The big centred sentence to read aloud, in Practice and the notebook review.
import { Text } from 'react-native';
import { fonts, useTheme } from '@/lib/theme';

export const BIG_SENTENCE = {
  fontFamily: fonts.semibold,
  fontSize: 26,
  lineHeight: 32,
  letterSpacing: -0.65,
};

export default function BigSentence({ children, after }: { children: string; after?: string }) {
  const { colors } = useTheme();
  return (
    <Text style={[BIG_SENTENCE, { color: colors.inkStrong, textAlign: 'center' }]}>
      {children}
      {after ? <Text style={{ color: colors.faint }}>{after}</Text> : null}
    </Text>
  );
}
