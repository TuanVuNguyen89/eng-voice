import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useVocab } from '../../state/vocab';
import Icon from '../ui/Icon';

const MAX_TEXT = 300; // the server's limits (backend/app/main.py, VocabIn)
const MAX_NOTE = 500;

/**
 * "Save" next to a correction, a tip or a phrase: adds it to the notebook for review.
 * kind/text/prompt/note: see backend/app/services/vocab.py. Shows "Saved" once it is in the notebook.
 */
export default function SaveButton({ kind, text, prompt = '', note = '' }) {
  const { t } = useTranslation();
  const vocab = useVocab();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  if (!vocab || !text || text.trim().length > MAX_TEXT) return null;

  if (vocab.isSaved(text)) {
    return (
      <span className="save-btn saved">
        <Icon name="check" size="sm" />
        {t('save.saved')}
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

  const label = error ? t('save.failed', { error }) : t('save.label', { text });
  return (
    <button
      type="button"
      className={`save-btn press ${error ? 'failed' : ''}`}
      onClick={save}
      disabled={saving}
      title={label}
      aria-label={label}
    >
      <Icon name={error ? 'refresh' : 'bookmark'} size="sm" />
      <span aria-hidden="true">{saving ? t('save.saving') : error ? t('common.retry') : t('save.save')}</span>
    </button>
  );
}
