import { compareWords } from '@shared/words';
import { Text, View } from 'react-native';

// Placeholder until the real screens land: proves the shared code bundles in the app.
export default function Home() {
  const { score } = compareWords('hello Sao', 'hello Sao');
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text>Speak English with Sao · shared scoring works: {score}%</Text>
    </View>
  );
}
