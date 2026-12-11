// Sao, the tutor: a round red sticker with a gold star, wearing a conical straw hat.
// Same drawing as frontend/src/components/brand/Mascot.jsx. Its mood follows the app state.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Animated, Easing } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Polygon } from 'react-native-svg';

export type Mood = 'idle' | 'listening' | 'thinking' | 'speaking' | 'happy';

const STAR =
  '60.0,85.5 62.5,91.6 69.0,92.1 64.0,96.3 65.6,102.7 60.0,99.2 54.4,102.7 56.0,96.3 51.0,92.1 57.5,91.6';

const MOUTH: Record<Mood, string> = {
  idle: 'M51 81 Q60 89 69 81',
  listening: 'M54 83 Q60 81 66 83', // small, attentive
  thinking: 'M51 81 Q60 89 69 81',
  speaking: 'M51 81 Q60 89 69 81',
  happy: 'M48 82 Q60 94 72 82', // big smile
};

const INK = '#1F2140';
const RED = '#E53935';

/**
 * decorative: hidden from screen readers (text next to it already says who it is).
 * still: no bobbing, for small avatars.
 */
export default function Mascot({
  mood = 'idle',
  size = 96,
  decorative = false,
  still = false,
}: {
  mood?: Mood;
  size?: number;
  decorative?: boolean;
  still?: boolean;
}) {
  const { t } = useTranslation();
  // A gentle bob, like the web; skipped when the phone asks for reduced motion.
  const [bob] = useState(() => new Animated.Value(0)); // created once, driven natively
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    if (still) return undefined;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(bob, {
            toValue: 1,
            duration: 1600,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(bob, {
            toValue: 0,
            duration: 1600,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
      loop.start();
    });
    return () => loop?.stop();
  }, [bob, still]);

  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -4 * (size / 96)] });

  return (
    <Animated.View
      style={{ width: size, height: size, transform: [{ translateY }] }}
      {...(decorative
        ? { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const }
        : { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel: t(`mascot.${mood}`) })}
    >
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Ellipse cx="46" cy="104" rx="8" ry="5" fill={INK} />
        <Ellipse cx="74" cy="104" rx="8" ry="5" fill={INK} />
        <Circle cx="22" cy="76" r="8" fill={RED} stroke={INK} strokeWidth="3.5" />
        <Circle cx="98" cy="76" r="8" fill={RED} stroke={INK} strokeWidth="3.5" />
        <Circle cx="60" cy="68" r="36" fill={RED} stroke={INK} strokeWidth="4" />
        <Ellipse cx="46" cy="44" rx="9" ry="5" fill="#FFFFFF" opacity={0.35} transform="rotate(-25 46 44)" />
        <Polygon points={STAR} fill="#FFD43B" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <G>
          <Circle cx="46" cy="66" r="8" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
          <Circle cx="74" cy="66" r="8" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
          <Circle cx={mood === 'thinking' ? 49 : 47} cy={mood === 'thinking' ? 64 : 67} r="4" fill={INK} />
          <Circle cx={mood === 'thinking' ? 77 : 75} cy={mood === 'thinking' ? 64 : 67} r="4" fill={INK} />
        </G>
        <Path d={MOUTH[mood]} fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <Circle cx="36" cy="76" r="4" fill="#FF9AA8" />
        <Circle cx="84" cy="76" r="4" fill="#FF9AA8" />
        {/* conical straw hat: wide cone with a point and dark ribs */}
        <G>
          <Path
            d="M14 46 Q60 58 106 46 Q90 30 60 8 Q30 30 14 46 Z"
            fill="#F2D27A"
            stroke={INK}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <Path
            d="M60 9 L60 54 M42 16 Q36 34 26 47 M78 16 Q84 34 94 47"
            fill="none"
            stroke="#B8862B"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </G>
      </Svg>
    </Animated.View>
  );
}
