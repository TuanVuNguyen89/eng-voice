import { useState } from 'react';
import { useVocab } from '../vocab';

const MAX_TEXT = 300; // the server's limits (backend/app/main.py, VocabIn)
const MAX_NOTE = 500;

// "＋ Save" next to a correction, a tip or a phrase: adds it to the notebook for review.
// kind/text/prompt/note: see backend/app/vocab.py. Shows "✓ Saved" once it is in the notebook.
export default function SaveButton({ kind, text, prompt = '', note = '' }) {
  const vocab = useVocab();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  if (!vocab || !text || text.trim().length > MAX_TEXT) return null;

  if (vocab.isSaved(text)) {
    return (
      <span className="save-word saved" title="In your notebook">
        ✓ Saved
      </span>
    );
  }

  async function save() {
    setSaving(true);
    setError('');
    try {
      await vocab.add({ kind, text, prompt: prompt.slice(0, MAX_NOTE), note: note.slice(0, MAX_NOTE) });
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const label = error ? `Could not save: ${error}. Try again` : `Save “${text}” to your notebook`;
  return (
    <button
      type="button"
      className={`save-word ${error ? 'failed' : ''}`}
      onClick={save}
      disabled={saving}
      title={label}
      aria-label={label}
    >
      <span aria-hidden="true">{saving ? 'Saving…' : error ? '↻ Retry' : '＋ Save'}</span>
    </button>
  );
}
