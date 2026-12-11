import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import { useVocab } from '../../state/vocab';

/** A small form to add a word or phrase by hand, with an optional meaning. */
export default function AddToNotebook({ onDone }) {
  const { t } = useTranslation();
  const vocab = useVocab();
  const [text, setText] = useState('');
  const [meaning, setMeaning] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null); // { ok, message }

  async function submit(e) {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || busy) return;
    const known = vocab.isSaved(clean);
    setBusy(true);
    setStatus(null);
    try {
      const item = await vocab.add({ kind: 'phrase', text: clean, prompt: meaning.trim() });
      setStatus({ ok: true, message: t(known ? 'notebook.already' : 'notebook.added', { text: item.text }) });
      setText('');
      setMeaning('');
    } catch (err) {
      setStatus({ ok: false, message: t('notebook.addFailed', { error: err.message }) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="add-form panel" onSubmit={submit}>
      <label className="field">
        {t('notebook.english')}
        <input
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          placeholder={t('notebook.englishPlaceholder')}
          // eslint-disable-next-line jsx-a11y/no-autofocus -- the form opens on request
          autoFocus
        />
      </label>
      <label className="field">
        {t('notebook.meaning')}
        <input
          className="input"
          value={meaning}
          onChange={(e) => setMeaning(e.target.value)}
          maxLength={500}
          placeholder={t('notebook.meaningPlaceholder')}
        />
      </label>
      <div className="add-actions">
        <Button variant="ghost" onClick={onDone}>
          {t('common.close')}
        </Button>
        <Button type="submit" icon="plus" disabled={!text.trim() || busy}>
          {busy ? t('save.saving') : t('notebook.addButton')}
        </Button>
      </div>
      {status && (
        <p className={status.ok ? 'muted' : 'err-text'} role="status">
          {status.message}
        </p>
      )}
    </form>
  );
}
