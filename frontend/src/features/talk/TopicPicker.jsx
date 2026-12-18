import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { scenarioStyle, TOPIC_GROUPS, topicStyle } from '@shared/topicStyle';
import Icon from '../../components/ui/Icon';
import Modal from '../../components/ui/Modal';
import SearchField from '../../components/ui/SearchField';

/**
 * "What should we talk about?": topics in groups, then role-plays (when `scenarios` is given),
 * with a search box. onTopic(id) / onScenario(id) report the choice.
 */
export default function TopicPicker({
  open,
  onClose,
  topics,
  scenarios,
  activeTopicId,
  activeScenarioId,
  onTopic,
  onScenario,
}) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  // The name shown, or the English one (a learner may type "cafe" in the Vietnamese interface).
  const matches = (item) => !q || [item.name, item.name_en].some((n) => n?.toLowerCase().includes(q));

  const groups = TOPIC_GROUPS.map((g) => ({
    id: g,
    title: t(`topics.group.${g}`),
    items: topics.filter((x) => topicStyle(x.id).group === g && matches(x)),
  })).filter((g) => g.items.length);
  const roleplays = scenarios.filter(matches);
  const nothing = !groups.length && !roleplays.length;

  return (
    <Modal open={open} onClose={onClose} title={t('topics.title')}>
      <SearchField value={query} onChange={setQuery} placeholder={t('topics.search')} />
      {groups.map((g) => (
        <section key={g.id} className="tgroup">
          <h3 className="glabel">{g.title}</h3>
          <div className="tchips">
            {g.items.map((x) => (
              <Chip
                key={x.id}
                {...topicStyle(x.id)}
                name={x.name}
                on={x.id === activeTopicId}
                onClick={() => onTopic(x.id)}
              />
            ))}
          </div>
        </section>
      ))}
      {roleplays.length > 0 && (
        <section className="tgroup">
          <h3 className="glabel">
            {t('topics.roleplays')} <span>· {t('topics.roleplaysHint')}</span>
          </h3>
          <div className="tchips">
            {roleplays.map((s) => (
              <Chip
                key={s.id}
                {...scenarioStyle(s.id)}
                name={s.name}
                hint={t('talk.roles', { sao: s.sao_role, you: s.learner_role })}
                on={s.id === activeScenarioId}
                onClick={() => onScenario(s.id)}
              />
            ))}
          </div>
        </section>
      )}
      {nothing && <p className="muted">{t('topics.none', { query: query.trim() })}</p>}
    </Modal>
  );
}

function Chip({ icon, color, name, hint, on, onClick }) {
  return (
    <button
      type="button"
      className={`tchip press ${on ? 'on' : ''}`}
      style={{ '--c': color }}
      aria-pressed={on}
      title={hint}
      onClick={onClick}
    >
      <Icon name={icon} />
      {name}
    </button>
  );
}
