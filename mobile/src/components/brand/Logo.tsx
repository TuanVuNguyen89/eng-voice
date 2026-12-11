// The SAO wordmark with a small Sao, as in the web's top bar.
import { View } from 'react-native';
import { Txt } from '@/components/ui/Text';
import Mascot from './Mascot';

export default function Logo() {
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
      accessible
      accessibilityRole="header"
      accessibilityLabel="Sao"
    >
      <Mascot size={26} decorative still />
      <Txt weight="semibold" tone="blue" style={{ fontSize: 16, letterSpacing: 2.4 }}>
        SAO
      </Txt>
    </View>
  );
}
