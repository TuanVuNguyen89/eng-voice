// One line of a conversation: Sao's messages sit left with the mascot, the learner's sit right.
// `children` goes inside the bubble, `after` under it (the feedback card).
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Mascot, { type Mood } from '@/components/brand/Mascot';
import { Body } from '@/components/ui';
import { shape, useTheme } from '@/theme';

export type BubbleState = 'normal' | 'failed' | 'live' | 'typing';

export default function MessageRow({
  sender,
  mood = 'idle',
  state = 'normal',
  after,
  children,
}: {
  sender: 'user' | 'assistant';
  mood?: Mood;
  state?: BubbleState;
  after?: ReactNode;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const mine = sender === 'user';
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: mine ? 'flex-end' : 'flex-start',
        alignItems: 'flex-end',
        gap: 8,
        marginVertical: 6,
      }}
    >
      {!mine && <Mascot mood={mood} size={36} />}
      <View style={{ maxWidth: '84%', alignItems: mine ? 'flex-end' : 'flex-start', gap: 4 }}>
        <Body tone="muted" bold style={{ fontSize: 12, marginHorizontal: 6 }}>
          {mine ? 'You' : 'Sao'}
        </Body>
        <View
          style={{
            backgroundColor: !mine
              ? colors.surface
              : state === 'failed'
                ? colors.badBg
                : state === 'live'
                  ? colors.sun
                  : colors.mint,
            borderColor: colors.line,
            borderWidth: shape.edge,
            borderRadius: 20,
            borderBottomRightRadius: mine ? 6 : 20,
            borderBottomLeftRadius: mine ? 20 : 6,
            paddingVertical: 10,
            paddingHorizontal: 14,
            opacity: state === 'live' ? 0.85 : 1,
            boxShadow: `${shape.popSm}px ${shape.popSm}px 0 ${colors.shade}`,
            gap: 8,
          }}
        >
          {children}
        </View>
        {after}
      </View>
    </View>
  );
}

/** The text inside a bubble. Text on mint and sun stays dark in both themes, like the web. */
export function BubbleText({
  sender,
  state = 'normal',
  children,
}: {
  sender: 'user' | 'assistant';
  state?: BubbleState;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const onAccent = sender === 'user' && state !== 'failed';
  return (
    <Body
      style={{
        color: onAccent ? colors.onAccent : colors.ink,
        fontStyle: state === 'live' ? 'italic' : 'normal',
        letterSpacing: state === 'typing' ? 3 : 0,
      }}
      bold={state === 'typing'}
    >
      {children}
    </Body>
  );
}
