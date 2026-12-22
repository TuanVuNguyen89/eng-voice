import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { appendAnswer, cleanAnswers, testSteps } from '@shared/placement';
import Button from '../../components/ui/Button';
import LoadError from '../../components/ui/LoadError';
import Modal from '../../components/ui/Modal';
import { MicHelpSteps } from '../../components/voice/MicHelp';
import { isMicBlockedError } from '../../hooks/useMicPermission';
import { voiceErrorText } from '../../i18n';
import { submitPlacement, getPlacementTest } from '../../lib/api';
import { listenOnceWith, speak, stopSpeaking } from '../../lib/speech';
import { useVoice } from '../../state/voice';
import LevelResult from '../progress/LevelResult';
import './placement.css';

/**
 * The level test in a dialog: a short intro, sentences to read aloud, questions to answer, then
 * the estimated level. onDone(result) is called once the result is saved.
 */
export default function PlacementTest({ open, onClose, voiceInput, lang, onDone }) {
  const { t } = useTranslation();
  const voice = useVoice();
  const [steps, setSteps] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [stage, setStage] = useState('intro'); // intro | test | sending | result
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [listening, setListening] = useState(false);
  const [error, setError] = useState(null);
  const [typing, setTyping] = useState(false); // the learner asked to type instead of recording
  const [result, setResult] = useState(null);
  const alive = useRef(true);

  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  // Every opening starts a fresh test.
  useEffect(() => {
    if (!open) return;
    setStage('intro');
    setIndex(0);
    setAnswers({});
    setResult(null);
    setError(null);
  }, [open]);

  useEffect(() => {
    if (!open || steps) return undefined;
    let cancelled = false;
    getPlacementTest()
      .then((test) => !cancelled && setSteps(testSteps(test)))
      .catch((e) => !cancelled && setLoadError(e.message));
    return () => {
      cancelled = true;
    };
  }, [open, steps, attempt]);

  function close() {
    stopSpeaking();
    onClose();
  }

  const step = steps?.[index];
  const answer = (step && answers[step.id]) || '';
  const setAnswer = (text) => setAnswers((a) => ({ ...a, [step.id]: text }));
  const last = steps && index === steps.length - 1;
  const readCount = steps ? steps.filter((s) => s.kind === 'read').length : 0;

  async function record() {
    setError(null);
    stopSpeaking();
    setListening(true);
    try {
      const heard = await listenOnceWith(voiceInput);
      if (!alive.current) return;
      // A sentence is read in one go; an answer can be said in several.
      setAnswer(step.kind === 'read' ? heard : appendAnswer(answer, heard));
    } catch (e) {
      if (alive.current) setError(e);
    } finally {
      if (alive.current) setListening(false);
    }
  }

  async function finish() {
    const clean = cleanAnswers(answers);
    if (!Object.keys(clean).length) {
      setError({ message: t('placement.needAnswer') });
      return;
    }
    setStage('sending');
    setError(null);
    try {
      const r = await submitPlacement(clean, lang);
      if (!alive.current) return;
      setResult(r);
      setStage('result');
      onDone(r);
    } catch (e) {
      if (!alive.current) return;
      setError({ message: t('placement.rateFailed', { error: e.message }) });
      setStage('test');
    }
  }

  function next() {
    stopSpeaking();
    setError(null);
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
    body = <p className="muted">{t('common.loading')}</p>;
  } else if (stage === 'intro') {
    body = (
      <div className="pt-intro">
        <p>{t('placement.intro')}</p>
        <ol>
          <li>{t('placement.step1', { count: readCount })}</li>
          <li>{t('placement.step2', { count: steps.length - readCount })}</li>
        </ol>
        <p className="muted">{t('placement.why')}</p>
        {!voiceInput && <p className="muted">{t('placement.typeInstead')}</p>}
        <div className="modal-actions">
          <Button size="lg" onClick={() => setStage('test')}>
            {t('placement.start')}
          </Button>
        </div>
      </div>
    );
  } else if (stage === 'result' && result) {
    body = (
      <>
        <div className="pt-level">
          <span className="level-code">{result.level}</span>
          <div>
            <b>{t(`level.name.${result.level}`)}</b>
            <p className="muted">
              {t('progress.practiceAt', { level: t(`level.practice.${result.practice_level}`) })}
            </p>
          </div>
        </div>
        <LevelResult result={result} />
        <div className="modal-actions">
          <Button onClick={close}>{t('common.done')}</Button>
        </div>
      </>
    );
  } else {
    const sending = stage === 'sending';
    body = (
      <div className="pt-step">
        <div className="pt-progress" aria-live="polite">
          <span>{t('placement.stepOf', { n: index + 1, total: steps.length })}</span>
          <span className="track" aria-hidden="true">
            <i style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
          </span>
        </div>
        <p className="card-ask">{step.kind === 'read' ? t('placement.readAsk') : t('placement.answerAsk')}</p>
        <p className={step.kind === 'read' ? 'pt-read' : 'pt-question'}>{step.text}</p>
        <div className="actions">
          {step.kind === 'question' && (
            <Button variant="ghost" icon="volume" onClick={() => speak(step.text, voice).catch(() => {})}>
              {t('common.listen')}
            </Button>
          )}
          {voiceInput && (
            <Button icon="mic" onClick={record} disabled={listening || sending}>
              {listening
                ? t('practice.listening')
                : answer && step.kind === 'question'
                  ? t('placement.sayMore')
                  : t('placement.record')}
            </Button>
          )}
        </div>
        {/* With a microphone, the text box shows what Sao heard, once there is something to fix;
            typing stays one click away. */}
        {!voiceInput || answer || error || typing ? (
          <label className="field">
            {voiceInput && !typing ? t('placement.heardLabel') : t('placement.answerLabel')}
            <textarea
              className="input"
              rows={step.kind === 'read' ? 2 : 4}
              value={answer}
              maxLength={2000}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={sending}
            />
          </label>
        ) : (
          <p className="pt-type">
            <Button variant="text" icon="keyboard" onClick={() => setTyping(true)} disabled={listening}>
              {t('placement.typeInsteadButton')}
            </Button>
          </p>
        )}
        {error && (
          <p className="notice" role="alert">
            {voiceErrorText(t, error)}
          </p>
        )}
        {isMicBlockedError(error) && <MicHelpSteps />}
        <div className="modal-actions">
          <Button variant="ghost" onClick={() => setIndex((i) => i - 1)} disabled={index === 0 || sending}>
            {t('placement.back')}
          </Button>
          {/* Skipping is possible but not the suggestion: until there is an answer it is secondary. */}
          <Button
            variant={last || answer.trim() ? 'primary' : 'ghost'}
            onClick={next}
            disabled={listening || sending}
          >
            {sending
              ? t('placement.rating')
              : last
                ? t('placement.seeLevel')
                : answer.trim()
                  ? t('placement.next')
                  : t('placement.skip')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Modal open={open} onClose={close} title={t('placement.title')} size="lg">
      {body}
    </Modal>
  );
}
