// The big round mic, in Talk and Practice. Live, two blue rings ripple out of it and a soft halo
// grows with the learner's voice: pass `level` (an Animated.Value from 0 to 1, updated with setValue).
// Busy, it shows a spinner and cannot be pressed.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, View } from 'react-native';
import Icon, { type IconName } from '@/components/ui/Icon';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTheme } from '@/lib/theme';

function Ring({ size, delay }: { size: number; delay: number }) {
  const { colors } = useTheme();
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(t, {
        toValue: 1,
        duration: 2000,
        delay,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [t, delay]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 2,
        borderColor: colors.blue,
        opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
        transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }],
      }}
    />
  );
}

export default function Mic({
  state,
  level,
  icon = 'mic',
  label,
  onPress,
  size = 60,
}: {
  state: 'idle' | 'live' | 'busy';
  level?: Animated.Value;
  icon?: IconName;
  label: string;
  onPress: () => void;
  size?: number;
}) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const live = state === 'live';
  const busy = state === 'busy';

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {live && level && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.blueSoft,
            transform: [{ scale: level.interpolate({ inputRange: [0, 1], outputRange: [1, 1.46] }) }],
          }}
        />
      )}
      {live && !reduceMotion && (
        <>
          <Ring size={size} delay={0} />
          <Ring size={size} delay={1000} />
        </>
      )}
      <Pressable
        onPress={onPress}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: busy, busy }}
        style={({ pressed }) => ({
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: pressed ? colors.btnHover : colors.btn,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: busy ? 0.8 : 1,
          transform: [{ scale: pressed ? 0.95 : 1 }],
        })}
      >
        {busy ? (
          <ActivityIndicator color={colors.btnInk} />
        ) : (
          <Icon name={icon} size="lg" color={colors.btnInk} />
        )}
      </Pressable>
    </View>
  );
}
