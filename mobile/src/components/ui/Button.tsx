// The Meadow button: black (primary), outlined (ghost), blue link (text) or red (danger).
import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';
import { shape, useTheme } from '@/lib/theme';
import Icon, { type IconName } from './Icon';
import { Txt } from './Text';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  title?: string;
  variant?: 'primary' | 'ghost' | 'text' | 'danger';
  size?: 'md' | 'lg';
  icon?: IconName;
  /** Only the icon shows; `title` becomes the screen-reader label. */
  iconOnly?: boolean;
  busy?: boolean;
  /** Stretch to the width of the parent. */
  block?: boolean;
}

export default function Button({
  title,
  variant = 'primary',
  size = 'md',
  icon,
  iconOnly,
  busy,
  block,
  disabled,
  ...rest
}: ButtonProps) {
  const { colors } = useTheme();
  const height = size === 'lg' ? 52 : 44;
  const fill = { primary: colors.btn, ghost: colors.surface, text: 'transparent', danger: colors.red }[
    variant
  ];
  const ink = { primary: colors.btnInk, ghost: colors.inkStrong, text: colors.blue, danger: '#ffffff' }[
    variant
  ];
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={iconOnly ? title : undefined}
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      hitSlop={variant === 'text' ? 8 : undefined}
      {...rest}
      style={({ pressed }) => ({
        minHeight: variant === 'text' ? 32 : height,
        minWidth: iconOnly ? height : undefined,
        paddingHorizontal: iconOnly || variant === 'text' ? 0 : size === 'lg' ? 22 : 16,
        borderRadius: shape.radiusSm,
        backgroundColor: fill,
        borderWidth: variant === 'ghost' ? 1 : 0,
        borderColor: colors.line,
        alignSelf: block ? 'stretch' : 'auto',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: off ? 0.45 : pressed ? 0.8 : 1,
        transform: [{ scale: pressed && !off ? 0.97 : 1 }],
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {busy ? (
          <ActivityIndicator size="small" color={ink} />
        ) : icon ? (
          <Icon name={icon} size={size === 'lg' ? 'lg' : 'md'} color={ink} />
        ) : null}
        {!iconOnly && title ? (
          <Txt size={size === 'lg' ? 'lead' : 'body'} weight="medium" style={{ color: ink }}>
            {title}
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}
