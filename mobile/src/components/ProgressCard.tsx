// Streak, today's sentences, recent score and a 14-day bar chart of sentences per day.
// Ported from the web's ProgressCard: tap a bar for its day; screen readers read each day as a
// button with its numbers. Bump refreshKey to reload.
import type { Progress } from '@shared/apiClient';
import { axisLabel, dayName, sentencesLabel, tipSide } from '@shared/progress';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { api } from '@/api';
import LoadError from '@/components/LoadError';
import { Body, Card, Heading } from '@/components/ui';
import { fonts, useTheme } from '@/theme';

const PLOT_HEIGHT = 110;

function Stat({ value, label }: { value: string | number; label: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${value} ${label}`}
      style={{
        flexGrow: 1,
        flexBasis: '45%',
        borderWidth: 2,
        borderColor: colors.line,
        borderRadius: 14,
        backgroundColor: colors.surface2,
        padding: 10,
      }}
    >
      <Body style={{ fontFamily: fonts.displayBold, fontSize: 24, lineHeight: 30 }}>{value}</Body>
      <Body tone="muted" bold style={{ fontSize: 13 }}>
        {label}
      </Body>
    </View>
  );
}

export default function ProgressCard({ refreshKey = 0 }: { refreshKey?: number }) {
  const { colors } = useTheme();
  const [data, setData] = useState<Progress | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0); // bumped by "Try again"
  const [picked, setPicked] = useState<number | null>(null); // the tapped day

  useEffect(() => {
    let cancelled = false;
    api
      .getProgress()
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError('');
      })
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [refreshKey, attempt]);

  if (error) {
    return <LoadError what="your progress" message={error} onRetry={() => setAttempt((n) => n + 1)} />;
  }
  if (!data) return <Body tone="muted">Loading your progress...</Body>;

  const max = Math.max(1, ...data.days.map((d) => d.turns));
  const quiet = data.days.every((d) => d.turns === 0); // nothing to chart yet
  const tip = picked !== null ? data.days[picked] : null;
  const side = picked !== null ? tipSide(picked, data.days.length) : '';

  return (
    <Card style={{ gap: 12 }}>
      <Heading size={20}>Your progress</Heading>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Stat value={`🔥 ${data.streak}`} label={data.streak === 1 ? 'day streak' : 'days streak'} />
        <Stat value={data.today_turns} label="sentences today" />
        <Stat value={data.avg_score_7d ?? '—'} label="avg score, 7 days" />
        <Stat value={data.total_turns} label="sentences in total" />
      </View>

      <Body tone="muted" bold style={{ fontSize: 14 }}>
        Sentences per day, last 14 days
      </Body>
      {quiet ? (
        <Body tone="muted">
          No practice in the last 14 days yet. Say a few sentences to Sao and your days will show up here.
        </Body>
      ) : (
        <View>
          <View style={{ height: PLOT_HEIGHT, flexDirection: 'row', alignItems: 'flex-end', gap: 3 }}>
            {data.days.map((d, i) => {
              const label = `${dayName(d.date, { weekday: 'long', month: 'long', day: 'numeric' })}: ${sentencesLabel(
                d.turns,
              )}${d.avg_score !== null ? `, average score ${d.avg_score}` : ''}`;
              return (
                <Pressable
                  key={d.date}
                  onPress={() => setPicked((p) => (p === i ? null : i))}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}
                >
                  <View
                    style={{
                      height: d.turns ? `${(d.turns / max) * 100}%` : 2,
                      minHeight: 2,
                      borderTopLeftRadius: 4,
                      borderTopRightRadius: 4,
                      backgroundColor: d.turns
                        ? picked === i
                          ? colors.bubblegum
                          : colors.bar
                        : colors.divider,
                    }}
                  />
                </Pressable>
              );
            })}
          </View>
          {/* Only the labelled days (first, a week later, today): one label per bar does not fit. */}
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
          >
            {[0, 7, data.days.length - 1].map((i) => (
              <Body key={i} tone="muted" style={{ fontSize: 12 }}>
                {axisLabel(data.days, i)}
              </Body>
            ))}
          </View>
          {tip && (
            <View
              style={{
                alignSelf: side === 'start' ? 'flex-start' : side === 'end' ? 'flex-end' : 'center',
                marginTop: 8,
                borderWidth: 2,
                borderColor: colors.line,
                borderRadius: 12,
                backgroundColor: colors.note,
                paddingHorizontal: 12,
                paddingVertical: 6,
              }}
            >
              <Body bold>{dayName(tip.date, { weekday: 'short', month: 'short', day: 'numeric' })}</Body>
              <Body>
                {sentencesLabel(tip.turns)}
                {tip.avg_score !== null ? ` · avg score ${tip.avg_score}` : ''}
              </Body>
            </View>
          )}
        </View>
      )}
    </Card>
  );
}
