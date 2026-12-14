// A white card with a thin border and a soft shadow, the Meadow's container for lists and numbers.
import { View, type ViewProps } from 'react-native';
import { shape, useTheme } from '@/lib/theme';

export default function Panel({ style, padded = true, ...rest }: ViewProps & { padded?: boolean }) {
  const { colors, dark } = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: shape.radius,
          borderWidth: 1,
          borderColor: colors.line,
          padding: padded ? 16 : 0,
          shadowColor: '#101828',
          shadowOpacity: dark ? 0 : 0.06,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: dark ? 0 : 1,
        },
        style,
      ]}
    />
  );
}
