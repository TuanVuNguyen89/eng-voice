// The painted meadow at the bottom of a screen, by day or by night, like the web's <Scene>.
// Decorative: hidden from screen readers. The clouds drift unless the phone asks for less motion.
import { nativeScene } from '@shared/nativeScene';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop, SvgXml } from 'react-native-svg';
import Mascot, { type Mood } from '@/components/brand/Mascot';
import { Txt } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

const HEIGHTS = { tall: 0.5, low: 0.36, footer: 0.3 } as const;

export interface SceneProps {
  /** 'tall' and 'low' sit behind the screen; 'footer' is a strip at the end of a scrolling page. */
  height?: keyof typeof HEIGHTS;
  /** Sao on the hill: x and y in % from the bottom left of the scene, size in px. */
  sao?: { x: number; y: number; size: number };
  /** A speech bubble to the right of Sao: keep Sao on the left half when it speaks. */
  say?: string;
  mood?: Mood;
}

function useDrift(slow: boolean) {
  const [x] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return;
      const duration = slow ? 60000 : 40000;
      const ease = Easing.inOut(Easing.sin);
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(x, { toValue: 1, duration, easing: ease, useNativeDriver: true }),
          Animated.timing(x, { toValue: 0, duration, easing: ease, useNativeDriver: true }),
        ]),
      );
      loop.start();
    });
    return () => loop?.stop();
  }, [x, slow]);
  return x.interpolate({ inputRange: [0, 1], outputRange: [-30, 30] });
}

function Cloud({ xml, slow }: { xml: string; slow: boolean }) {
  const translateX = useDrift(slow);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX }] }]}>
      <SvgXml xml={xml} width="100%" height="100%" />
    </Animated.View>
  );
}

export default function Scene({ height = 'tall', sao, say, mood = 'idle' }: SceneProps) {
  const { colors } = useTheme();
  const { height: screen } = useWindowDimensions();
  const art = useMemo(() => nativeScene(colors), [colors]);
  const h = Math.round(screen * HEIGHTS[height]);
  const footer = height === 'footer';
  return (
    <View
      pointerEvents="box-none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={
        footer
          ? { height: h, marginTop: -24 }
          : { position: 'absolute', left: 0, right: 0, bottom: 0, height: h }
      }
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <SvgXml xml={art.base} width="100%" height="100%" />
        {art.clouds.map((c, i) => (
          <Cloud key={i} xml={c.xml} slow={c.slow} />
        ))}
        {/* the top fades into the page, like the web's mask */}
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
          <Defs>
            <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.bg} stopOpacity="1" />
              <Stop offset="0.34" stopColor={colors.bg} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#fade)" />
        </Svg>
      </View>
      {sao && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: `${sao.x}%`,
            bottom: `${sao.y}%`,
            flexDirection: 'row',
            alignItems: 'flex-start',
          }}
        >
          <Mascot mood={mood} size={sao.size} decorative />
          {say ? (
            <View
              style={{
                marginTop: 4,
                marginLeft: -4,
                maxWidth: 180,
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 12,
                backgroundColor: colors.surface,
              }}
            >
              <Txt size="small" weight="medium" tone="inkStrong">
                {say}
              </Txt>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
}
