// A failed load: says what could not be loaded and offers to try again.
import { View } from 'react-native';
import { Body, Button } from '@/components/ui';
import { useTheme } from '@/theme';

export default function LoadError({
  what,
  message,
  onRetry,
}: {
  what: string;
  message?: string;
  onRetry: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      style={{
        backgroundColor: colors.badBg,
        borderColor: colors.line,
        borderWidth: 2,
        borderRadius: 16,
        padding: 14,
        gap: 10,
        marginVertical: 8,
      }}
    >
      <Body tone="bad" bold>
        Could not load {what}
        {message ? `: ${message}` : '.'}
      </Body>
      <Button label="Try again" onPress={onRetry} style={{ alignSelf: 'flex-start' }} />
    </View>
  );
}
