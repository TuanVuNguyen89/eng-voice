// An on/off switch in Meadow colors, labelled for screen readers.
import { Switch } from 'react-native';
import { useTheme } from '@/lib/theme';

export default function Toggle({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  const { colors } = useTheme();
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      accessibilityLabel={label}
      trackColor={{ false: colors.line, true: colors.btn }}
      thumbColor={colors.surface}
      ios_backgroundColor={colors.line}
    />
  );
}
