// A row of mutually exclusive choices (like the web's .segments), e.g. the theme picker.
import { Pressable, Text, View } from 'react-native';
import { fonts, shape, useTheme } from '@/theme';

export default function Segments<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string; // read by screen readers for the group
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            aria-checked={on} // accessibilityState alone is not passed on by react-native-web
            style={{
              minHeight: shape.touch,
              paddingHorizontal: 14,
              justifyContent: 'center',
              borderRadius: 999,
              borderWidth: 2.5,
              borderColor: colors.line,
              backgroundColor: on ? colors.sun : colors.surface,
            }}
          >
            <Text
              style={{ fontFamily: fonts.display, fontSize: 15, color: on ? colors.onAccent : colors.ink }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
