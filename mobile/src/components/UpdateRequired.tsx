// Shown instead of the app when the server says this version is too old (min_app_version).
import Constants from 'expo-constants';
import { Platform, View } from 'react-native';
import Mascot from '@/components/brand/Mascot';
import { Body, Heading, Screen } from '@/components/ui';

export default function UpdateRequired({ minimum }: { minimum: string }) {
  const store = Platform.OS === 'ios' ? 'the App Store' : 'Google Play';
  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <Mascot mood="thinking" size={110} />
        <Heading style={{ textAlign: 'center' }}>Time to update Sao</Heading>
        <Body tone="muted" style={{ textAlign: 'center' }}>
          This version ({Constants.expoConfig?.version}) no longer works with the server. Please install
          version {minimum} or newer from {store}.
        </Body>
      </View>
    </Screen>
  );
}
