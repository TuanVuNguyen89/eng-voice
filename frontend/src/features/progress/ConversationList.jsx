import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { groupSessions, topicsUsed } from '@shared/history';
import { scenarioStyle, topicStyle } from '@shared/topicStyle';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Icon from '../../components/ui/Icon';
import LoadError from '../../components/ui/LoadError';
import ScorePill from '../../components/ui/ScorePill';
import SearchField from '../../components/ui/SearchField';
import { sessionTopicName } from '../../i18n/content';
import { whenText } from '../../i18n/format';
import { deleteSession, listSessions } from '../../lib/api';

/**
 * Every saved conversation, newest first, grouped by day, with search, a topic filter and delete.
 * onOpen(id) opens one; onDeleted() lets the page refresh its numbers.
 */
export default function ConversationList({ onOpen, onDeleted }) {
  const { t, i18n } = useTranslation();
  const [sessions, setSessions] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [pending, setPending] = useState(null); // the conversation waiting for "delete?"
  const listRef = useRef(null);
  const headingRef = useRef(null);
  const focusSlot = useRef(null); // list position to focus once a deleted row is gone

  const refresh = () =>
    listSessions()
      .then((list) => {
        setSessions(list);
        setLoadError('');
      })
      .catch((e) => setLoadError(e.message));

  useEffect(() => {
    refresh();
  }, []);

  // Topic names in the interface language, for the rows, the search and the topic filter.
  const named = useMemo(
    () => (sessions || []).map((s) => ({ ...s, topic_name: sessionTopicName(t, s) })),
    [sessions, t],
  );
  const groups = useMemo(
    () => groupSessions(named, { query, topicId: topicFilter }),
    [named, query, topicFilter],
  );
  const topics = useMemo(() => topicsUsed(named), [named]);

  // After a delete, keep keyboard focus in the list: the row now in its place, else the heading.
  useEffect(() => {
    if (focusSlot.current === null || !listRef.current) return;
    const rows = listRef.current.querySelectorAll('.session-open');
    const target = rows[Math.min(focusSlot.current, rows.length - 1)] || headingRef.current;
    focusSlot.current = null;
    target?.focus();
  }, [sessions]);

  async function confirmDelete() {
    const s = pending;
    setPending(null);
    const rows = listRef.current ? [...listRef.current.querySelectorAll('.session-open')] : [];
    try {
      await deleteSession(s.id);
      focusSlot.current = Math.max(
        0,
        rows.findIndex((el) => el.dataset.id === s.id),
      );
      onDeleted();
      refresh();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section className="conversations" aria-labelledby="conv-title" ref={listRef}>
      <h2 id="conv-title" className="section-title" ref={headingRef} tabIndex={-1}>
        {t('progress.conversations')} {sessions && <small>{sessions.length}</small>}
      </h2>

      {sessions?.length > 0 && (
        <div className="toolbar">
          <SearchField value={query} onChange={setQuery} placeholder={t('progress.search')} />
          <select
            className="input topic-filter"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            aria-label={t('progress.filter')}
          >
            <option value="">{t('progress.allTopics')}</option>
            {topics.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {loadError && (
        <LoadError what={t('progress.conversationsWhat')} message={loadError} onRetry={refresh} />
      )}
      {!sessions && !loadError && <p className="muted">{t('common.loading')}</p>}
      {sessions?.length === 0 && (
        <div className="empty panel">
          <b>{t('progress.noConversations')}</b>
          <p>{t('progress.noConversationsBody')}</p>
        </div>
      )}
      {sessions?.length > 0 && groups.length === 0 && <p className="muted">{t('progress.noMatch')}</p>}

      {groups.map((g) => (
        <div key={g.key} className="session-group">
          <h3 className="glabel">{t(`progress.group.${g.key}`)}</h3>
          <ul className="panel rows">
            {g.items.map((s) => (
              <li key={s.id} className="row session-row">
                <button type="button" className="session-open" data-id={s.id} onClick={() => onOpen(s.id)}>
                  <SessionTopic session={s} />
                  {s.title && <span className="row-quote">“{s.title}”</span>}
                  <span className="row-sub">
                    {whenText(i18n.language, s.created_at, g.key)} ·{' '}
                    {t('progress.messages', { count: s.message_count })}
                  </span>
                </button>
                <ScorePill score={s.avg_score} label={t('progress.avg', { score: s.avg_score })} />
                <button
                  type="button"
                  className="icon-btn press"
                  aria-label={t('progress.deleteLabel', {
                    title: s.title ? `${s.topic_name}: “${s.title}”` : s.topic_name,
                  })}
                  title={t('common.delete')}
                  onClick={() => setPending(s)}
                >
                  <Icon name="trash" size="sm" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <ConfirmDialog
        open={!!pending}
        danger
        title={t('progress.deleteTitle')}
        message={t('progress.deleteBody')}
        confirmLabel={t('progress.deleteConfirm')}
        cancelLabel={t('common.keepIt')}
        onConfirm={confirmDelete}
        onCancel={() => setPending(null)}
      />
    </section>
  );
}

/**
 * A conversation is named after its topic (or role-play), with its icon. The learner's first
 * sentence follows as a quote: as a title it repeated their mistakes in large type.
 */
function SessionTopic({ session }) {
  const { icon, color } = session.scenario?.id
    ? scenarioStyle(session.scenario.id)
    : topicStyle(session.topic_id);
  return (
    <span className="row-title session-topic" style={{ '--c': color }}>
      <Icon name={icon} size="sm" />
      {session.topic_name}
    </span>
  );
}
