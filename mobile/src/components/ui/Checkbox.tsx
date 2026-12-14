// A tick box with its label, the whole row tappable ("Remember me").
import { Pressable, View } from 'react-native';
import { useTheme } from '@/lib/theme';
import Icon from './Icon';
import { Txt } from './Text';

export default function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      hitSlop={6}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 5,
          borderWidth: 1.5,
          borderColor: checked ? colors.btn : colors.faint,
          backgroundColor: checked ? colors.btn : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {checked && <Icon name="check" size="sm" color={colors.btnInk} />}
      </View>
      <Txt tone="mute">{label}</Txt>
    </Pressable>
  );
}
