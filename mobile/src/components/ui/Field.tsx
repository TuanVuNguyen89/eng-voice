// A labelled text input (login, adding to the notebook, typed answers).
import type { ComponentRef, Ref } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { fonts, shape, useTheme } from '@/lib/theme';
import { Txt } from './Text';

export default function Field({
  label,
  style,
  multiline,
  ref,
  ...rest
}: TextInputProps & { label: string; ref?: Ref<ComponentRef<typeof TextInput>> }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Txt size="small" weight="medium" tone="inkStrong">
        {label}
      </Txt>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        placeholderTextColor={colors.faint}
        multiline={multiline}
        {...rest}
        style={[
          {
            minHeight: multiline ? 92 : 46,
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: shape.radiusSm,
            borderWidth: 1,
            borderColor: colors.line,
            backgroundColor: colors.surface,
            color: colors.inkStrong,
            fontFamily: fonts.regular,
            fontSize: 16,
            textAlignVertical: multiline ? 'top' : 'center',
          },
          style,
        ]}
      />
    </View>
  );
}
