import { useEffect, useMemo, useState } from 'react';
import { getDrills } from '../api';
import { SOUND_PAIRS, normalize } from '../drills';
import { listenOnce, speak } from '../speech';
import { compareWords } from '../words';
import LoadError from './LoadError';
import Mascot from './Mascot';

// What an empty tab says. Sound pairs are built in and never empty.
const EMPTY = {
  sentences: {
    title: 'Nothing to practice yet.',
    body: 'Chat with Sao for a few turns. Sentences you get wrong will show up here.',
  },
  words: {
    title: 'No words to practice yet.',
    body: 'When Sao gives you a pronunciation tip in Chat, the word shows up here.',
  },
};

const TABS = [
  { id: 'sentences', label: 'Fix your sentences' },
  { id: 'words', label: 'Words you miss' },
  { id: 'pairs', label: 'Confusing sound pairs' },
];

export default function DrillView({ voiceName, rate }) {
  const [tab, setTab] = useState('sentences');
  const [data, setData] = useState(null);
  const [error, setError] = useState(''); // a failed check (microphone)
  const [loadError, setLoadError] = useState('');
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState(null);
  const [listening, setListening] = useState(false);
  const [solved, setSolved] = useState(0);

  function load() {
    setLoadError('');
    getDrills()
      .then(setData)
      .catch((e) => setLoadError(e.message));
  }

  useEffect(load, []);

  const items = useMemo(() => {
    // Sound pairs are built in, so they work even when the learner's own data failed to load.
    if (tab === 'pairs') {
      return SOUND_PAIRS.map((p) => ({ kind: 'pair', target: p.word, pair: p.pair, hint: p.tip }));
    }
    if (!data) return [];
    if (tab === 'sentences') {
      return data.sentences.map((s) => ({ kind: 'sentence', target: s.better, said: s.said, hint: s.why }));
    }
    return data.words.map((w) => ({ kind: 'word', target: w.word, hint: w.tip }));
  }, [data, tab]);

  useEffect(() => {
    setIndex(0);
    setResult(null);
    setError('');
  }, [tab]);

  const current = items.length ? items[index % items.length] : null;

  function next() {
    if (items.length < 2) return;
    setIndex((i) => (i + 1) % items.length);
    setResult(null);
    setError('');
  }

  async function check() {
    if (!current) return;
    setError('');
    setListening(true);
    try {
      const said = await listenOnce();
      const r = compareWords(current.target, said);
      // For a minimal pair: if the learner said the partner word instead, point it out.
      const confusedWith =
        current.kind === 'pair' && r.score < 100 && normalize(said) === current.pair ? current.pair : null;
      setResult({ ...r, said, confusedWith });
      if (r.score === 100) setSolved((n) => n + 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setListening(false);
    }
  }

  // Arrow keys move between tabs, as in a standard tablist.
  function onTabKey(e) {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = TABS.findIndex((t) => t.id === tab);
    const nextTab = TABS[(i + step + TABS.length) % TABS.length];
    setTab(nextTab.id);
    document.getElementById(`drill-tab-${nextTab.id}`)?.focus();
  }

  const mood = listening ? 'listening' : result && result.score === 100 ? 'happy' : 'idle';
  const empty = data && items.length === 0 ? EMPTY[tab] : null;

  return (
    <div className="drills">
      <div className="stage-head">
        <Mascot mood={mood} size={84} />
        <div>
          <h2 className="display">Fix mistakes</h2>
          <p className="muted">
            Say it correctly and let Sao check it. These come from your own conversations.
          </p>
        </div>
      </div>

      <div className="segments" role="tablist" aria-label="Exercise type">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`drill-tab-${t.id}`}
            aria-controls="drill-panel"
            aria-selected={tab === t.id}
            tabIndex={tab === t.id ? 0 : -1}
            className={`segment ${tab === t.id ? 'on' : ''}`}
            onClick={() => setTab(t.id)}
            onKeyDown={onTabKey}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id="drill-panel" role="tabpanel" aria-labelledby={`drill-tab-${tab}`}>
        {!data && !loadError && tab !== 'pairs' && <p className="muted">Loading exercises...</p>}
        {loadError && tab !== 'pairs' && (
          <LoadError what="your exercises" message={loadError} onRetry={load} />
        )}

        {empty && (
          <div className="empty">
            <p className="display">{empty.title}</p>
            <p className="muted">{empty.body}</p>
          </div>
        )}

        {current && (
          <div className="drill-card">
            <div className="drill-meta">
              <span className="counter">
                {(index % items.length) + 1} / {items.length}
              </span>
              <span className="counter">Correct: {solved}</span>
            </div>

            {current.kind === 'sentence' && (
              <>
                <p className="said">
                  You said: <s>{current.said}</s>
                </p>
                <p className="prompt">{current.target}</p>
                {current.hint && <p className="muted">{current.hint}</p>}
              </>
            )}

            {current.kind === 'word' && (
              <>
                <p className="prompt big">{current.target}</p>
                <p className="muted">{current.hint}</p>
              </>
            )}

            {current.kind === 'pair' && (
              <>
                <p className="prompt big">
                  {current.target} <span className="vs">/</span> {current.pair}
                </p>
                <p className="muted">{current.hint}</p>
                <p className="muted">Say the first word ({current.target}), not the second.</p>
              </>
            )}

            <div className="row">
              <button
                type="button"
                className="ghost"
                onClick={() => speak(current.target, { voiceName, rate })}
              >
                <span aria-hidden="true">🔊</span> Listen
              </button>
              <button type="button" className="primary" onClick={check} disabled={listening}>
                {listening ? (
                  'Listening...'
                ) : (
                  <>
                    <span aria-hidden="true">🎤</span> Say it
                  </>
                )}
              </button>
              <button type="button" className="ghost" onClick={next} disabled={items.length < 2}>
                Next →
              </button>
            </div>

            {error && <div className="status err">{error}</div>}

            {result && (
              <div className={`verdict ${result.score === 100 ? 'pass' : 'retry'}`}>
                <span className="badge">{result.score === 100 ? 'Perfect!' : `${result.score}%`}</span>
                <div className="words">
                  {result.words.map((x, i) => (
                    <span key={i}>
                      <span className={`w ${x.ok ? 'ok' : 'bad'}`}>{x.w}</span>
                      {!x.ok && (
                        <button
                          type="button"
                          className="say"
                          title={`Listen to "${x.w}"`}
                          aria-label={`Listen to "${x.w}"`}
                          onClick={() => speak(x.w, { voiceName, rate })}
                        >
                          <span aria-hidden="true">🔊</span>
                        </button>
                      )}{' '}
                    </span>
                  ))}
                </div>
                <p className="muted">Heard: “{result.said}”</p>
                {result.confusedWith && (
                  <p className="warn">
                    You sounded like “{result.confusedWith}”. Try {current.target} again.
                  </p>
                )}
                {result.score < 100 && !result.confusedWith && (
                  <p className="muted">Listen to the model and try again, slower.</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
