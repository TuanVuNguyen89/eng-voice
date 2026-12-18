import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { REVIEW_BATCH, dueItems, nextDue } from '@shared/vocab';
import Mascot from '../../components/brand/Mascot';
import Scene from '../../components/brand/Scene';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Icon from '../../components/ui/Icon';
import LoadError from '../../components/ui/LoadError';
import SearchField from '../../components/ui/SearchField';
import Segmented from '../../components/ui/Segmented';
import { dueText } from '../../i18n/format';
import { useVocab } from '../../state/vocab';
import AddToNotebook from './AddToNotebook';
import NotebookReview from './NotebookReview';
import NotebookRow from './NotebookRow';
import './notebook.css';

const KINDS = ['all', 'word', 'phrase', 'fix'];

function matches(item, kind, query) {
  if (kind !== 'all' && item.kind !== kind) return false;
  const q = query.trim().toLowerCase();
  return !q || [item.text, item.prompt, item.note, item.vi].some((x) => x && x.toLowerCase().includes(q));
}

/**
 * The Notebook: words, phrases and corrections the learner saved, a review of the cards that are
 * due, and a way to add more. aiEnabled: the server can explain items in Vietnamese.
 * Empty, it shows what gets saved and the way to the first item: onTalk (a conversation) or Add.
 */
export default function NotebookPage({ voiceInput, aiEnabled, onTalk }) {
  const { t } = useTranslation();
  const vocab = useVocab();
  const { items, error, now, load } = vocab;
  const [reviewQueue, setReviewQueue] = useState(null);
  const [kind, setKind] = useState('all');
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(null); // { item, busy, error }

  // Opening the screen refreshes the list (another device may have added or reviewed items).
  useEffect(() => {
    load();
  }, [load]);

  const due = useMemo(() => (items ? dueItems(items, now) : []), [items, now]);
  const shown = useMemo(() => (items || []).filter((i) => matches(i, kind, query)), [items, kind, query]);

  if (reviewQueue) {
    return <NotebookReview queue={reviewQueue} voiceInput={voiceInput} onExit={() => setReviewQueue(null)} />;
  }

  async function confirmDelete() {
    const item = deleting.item;
    setDeleting({ item, busy: true, error: '' });
    try {
      await vocab.remove(item.id);
      setDeleting(null);
    } catch (err) {
      setDeleting({ item, busy: false, error: t('notebook.deleteFailed', { error: err.message }) });
    }
  }

  const upcomingAt = items && nextDue(items, now);
  const upcoming = upcomingAt && items.find((i) => Date.parse(i.due_at) === upcomingAt);
  const reviewCount = Math.min(due.length, REVIEW_BATCH);
  const empty = items?.length === 0;
  let accent = t('notebook.loading');
  if (empty) accent = t('notebook.emptyAccent');
  else if (items) accent = t('notebook.count', { count: items.length });

  return (
    <>
      <div className="screen-scroll has-footer">
        <div className="page" data-stagger>
          <PageHeader title={t('notebook.title')} accent={accent}>
            <Button variant="ghost" icon="plus" onClick={() => setAdding((v) => !v)} aria-expanded={adding}>
              {t('notebook.add')}
            </Button>
            {due.length > 0 && (
              <Button icon="layers" onClick={() => setReviewQueue(due.slice(0, REVIEW_BATCH))}>
                {t('notebook.review', { count: reviewCount })}
              </Button>
            )}
            {items?.length > 0 && !due.length && (
              <span className="caught-up">
                <Icon name="check" size="sm" />
                {t('notebook.caughtUp')}
              </span>
            )}
          </PageHeader>

          {!due.length && upcoming && (
            <p className="muted">{t('notebook.nextReview', { when: dueText(t, upcoming, now) })}</p>
          )}
          {adding && <AddToNotebook onDone={() => setAdding(false)} />}

          {!items && error && <LoadError what={t('notebook.what')} message={error} onRetry={load} />}

          {empty && !adding && (
            <div className="empty panel notebook-empty">
              <Mascot mood="happy" size={72} decorative />
              <b>{t('notebook.empty')}</b>
              <p>{t('notebook.emptyBody')}</p>
              <ul className="notebook-examples" aria-hidden="true">
                {['word', 'phrase', 'fix'].map((k) => (
                  <li key={k} className={`nb-kind-${k}`}>
                    <small>{t(`notebook.kind.${k}`)}</small>
                    <span lang="en">{t(`notebook.example.${k}`)}</span>
                  </li>
                ))}
              </ul>
              <div className="notebook-empty-actions">
                <Button icon="mic" onClick={onTalk}>
                  {t('notebook.emptyTalk')}
                </Button>
                <Button variant="text" onClick={() => setAdding(true)}>
                  {t('notebook.emptyAdd')}
                </Button>
              </div>
            </div>
          )}

          {items && items.length > 0 && (
            <>
              <div className="toolbar">
                <Segmented
                  label={t('notebook.filter')}
                  value={kind}
                  onChange={setKind}
                  options={KINDS.map((k) => ({ value: k, label: t(`notebook.kind.${k}`) }))}
                />
                <SearchField value={query} onChange={setQuery} placeholder={t('notebook.search')} />
              </div>
              {shown.length === 0 ? (
                <p className="muted">{t('notebook.noMatch')}</p>
              ) : (
                <ul className="panel rows">
                  {shown.map((item) => (
                    <NotebookRow
                      key={item.id}
                      item={item}
                      now={now}
                      aiEnabled={aiEnabled}
                      onDelete={() => setDeleting({ item, busy: false, error: '' })}
                    />
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
        <Scene height="footer" />
      </div>

      <ConfirmDialog
        open={!!deleting}
        danger
        busy={deleting?.busy}
        title={deleting ? t('notebook.deleteTitle', { text: deleting.item.text }) : ''}
        message={deleting?.error || t('notebook.deleteBody')}
        confirmLabel={deleting?.busy ? t('common.deleting') : t('common.delete')}
        cancelLabel={t('common.keepIt')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
