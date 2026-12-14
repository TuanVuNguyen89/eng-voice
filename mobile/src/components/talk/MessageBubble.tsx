// One message in a conversation. Sao's are white with its face on the left; the learner's are
// black on the right, with the corrected phrases underlined and Sao's feedback below.
// LiveBubble is what the learner is saying right now; TypingBubble is Sao thinking.
import type { Message } from '@shared/apiClient';
import { markMistakes } from '@shared/markMistakes';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Animated, Easing, Text, View } from 'react-native';
import Mascot from '@/components/brand/Mascot';
import AudioClip from '@/components/learning/AudioClip';
import FeedbackCard from '@/components/learning/FeedbackCard';
import ListenButton from '@/components/learning/ListenButton';
import { Txt } from '@/components/ui/Text';
import { fonts, useTheme } from '@/lib/theme';

export type ChatMessage = Message & { pending?: boolean; failed?: boolean };

const TEXT = { fontFamily: fonts.regular, fontSize: 15.5, lineHeight: 22 };
const RADIUS = 14;

function SaoFace({ hidden }: { hidden?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: 30,
        height: 30,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.line,
        opacity: hidden ? 0 : 1,
      }}
    >
      <Mascot size={22} decorative still />
    </View>
  );
}

function SaoRow({ children, hideFace }: { children: ReactNode; hideFace?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, maxWidth: '88%' }}>
      <SaoFace hidden={hideFace} />
      {children}
    </View>
  );
}

export default function MessageBubble({
  message,
  openFeedback = false,
}: {
  message: ChatMessage;
  openFeedback?: boolean;
}) {
  const { t } = useTranslation();
  const { colors, dark } = useTheme();
  const { role, text, feedback, audio_url: audioUrl, pending, failed } = message;

  if (role === 'assistant') {
    return (
      <SaoRow>
        <View
          accessible
          accessibilityLabel={`${t('talk.saoSays')} ${text}`}
          style={{
            flexShrink: 1,
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 2,
            paddingVertical: 10,
            paddingLeft: 14,
            paddingRight: 4,
            borderRadius: RADIUS,
            borderBottomLeftRadius: 4,
            borderWidth: 1,
            borderColor: colors.line,
            backgroundColor: colors.surface,
          }}
        >
          <Text style={[TEXT, { color: colors.inkStrong, flexShrink: 1 }]}>{text}</Text>
          <ListenButton text={text} />
        </View>
      </SaoRow>
    );
  }

  return (
    <View style={{ alignSelf: 'flex-end', alignItems: 'flex-end', gap: 6, maxWidth: '88%' }}>
      <View
        accessible
        accessibilityLabel={`${t('talk.youSaid')} ${text}`}
        style={{
          paddingVertical: 10,
          paddingHorizontal: 14,
          borderRadius: RADIUS,
          borderBottomRightRadius: 4,
          backgroundColor: colors.btn,
          opacity: failed ? 0.6 : 1,
        }}
      >
        <Text style={[TEXT, { color: colors.btnInk }]}>
          {markMistakes(text, feedback?.corrections).map((p, i) =>
            p.bad ? (
              <Text
                key={i}
                style={{
                  textDecorationLine: 'underline',
                  textDecorationStyle: 'dotted',
                  textDecorationColor: dark ? colors.red : '#ff8a8f',
                }}
              >
                {p.text}
              </Text>
            ) : (
              p.text
            ),
          )}
        </Text>
      </View>
      {(pending || failed || audioUrl) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {pending && (
            <Txt size="caption" tone="mute">
              {t('talk.sending')}
            </Txt>
          )}
          {failed && (
            <Txt size="caption" tone="red" weight="medium">
              {t('talk.notSaved')}
            </Txt>
          )}
          {!!audioUrl && <AudioClip url={audioUrl} />}
        </View>
      )}
      {feedback && <FeedbackCard feedback={feedback} defaultOpen={openFeedback} />}
    </View>
  );
}

/** What the learner is saying right now, before it is sent. */
export function LiveBubble({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        alignSelf: 'flex-end',
        maxWidth: '88%',
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: RADIUS,
        borderBottomRightRadius: 4,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: colors.faint,
        backgroundColor: colors.glass,
      }}
    >
      <Text style={[TEXT, { color: colors.mute }]}>{text}</Text>
    </View>
  );
}

function Dot({ delay }: { delay: number }) {
  const { colors } = useTheme();
  const [y] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(y, {
            toValue: -4,
            duration: 250,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(y, {
            toValue: 0,
            duration: 250,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.delay(500 - delay),
        ]),
      );
      loop.start();
    });
    return () => loop?.stop();
  }, [y, delay]);
  return (
    <Animated.View
      style={{
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: colors.faint,
        transform: [{ translateY: y }],
      }}
    />
  );
}

/** Sao is thinking: three bobbing dots in a bubble. */
export function TypingBubble() {
  const { colors } = useTheme();
  return (
    <SaoRow hideFace>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          flexDirection: 'row',
          gap: 4,
          paddingVertical: 14,
          paddingHorizontal: 16,
          borderRadius: RADIUS,
          borderBottomLeftRadius: 4,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.surface,
        }}
      >
        {[0, 150, 300].map((d) => (
          <Dot key={d} delay={d} />
        ))}
      </View>
    </SaoRow>
  );
}
