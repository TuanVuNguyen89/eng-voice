// The big round mic button. While listening it says "Send" and a ring around it grows with the
// learner's voice: pass `level` (an Animated.Value from 0 to 1) and update it with setValue.
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, Text, View } from 'react-native';
import { fonts, shape, useTheme } from '@/theme';

const SIZE = 64;

export default function MicButton({
  live,
  level,
  disabled,
  label,
  onPress,
}: {
  live: boolean;
  level: Animated.Value;
  disabled?: boolean;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  const scale = level.interpolate({ inputRange: [0, 1], outputRange: [1, reduceMotion ? 1.12 : 1.45] });

  return (
    <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
      {live && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: SIZE,
            height: SIZE,
            borderRadius: SIZE / 2,
            backgroundColor: colors.sun,
            opacity: 0.55,
            transform: [{ scale }],
          }}
        />
      )}
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!disabled }}
        style={({ pressed }) => ({
          width: SIZE,
          height: SIZE,
          borderRadius: SIZE / 2,
          borderWidth: shape.edge,
          borderColor: colors.line,
          backgroundColor: live ? colors.sun : colors.bubblegum,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.5 : 1,
          boxShadow: pressed ? 'none' : `${shape.popSm}px ${shape.popSm}px 0 ${colors.shade}`,
          transform: pressed ? [{ translateX: shape.popSm }, { translateY: shape.popSm }] : [],
        })}
      >
        {live ? (
          <Text style={{ fontFamily: fonts.displayBold, fontSize: 16, color: colors.onAccent }}>Send</Text>
        ) : (
          <Text style={{ fontSize: 26 }}>🎤</Text>
        )}
      </Pressable>
    </View>
  );
}
