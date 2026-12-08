// The target sentence word by word after a reading: green if heard, red if missed.
// Each missed word has a 🔊 button that says it. `words` comes from compareWords().
import type { ScoredWord } from '@shared/words';
import { Text, View } from 'react-native';
import SayButton from '@/components/SayButton';
import { fonts, useTheme } from '@/theme';

export default function ScoredWords({ words }: { words: ScoredWord[] }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      {words.map((x, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text
            accessibilityLabel={`${x.w}, ${x.ok ? 'correct' : 'missed'}`}
            style={{
              fontFamily: fonts.bodyHeavy,
              fontSize: 18,
              color: x.ok ? colors.ok : colors.bad,
              textDecorationLine: x.ok ? 'none' : 'underline',
            }}
          >
            {x.w}
          </Text>
          {!x.ok && <SayButton text={x.w} />}
        </View>
      ))}
    </View>
  );
}
