// A row of choices where one is on (Sentences / My mistakes / Sound pairs, EN / VI…).
import { Pressable, View } from 'react-native';
import { useTheme } from '@/lib/theme';
import { Txt } from './Text';

export interface Option<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export default function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  stretch,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** What the choice is about, for screen readers. */
  label: string;
  /** Fill the width, each choice the same size. */
  stretch?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        alignSelf: stretch ? 'stretch' : 'center',
        padding: 3,
        gap: 2,
        borderRadius: 10,
        backgroundColor: colors.surface2,
        borderWidth: 1,
        borderColor: colors.line,
      }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, disabled: o.disabled }}
            disabled={o.disabled}
            onPress={() => onChange(o.value)}
            style={{
              flex: stretch ? 1 : undefined,
              minHeight: 36,
              paddingHorizontal: 12,
              borderRadius: 8,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? colors.surface : 'transparent',
              opacity: o.disabled ? 0.4 : 1,
              shadowColor: '#000',
              shadowOpacity: on ? 0.08 : 0,
              shadowRadius: 3,
              shadowOffset: { width: 0, height: 1 },
              elevation: on ? 1 : 0,
            }}
          >
            <Txt size="small" weight={on ? 'semibold' : 'medium'} tone={on ? 'inkStrong' : 'mute'}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
