// An open conversation with Sao, on the meadow: the title, the messages with Sao's feedback, and
// the mic dock. subject: the topic or role-play being talked about. Mount it with key={sessionId}.
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import Scene from '@/components/brand/Scene';
import TopicLabel from '@/components/learning/TopicLabel';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import Sheet from '@/components/ui/Sheet';
import SmallLink from '@/components/ui/SmallLink';
import { Txt } from '@/components/ui/Text';
import { useKeyboardInset } from '@/hooks/useKeyboardInset';
import { useVoiceTurns } from '@/hooks/useVoiceTurns';
import { usePrefs } from '@/state/prefs';
import { useTheme } from '@/theme';
import ConversationReview from './ConversationReview';
import MessageBubble, { LiveBubble, TypingBubble } from './MessageBubble';
import MicDock, { type Phase } from './MicDock';
import MissionBar from './MissionBar';
import WordsRow from './WordsRow';

const BADGE: Record<Phase, ['ready' | 'listening' | 'thinking' | 'speaking', 'idle' | 'on' | 'busy']> = {
  idle: ['ready', 'idle'],
  listening: ['listening', 'on'],
  thinking: ['thinking', 'busy'],
  speaking: ['speaking', 'on'],
};

export default function Conversation({
  sessionId,
  fresh,
  subject,
  isRolePlay,
  aiEnabled,
  onSpoke,
  onRestart,
  onLeave,
  onPickTopic,
}: {
  sessionId: string;
  fresh: boolean;
  subject: { id: string; name: string; words: string[] } | null;
  isRolePlay: boolean;
  aiEnabled: boolean;
  onSpoke: (spoke: boolean) => void;
  onRestart: () => void;
  onLeave: () => void;
  onPickTopic: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { prefs } = usePrefs();
  const turns = useVoiceTurns({ sessionId, fresh });
  const { messages, scenario, phase, live, error } = turns;
  const [reviewing, setReviewing] = useState(false);
  const { ref: frameRef, inset } = useKeyboardInset();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const spoken = messages.filter((m) => m.role === 'user' && !m.failed).length;
  useEffect(() => onSpoke(spoken > 0), [spoken, onSpoke]);

  function openReview() {
    turns.stop();
    setReviewing(true);
  }

  // Only the newest feedback opens by itself; older ones fold into a one-line pill.
  const latestFeedbackId = [...messages].reverse().find((m) => m.role === 'user' && m.feedback)?.id;
  const [badgeKey, dot] = BADGE[phase];

  return (
    <View ref={frameRef} style={{ flex: 1, paddingBottom: inset }}>
      {/* Sao is on the badge and beside each reply here; the hill stays clear for the mic dock. */}
      <Scene height="tall" />

      <View style={{ paddingHorizontal: 16, paddingTop: 12, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Badge withSao live={dot}>
            {t(`talk.badge.${badgeKey}`)}
          </Badge>
          {spoken > 0 && (
            <Txt size="small" tone="mute">
              {t('talk.sentences', { count: spoken })}
            </Txt>
          )}
        </View>
        {scenario && (
          <Txt size="small" tone="mute">
            {t('talk.roles', { sao: scenario.sao_role, you: scenario.learner_role })}
          </Txt>
        )}
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginHorizontal: -10 }}>
          {subject && (
            <SmallLink onPress={onPickTopic} label={`${subject.name}, ${t('talk.changeTopic')}`}>
              <TopicLabel topic={subject} scenario={isRolePlay} />
              <Icon name="down" size="sm" color={colors.mute} />
            </SmallLink>
          )}
          <SmallLink onPress={onRestart}>
            <Icon name="refresh" size="sm" color={colors.mute} />
            <Txt size="small" weight="medium" tone="inkStrong">
              {t('talk.newConversation')}
            </Txt>
          </SmallLink>
        </View>
        {!!subject?.words?.length && <WordsRow words={subject.words} />}
        {scenario && (
          <MissionBar scenario={scenario} aiEnabled={aiEnabled} onReview={spoken ? openReview : null} />
        )}
      </View>

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} openFeedback={m.id === latestFeedbackId} />
        ))}
        {phase === 'listening' && !!live && <LiveBubble text={live} />}
        {phase === 'thinking' && <TypingBubble />}
      </ScrollView>

      <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
        <MicDock
          phase={phase}
          level={turns.level}
          status={error || t(`talk.status.${phase}`)}
          statusIsError={!!error}
          canFinish={spoken > 0}
          onMic={turns.pressMic}
          onStop={turns.stop}
          onFinish={openReview}
          onType={turns.sendTyped}
        />
      </View>

      <Sheet
        open={reviewing}
        onClose={() => setReviewing(false)}
        title={t('review.title')}
        footer={
          <View style={{ gap: 8 }}>
            <Button title={t('review.done')} block onPress={onLeave} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Button
                  variant="ghost"
                  title={t('talk.keepTalking')}
                  block
                  onPress={() => setReviewing(false)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  variant="ghost"
                  icon="refresh"
                  title={t('talk.newConversation')}
                  block
                  onPress={onRestart}
                />
              </View>
            </View>
          </View>
        }
      >
        {reviewing && <ConversationReview sessionId={sessionId} lang={prefs.explainLang} />}
      </Sheet>
    </View>
  );
}
