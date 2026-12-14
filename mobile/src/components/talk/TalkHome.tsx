// Talk's start screen: one question, one black button, and a line of small links (the topic,
// today's count, cards to review). Sao waits on the hill.
import type { Topic } from '@shared/apiClient';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import Scene from '@/components/brand/Scene';
import TopicLabel from '@/components/learning/TopicLabel';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import SmallLink from '@/components/ui/SmallLink';
import { Title, Txt } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

export default function TalkHome({
  username,
  topic,
  todayTurns,
  dueCount,
  error,
  busy,
  onStart,
  onPickTopic,
  onReview,
}: {
  username: string;
  topic: Topic | null;
  todayTurns: number | undefined;
  dueCount: number;
  error: string;
  busy: boolean;
  onStart: () => void;
  onPickTopic: () => void;
  onReview?: () => void; // shown when there are cards to review
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1 }}>
      <Scene height="tall" sao={{ x: 14, y: 12, size: 84 }} say={t('home.hello', { name: username })} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 28, paddingBottom: 24 }}>
        <View style={{ alignItems: 'center', gap: 16 }}>
          <Badge withSao live="on">
            {t('home.badge')}
          </Badge>
          <Title size="lg" accent={t('home.accent')} center>
            {t('home.title')}
          </Title>
          <Txt size="lead" tone="mute" center style={{ maxWidth: 420 }}>
            {t('home.lede')}
          </Txt>
          <Button
            size="lg"
            icon="mic"
            title={t('home.start')}
            onPress={onStart}
            disabled={!topic}
            busy={busy}
          />
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {topic && (
              <SmallLink onPress={onPickTopic} label={`${topic.name}, ${t('talk.changeTopic')}`}>
                <TopicLabel topic={topic} />
                <Icon name="down" size="sm" color={colors.mute} />
              </SmallLink>
            )}
            {todayTurns !== undefined && (
              <Txt size="small" tone="mute" style={{ paddingHorizontal: 6 }}>
                {t('home.today', { count: todayTurns })}
              </Txt>
            )}
            {dueCount > 0 && onReview && (
              <SmallLink onPress={onReview}>
                <Txt size="small" weight="medium" tone="blue">
                  {t('home.toReview', { count: dueCount })}
                </Txt>
                <Icon name="arrow" size="sm" color={colors.blue} />
              </SmallLink>
            )}
          </View>
          {!!error && (
            <View
              accessibilityRole="alert"
              style={{ padding: 12, borderRadius: 12, backgroundColor: colors.redSoft, alignSelf: 'stretch' }}
            >
              <Txt size="small" tone="red" center>
                {error}
              </Txt>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
