// Placeholder for a tab whose screen is not ported from the web yet.
import { View } from 'react-native';
import Mascot from '@/components/Mascot';
import { Body, Heading, Screen } from '@/components/ui';

export default function ComingSoon({ title, note }: { title: string; note: string }) {
  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Mascot mood="thinking" size={110} />
        <Heading>{title}</Heading>
        <Body tone="muted" style={{ textAlign: 'center' }}>
          {note}
        </Body>
      </View>
    </Screen>
  );
}
