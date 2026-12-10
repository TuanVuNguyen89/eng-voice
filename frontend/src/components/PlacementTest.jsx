import { useEffect, useRef, useState } from 'react';
import { getPlacementTest, submitPlacement } from '../api';
import { listenOnceWith, speak, stopSpeaking } from '../speech';
import { appendAnswer, cleanAnswers, testSteps } from '@shared/placement';
import LevelResult from './LevelResult';
import LoadError from './LoadError';
import Modal from './Modal';

// The placement test in a dialog: a short intro, sentences to read aloud, questions to answer,
// then the estimated level. onDone(result) is called once the result is saved.
export default function PlacementTest({ open, onClose, voiceName, rate, voiceInput, lang, onDone }) {
  const [steps, setSteps] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [stage, setStage] = useState('intro'); // intro | test | sending | result
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Every opening starts a fresh test.
  useEffect(() => {
    if (!open) return;
    setStage('intro');
    setIndex(0);
    setAnswers({});
    setResult(null);
    setError('');
  }, [open]);

  useEffect(() => {
    if (!open || steps) return undefined;
    let cancelled = false;
    getPlacementTest()
      .then((t) => !cancelled && setSteps(testSteps(t)))
      .catch((e) => !cancelled && setLoadError(e.message));
    return () => {
      cancelled = true;
    };
  }, [open, steps, attempt]);

  function close() {
    stopSpeaking();
    onClose();
  }

  const step = steps && steps[index];
  const answer = (step && answers[step.id]) || '';
  const setAnswer = (text) => setAnswers((a) => ({ ...a, [step.id]: text }));
  const last = steps && index === steps.length - 1;
  const readCount = steps ? steps.filter((s) => s.kind === 'read').length : 0;

  async function record() {
    setError('');
    stopSpeaking();
    setListening(true);
    try {
      const heard = await listenOnceWith(voiceInput);
      if (!alive.current) return;
      // A sentence is read in one go; an answer can be said in several.
      setAnswer(step.kind === 'read' ? heard : appendAnswer(answer, heard));
    } catch (e) {
      if (alive.current) setError(e.message);
    } finally {
      if (alive.current) setListening(false);
    }
  }

  async function finish() {
    const clean = cleanAnswers(answers);
    if (!Object.keys(clean).length) {
      setError('Say or type at least one answer first.');
      return;
    }
    setStage('sending');
    setError('');
    try {
      const r = await submitPlacement(clean, lang);
      if (!alive.current) return;
      setResult(r);
      setStage('result');
      onDone(r);
    } catch (e) {
      if (!alive.current) return;
      setError(`Could not rate the test: ${e.message}`);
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
        what="the test"
        message={loadError}
        onRetry={() => {
          setLoadError('');
          setAttempt((n) => n + 1);
        }}
      />
    );
  } else if (!steps) {
    body = <p className="muted">Loading the test...</p>;
  } else if (stage === 'intro') {
    body = (
      <div className="placement-intro">
        <p>About 3 minutes. Find a quiet place.</p>
        <ol>
          <li>Read {readCount} sentences aloud. They get harder: just do your best.</li>
          <li>Answer {steps.length - readCount} questions in a few sentences.</li>
        </ol>
        <p className="muted">
          Sao uses your level to choose practice sentences and speak at the right level.
        </p>
        {!voiceInput && (
          <p className="muted">Voice input is not available here: you can type your answers.</p>
        )}
        <button type="button" className="primary sun" onClick={() => setStage('test')}>
          Start the test
        </button>
      </div>
    );
  } else if (stage === 'result' && result) {
    body = (
      <>
        <LevelResult result={result} />
        <button type="button" className="primary" onClick={close}>
          Done
        </button>
      </>
    );
  } else {
    const sending = stage === 'sending';
    body = (
      <div className="placement-step">
        <p className="counter" aria-live="polite">
          Step {index + 1} / {steps.length}
        </p>
        <p className="placement-ask">
          {step.kind === 'read'
            ? 'Read this sentence aloud:'
            : 'Answer in English, in two or three sentences:'}
        </p>
        <p className={step.kind === 'read' ? 'placement-text display' : 'placement-text'}>{step.text}</p>
        <div className="placement-actions">
          {step.kind === 'question' && (
            <button
              type="button"
              className="ghost"
              onClick={() => speak(step.text, { voiceName, rate }).catch(() => {})}
            >
              <span aria-hidden="true">🔊</span> Listen
            </button>
          )}
          {voiceInput && (
            <button type="button" className="primary" onClick={record} disabled={listening || sending}>
              <span aria-hidden="true">🎙️</span>{' '}
              {listening ? 'Listening...' : answer && step.kind === 'question' ? 'Say more' : 'Record'}
            </button>
          )}
        </div>
        <label className="placement-answer">
          {voiceInput ? 'What we heard (you can fix it)' : 'Your answer'}
          <textarea
            rows={step.kind === 'read' ? 2 : 4}
            value={answer}
            maxLength={2000}
            onChange={(e) => setAnswer(e.target.value)}
            disabled={sending}
          />
        </label>
        {error && (
          <p className="status err" role="alert">
            {error}
          </p>
        )}
        <div className="placement-nav">
          <button
            type="button"
            className="ghost"
            onClick={() => setIndex((i) => i - 1)}
            disabled={index === 0 || sending}
          >
            Back
          </button>
          <button type="button" className="primary sun" onClick={next} disabled={listening || sending}>
            {sending ? 'Rating...' : last ? 'See my level' : answer.trim() ? 'Next' : 'Skip'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <Modal open={open} onClose={close} title="Find your level" wide>
      {body}
    </Modal>
  );
}
