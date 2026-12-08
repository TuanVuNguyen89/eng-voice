// Building blocks in the web app's comic style: outlined cards and buttons with a hard shadow.
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type ScrollViewProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fonts, shape, useTheme } from '@/theme';

// ----- text -----

type Tone = 'ink' | 'muted' | 'bad' | 'ok';

export function Body({ tone = 'ink', bold, style, ...rest }: TextProps & { tone?: Tone; bold?: boolean }) {
  const { colors } = useTheme();
  return (
    <Text
      {...rest}
      style={[
        { color: colors[tone], fontFamily: bold ? fonts.bodyBold : fonts.body, fontSize: 16, lineHeight: 22 },
        style,
      ]}
    />
  );
}

export function Heading({ size = 24, style, ...rest }: TextProps & { size?: number }) {
  const { colors } = useTheme();
  return (
    <Text
      accessibilityRole="header"
      {...rest}
      style={[
        { color: colors.ink, fontFamily: fonts.displayBold, fontSize: size, lineHeight: size * 1.2 },
        style,
      ]}
    />
  );
}

// ----- layout -----

/** A full screen on the paper background, inside the safe area; scrolls when content is taller. */
export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const { colors } = useTheme();
  const body = scroll ? (
    <ScrollView contentContainerStyle={{ padding: 18, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={{ flex: 1, padding: 18 }}>{children}</View>
  );
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }}>{body}</SafeAreaView>;
}

/** A tab's content: below the tab header (which handles the top safe area), scrolls, and keeps
 * focused text boxes clear of the keyboard. */
export function TabScreen({
  children,
  refreshControl,
}: {
  children: ReactNode;
  refreshControl?: ScrollViewProps['refreshControl'];
}) {
  const { colors } = useTheme();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={{ padding: 16, gap: 14, flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderColor: colors.line,
          borderWidth: shape.edge,
          borderRadius: 26,
          padding: 20,
          boxShadow: `${shape.pop}px ${shape.pop}px 0 ${colors.shade}`,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

// ----- controls -----

type Variant = 'primary' | 'sun' | 'ghost' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'ghost',
  disabled,
  busy,
  accessibilityLabel,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  busy?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const background = {
    primary: colors.bubblegum,
    sun: colors.sun,
    ghost: colors.surface,
    danger: colors.badBg,
  }[variant];
  // Accent colors keep dark text in both themes, like the web's --on-accent.
  const color = variant === 'ghost' ? colors.ink : variant === 'danger' ? colors.bad : colors.onAccent;
  const off = disabled || busy;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      style={({ pressed }) => [
        {
          minHeight: shape.touch + 4,
          paddingHorizontal: 18,
          borderRadius: 16,
          borderWidth: shape.edge,
          borderColor: colors.line,
          backgroundColor: background,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          opacity: off ? 0.5 : 1,
          // Pressed: the button sinks into its shadow, as on the web.
          boxShadow: pressed ? 'none' : `${shape.popSm}px ${shape.popSm}px 0 ${colors.shade}`,
          transform: pressed ? [{ translateX: shape.popSm }, { translateY: shape.popSm }] : [],
        },
        style,
      ]}
    >
      {busy && <ActivityIndicator color={color} />}
      <Text
        style={{ color, fontFamily: variant === 'ghost' ? fonts.display : fonts.displayBold, fontSize: 16 }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function TextField({ label, style, ...rest }: TextInputProps & { label: string }) {
  const { colors, dark } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ marginVertical: 8 }}>
      <Body tone="muted" bold style={{ fontSize: 14, marginBottom: 6 }}>
        {label}
      </Body>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        keyboardAppearance={dark ? 'dark' : 'light'}
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          {
            minHeight: shape.touch + 4,
            borderWidth: shape.edge,
            borderColor: focused ? colors.bar : colors.line,
            borderRadius: shape.radiusSm,
            backgroundColor: colors.surface,
            color: colors.ink,
            paddingHorizontal: 12,
            fontFamily: fonts.body,
            fontSize: 16,
          },
          style,
        ]}
      />
    </View>
  );
}

export function Checkbox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: shape.touch }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 6,
          borderWidth: 2.5,
          borderColor: colors.line,
          backgroundColor: value ? colors.mint : colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {value && (
          <Text style={{ color: colors.onAccent, fontFamily: fonts.bodyHeavy, fontSize: 15 }}>✓</Text>
        )}
      </View>
      <Body bold>{label}</Body>
    </Pressable>
  );
}

/** An error message that screen readers announce as soon as it appears. */
export function ErrorText({ children }: { children: ReactNode }) {
  return (
    <Body
      tone="bad"
      bold
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      style={{ marginVertical: 8 }}
    >
      {children}
    </Body>
  );
}
