import { useEffect, useMemo, useState } from 'react';
import { REVIEW_BATCH, dueItems, dueLabel, isDue, nextDue } from '@shared/vocab';
import { speak } from '../speech';
import { useVocab } from '../vocab';
import ConfirmDialog from './ConfirmDialog';
import LoadError from './LoadError';
import Mascot from './Mascot';
import NotebookReview from './NotebookReview';

const KIND_LABEL = { phrase: 'Phrase', fix: 'Correction', word: 'Word' };

function matches(item, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [item.text, item.prompt, item.note, item.vi].some((t) => t && t.toLowerCase().includes(q));
}

// The Notebook tab: what the learner saved, a daily review of the due cards, and a form to add more.
// aiEnabled: the server can write Vietnamese explanations.
export default function VocabView({ voiceName, rate, voiceInput, aiEnabled }) {
  const vocab = useVocab();
  const { items, error, now, load } = vocab;
  const [reviewQueue, setReviewQueue] = useState(null);
  const [query, setQuery] = useState('');
  const [text, setText] = useState('');
  const [meaning, setMeaning] = useState('');
  const [adding, setAdding] = useState(false);
  const [addStatus, setAddStatus] = useState(null); // { ok, message }
  const [deleting, setDeleting] = useState(null); // { item, busy, error }
  const [explaining, setExplaining] = useState({}); // id -> 'busy' | error message

  // Opening the tab refreshes the list (another device may have added or reviewed items).
  useEffect(() => {
    load();
  }, [load]);

  const due = useMemo(() => (items ? dueItems(items, now) : []), [items, now]);
  const shown = useMemo(() => (items || []).filter((i) => matches(i, query)), [items, query]);

  if (reviewQueue) {
    return (
      <NotebookReview
        queue={reviewQueue}
        voiceName={voiceName}
        rate={rate}
        voiceInput={voiceInput}
        onExit={() => setReviewQueue(null)}
      />
    );
  }

  async function add(e) {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || adding) return;
    const known = vocab.isSaved(clean);
    setAdding(true);
    setAddStatus(null);
    try {
      const item = await vocab.add({ kind: 'phrase', text: clean, prompt: meaning.trim() });
      setAddStatus({
        ok: true,
        message: known ? `“${item.text}” is already in your notebook.` : `Saved “${item.text}”.`,
      });
      setText('');
      setMeaning('');
    } catch (err) {
      setAddStatus({ ok: false, message: `Could not save: ${err.message}` });
    } finally {
      setAdding(false);
    }
  }

  async function explain(item) {
    setExplaining((x) => ({ ...x, [item.id]: 'busy' }));
    try {
      await vocab.explain(item.id);
      setExplaining((x) => ({ ...x, [item.id]: undefined }));
    } catch (err) {
      setExplaining((x) => ({ ...x, [item.id]: err.message }));
    }
  }

  async function confirmDelete() {
    const item = deleting.item;
    setDeleting({ item, busy: true, error: '' });
    try {
      await vocab.remove(item.id);
      setDeleting(null);
    } catch (err) {
      setDeleting({ item, busy: false, error: `${err.message} It was not deleted.` });
    }
  }

  const upcomingAt = items && nextDue(items, now);
  const upcoming = upcomingAt && items.find((i) => Date.parse(i.due_at) === upcomingAt);
  const mood = due.length ? 'idle' : 'happy';

  return (
    <div className="notebook">
      <div className="stage-head">
        <Mascot mood={mood} size={84} />
        <div>
          <h2 className="display">Notebook</h2>
          <p className="muted">
            Words, phrases and corrections you saved. Review a few every day and they will stick.
          </p>
        </div>
      </div>

      {!items && error && <LoadError what="your notebook" message={error} onRetry={load} />}
      {!items && !error && <p className="muted">Loading your notebook...</p>}

      {items && items.length > 0 && (
        <div className="notebook-due">
          <div>
            <p className="display due-count">{due.length ? `${due.length} to review` : 'All caught up!'}</p>
            <p className="muted">
              {due.length
                ? 'Say each one out loud. Sao checks it and plans the next review.'
                : upcoming
                  ? `Next review ${dueLabel(upcoming, now)}.`
                  : ''}
            </p>
          </div>
          <button
            type="button"
            className="primary sun"
            disabled={!due.length}
            onClick={() => setReviewQueue(due.slice(0, REVIEW_BATCH))}
          >
            <span aria-hidden="true">🧠</span>{' '}
            {due.length > REVIEW_BATCH ? `Review ${REVIEW_BATCH} now` : 'Start review'}
          </button>
        </div>
      )}

      <form className="notebook-add" onSubmit={add}>
        <h3>Add a word or phrase</h3>
        <div className="notebook-add-fields">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={300}
            placeholder="English, e.g. on my way"
            aria-label="English word or phrase"
          />
          <input
            value={meaning}
            onChange={(e) => setMeaning(e.target.value)}
            maxLength={500}
            placeholder="Meaning (optional)"
            aria-label="Meaning (optional)"
          />
          <button type="submit" className="ghost" disabled={!text.trim() || adding}>
            {adding ? 'Saving...' : '＋ Add'}
          </button>
        </div>
        {addStatus && (
          <p className={addStatus.ok ? 'muted' : 'err-text'} role="status">
            {addStatus.message}
          </p>
        )}
      </form>

      {items && items.length === 0 && (
        <div className="empty">
          <p className="display">Your notebook is empty.</p>
          <p className="muted">
            Tap ＋ Save next to a correction, a pronunciation tip or a phrase in Chat, a review or Fix
            mistakes. Or add your own above.
          </p>
        </div>
      )}

      {items && items.length > 0 && (
        <>
          <input
            type="search"
            className="notebook-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${items.length} ${items.length === 1 ? 'item' : 'items'}`}
            aria-label="Search your notebook"
          />
          {shown.length === 0 && <p className="muted">Nothing matches “{query}”.</p>}
          <ul className="notebook-list">
            {shown.map((item) => (
              <li key={item.id} className="notebook-item">
                <div className="notebook-item-head">
                  <b className="notebook-text">{item.text}</b>
                  <button
                    type="button"
                    className="say"
                    aria-label={`Listen to "${item.text}"`}
                    title="Listen"
                    onClick={() => speak(item.text, { voiceName, rate })}
                  >
                    <span aria-hidden="true">🔊</span>
                  </button>
                  <span className={`kind kind-${item.kind}`}>{KIND_LABEL[item.kind] || item.kind}</span>
                  <span className={`due ${isDue(item, now) ? 'now' : ''}`}>Due {dueLabel(item, now)}</span>
                  <button
                    type="button"
                    className="say delete"
                    aria-label={`Delete "${item.text}"`}
                    title="Delete"
                    onClick={() => setDeleting({ item, busy: false, error: '' })}
                  >
                    <span aria-hidden="true">🗑️</span>
                  </button>
                </div>
                {item.kind === 'fix' && item.prompt && (
                  <p className="said">
                    You said: <s>{item.prompt}</s>
                  </p>
                )}
                {item.kind !== 'fix' && item.prompt && <p className="muted">{item.prompt}</p>}
                {item.note && <p className="muted">{item.note}</p>}
                {item.vi && (
                  <p className="vi" lang="vi">
                    <span aria-hidden="true">🇻🇳 </span>
                    {item.vi}
                  </p>
                )}
                {!item.vi && aiEnabled && (
                  <p className="vi-missing">
                    <button
                      type="button"
                      className="save-word"
                      onClick={() => explain(item)}
                      disabled={explaining[item.id] === 'busy'}
                    >
                      {explaining[item.id] === 'busy' ? 'Explaining…' : '🇻🇳 Explain in Vietnamese'}
                    </button>
                    {explaining[item.id] && explaining[item.id] !== 'busy' && (
                      <span className="err-text"> {explaining[item.id]}</span>
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={!!deleting}
        danger
        title={deleting ? `Delete “${deleting.item.text}”?` : ''}
        message={deleting?.error || 'It leaves your notebook and its reviews. You can save it again later.'}
        confirmLabel={deleting?.busy ? 'Deleting...' : 'Delete'}
        cancelLabel="Keep it"
        onConfirm={confirmDelete}
        onCancel={() => !deleting?.busy && setDeleting(null)}
      />
    </div>
  );
}
