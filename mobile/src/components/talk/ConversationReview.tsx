// Sao's review of one conversation: a note, the numbers, what went well, what to fix, sounds and
// phrases to practise, and a next step. Loads GET /api/sessions/{id}/review when shown.
import type { ExplainLang, SessionReview } from '@shared/apiClient';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { api } from '@/lib/api';
import Mascot from '@/components/brand/Mascot';
import { CorrectionRow, PhraseRow, WordRow } from '@/components/learning/FixRows';
import Icon from '@/components/ui/Icon';
import LoadError from '@/components/ui/LoadError';
import Panel from '@/components/ui/Panel';
import Stat from '@/components/ui/Stat';
import { Txt } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Txt size="small" weight="semibold" tone="mute" accessibilityRole="header">
        {title}
      </Txt>
      {children}
    </View>
  );
}

export default function ConversationReview({ sessionId, lang }: { sessionId: string; lang: ExplainLang }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [state, setState] = useState<{ key: string; review: SessionReview | null; error: string }>({
    key: '',
    review: null,
    error: '',
  });
  const [attempt, setAttempt] = useState(0); // bumped by "Try again"
  const key = `${sessionId}:${lang}:${attempt}`;

  useEffect(() => {
    let cancelled = false;
    api
      .getReview(sessionId, lang)
      .then((review) => !cancelled && setState({ key, review, error: '' }))
      .catch((e: Error) => !cancelled && setState({ key, review: null, error: e.message }));
    return () => {
      cancelled = true;
    };
  }, [sessionId, lang, key]);

  const review = state.key === key ? state.review : null;
  const error = state.key === key ? state.error : '';

  if (error) {
    return <LoadError what={t('review.what')} message={error} onRetry={() => setAttempt((n) => n + 1)} />;
  }
  if (!review) {
    return (
      <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Mascot mood="thinking" size={40} decorative />
        <Txt tone="mute">{t('review.reading')}</Txt>
      </View>
    );
  }

  return (
    <View accessibilityLiveRegion="polite" style={{ gap: 18 }}>
      <Panel style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <Mascot mood="happy" size={40} decorative />
        <Txt tone="inkStrong" style={{ flex: 1 }}>
          {review.overall || t('review.fallback')}
        </Txt>
      </Panel>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stat compact value={review.turns} label={t('review.sentences', { count: review.turns })} />
        <Stat compact value={review.words} label={t('review.words', { count: review.words })} />
        <Stat compact value={review.avg_score ?? '—'} label={t('review.avgScore')} />
      </View>

      {review.strengths.length > 0 && (
        <Part title={t('review.wentWell')}>
          {review.strengths.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
              <Icon name="check" size="sm" color={colors.green} />
              <Txt style={{ flex: 1 }}>{s}</Txt>
            </View>
          ))}
        </Part>
      )}

      {review.corrections.length > 0 && (
        <Part title={t('review.fixThese')}>
          {review.corrections.map((c, i) => (
            <CorrectionRow key={i} said={c.said} better={c.better} why={c.why} />
          ))}
        </Part>
      )}

      {review.tips.length > 0 && (
        <Part title={t('review.sounds')}>
          {review.tips.map((tip, i) => (
            <WordRow key={i} word={tip.word} tip={tip.tip} />
          ))}
        </Part>
      )}

      {review.phrases.length > 0 && (
        <Part title={t('review.phrases')}>
          {review.phrases.map((p, i) => (
            <PhraseRow key={i} phrase={p.phrase} meaning={p.meaning} />
          ))}
        </Part>
      )}

      {!!review.next_step && (
        <View
          style={{
            flexDirection: 'row',
            gap: 8,
            padding: 12,
            borderRadius: 12,
            backgroundColor: colors.blueSoft,
          }}
        >
          <Icon name="flag" size="sm" color={colors.blue} />
          <Txt style={{ flex: 1 }}>
            <Txt weight="semibold" tone="blue">
              {t('review.nextStep')}
            </Txt>{' '}
            {review.next_step}
          </Txt>
        </View>
      )}
    </View>
  );
}
