// The level test, opened as a modal: a short intro, sentences to read aloud, questions to answer,
// then the estimated level. Each opening is a fresh test.
import type { PlacementResult } from '@shared/apiClient';
import { appendAnswer, cleanAnswers, testSteps, type TestStep } from '@shared/placement';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import LevelResult from '@/components/progress/LevelResult';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import LoadError from '@/components/ui/LoadError';
import { Title, Txt } from '@/components/ui/Text';
import { useSay } from '@/hooks/useSay';
import { hasRecognition, listenOnce, stopListening, stopSpeaking } from '@/lib/speech';
import { usePrefs } from '@/state/prefs';
import { useProgress } from '@/state/progress';
import { useTheme } from '@/lib/theme';

type Stage = 'intro' | 'test' | 'sending' | 'result';

function LevelBadge({ result }: { result: PlacementResult }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.blue,
        }}
      >
        <Txt size="heading" weight="bold" style={{ color: '#fff' }}>
          {result.level}
        </Txt>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt weight="semibold" tone="inkStrong">
          {t(`level.name.${result.level}`)}
        </Txt>
        <Txt size="small" tone="mute">
          {t('progress.practiceAt', { level: t(`level.practice.${result.practice_level}`) })}
        </Txt>
      </View>
    </View>
  );
}

export default function PlacementScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const say = useSay();
  const { prefs } = usePrefs();
  const { setPlacement } = useProgress();
  const voiceInput = hasRecognition();

  const [steps, setSteps] = useState<TestStep[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [stage, setStage] = useState<Stage>('intro');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<PlacementResult | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  // Closing the test stops Sao and the mic.
  useFocusEffect(
    useCallback(
      () => () => {
        stopSpeaking();
        stopListening();
      },
      [],
    ),
  );

  useEffect(() => {
    let cancelled = false;
    api
      .getPlacementTest()
      .then((test) => !cancelled && setSteps(testSteps(test)))
      .catch((e: Error) => !cancelled && setLoadError(e.message));
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const step = steps?.[index];
  const answer = (step && answers[step.id]) || '';
  const setAnswer = (text: string) => step && setAnswers((a) => ({ ...a, [step.id]: text }));
  const last = !!steps && index === steps.length - 1;
  const readCount = steps ? steps.filter((s) => s.kind === 'read').length : 0;
  const sending = stage === 'sending';

  async function record() {
    if (!step) return;
    setError('');
    stopSpeaking();
    setListening(true);
    try {
      const heard = await listenOnce();
      if (!alive.current) return;
      // A sentence is read in one go; an answer can be said in several.
      setAnswer(step.kind === 'read' ? heard : appendAnswer(answer, heard));
    } catch (e) {
      if (alive.current) setError((e as Error).message);
    } finally {
      if (alive.current) setListening(false);
    }
  }

  async function finish() {
    const clean = cleanAnswers(answers);
    if (!Object.keys(clean).length) {
      setError(t('placement.needAnswer'));
      return;
    }
    setStage('sending');
    setError('');
    try {
      const r = await api.submitPlacement(clean, prefs.explainLang);
      if (!alive.current) return;
      setResult(r);
      setStage('result');
      if (r.saved !== false) setPlacement(r); // a rough estimate that was not saved changes nothing
    } catch (e) {
      if (!alive.current) return;
      setError(t('placement.rateFailed', { error: (e as Error).message }));
      setStage('test');
    }
  }

  function next() {
    stopSpeaking();
    setError('');
    if (last) finish();
    else setIndex((i) => i + 1);
  }

  let body;
  if (loadError) {
    body = (
      <LoadError
        what={t('placement.what')}
        message={loadError}
        onRetry={() => {
          setLoadError('');
          setAttempt((n) => n + 1);
        }}
      />
    );
  } else if (!steps) {
    body = <Txt tone="mute">{t('common.loading')}</Txt>;
  } else if (stage === 'intro') {
    body = (
      <View style={{ gap: 14 }}>
        <Txt size="lead" tone="inkStrong">
          {t('placement.intro')}
        </Txt>
        {[
          t('placement.step1', { count: readCount }),
          t('placement.step2', { count: steps.length - readCount }),
        ].map((line, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
            <Txt weight="semibold" tone="blue" style={{ width: 20 }}>{`${i + 1}.`}</Txt>
            <Txt style={{ flex: 1 }}>{line}</Txt>
          </View>
        ))}
        <Txt size="small" tone="mute">
          {t('placement.why')}
        </Txt>
        {!voiceInput && (
          <Txt size="small" tone="mute">
            {t('placement.typeInstead')}
          </Txt>
        )}
        <Button size="lg" block title={t('placement.start')} onPress={() => setStage('test')} />
      </View>
    );
  } else if (stage === 'result' && result) {
    body = (
      <View style={{ gap: 18 }}>
        <LevelBadge result={result} />
        <LevelResult result={result} />
        <Button block title={t('common.done')} onPress={() => router.back()} />
      </View>
    );
  } else if (step) {
    body = (
      <View style={{ gap: 14 }}>
        <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
          <Txt size="small" tone="mute">
            {t('placement.stepOf', { n: index + 1, total: steps.length })}
          </Txt>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.chipBg, overflow: 'hidden' }}>
            <View
              style={{
                width: `${((index + 1) / steps.length) * 100}%`,
                height: '100%',
                backgroundColor: colors.blue,
              }}
            />
          </View>
        </View>
        <Txt size="small" weight="semibold" tone="mute">
          {step.kind === 'read' ? t('placement.readAsk') : t('placement.answerAsk')}
        </Txt>
        <Txt
          size={step.kind === 'read' ? 'heading' : 'lead'}
          weight={step.kind === 'read' ? 'semibold' : 'medium'}
          tone="inkStrong"
        >
          {step.text}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {step.kind === 'question' && (
            <Button variant="ghost" icon="volume" title={t('common.listen')} onPress={() => say(step.text)} />
          )}
          {voiceInput && (
            <Button
              icon="mic"
              title={
                listening
                  ? t('practice.listening')
                  : answer && step.kind === 'question'
                    ? t('placement.sayMore')
                    : t('placement.record')
              }
              onPress={record}
              disabled={listening || sending}
            />
          )}
        </View>
        <Field
          label={voiceInput ? t('placement.heardLabel') : t('placement.answerLabel')}
          value={answer}
          onChangeText={setAnswer}
          maxLength={2000}
          multiline
          editable={!sending}
        />
        {!!error && (
          <View
            accessibilityRole="alert"
            style={{ padding: 10, borderRadius: 10, backgroundColor: colors.redSoft }}
          >
            <Txt size="small" tone="red">
              {error}
            </Txt>
          </View>
        )}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button
              variant="ghost"
              block
              title={t('placement.back')}
              onPress={() => setIndex((i) => i - 1)}
              disabled={index === 0 || sending}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              block
              busy={sending}
              title={
                sending
                  ? t('placement.rating')
                  : last
                    ? t('placement.seeLevel')
                    : answer.trim()
                      ? t('placement.next')
                      : t('placement.skip')
              }
              onPress={next}
              disabled={listening}
            />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 18 }}
      >
        <View style={{ flex: 1 }}>
          <Title size="md">{t('placement.title')}</Title>
        </View>
        <Button variant="ghost" icon="x" iconOnly title={t('common.close')} onPress={() => router.back()} />
      </View>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {body}
      </ScrollView>
    </View>
  );
}
