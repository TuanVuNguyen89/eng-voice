import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isDue } from '@shared/vocab';
import ListenButton from '../../components/learning/ListenButton';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import { dueText } from '../../i18n/format';
import { useVocab } from '../../state/vocab';

/**
 * One notebook item: the English (a correction shows what was said, struck through), its meaning
 * or note, the Vietnamese explanation (or a button to ask for one), when it is due, listen, delete.
 * On a phone the last three go on a line of their own, so the words keep the row's full width.
 */
export default function NotebookRow({ item, now, aiEnabled, onDelete }) {
  const { t } = useTranslation();
  const vocab = useVocab();
  const [explaining, setExplaining] = useState(null); // 'busy' | error message

  async function explain() {
    setExplaining('busy');
    try {
      await vocab.explain(item.id);
      setExplaining(null);
    } catch (e) {
      setExplaining(e.message);
    }
  }

  const due = isDue(item, now);
  return (
    <li className="row nb-row">
      <div className="row-main">
        <p className="row-title">
          {item.text}
          {item.kind === 'fix' && item.prompt && <s>{item.prompt}</s>}
          <span className="kind">{t(`notebook.kindOne.${item.kind}`)}</span>
        </p>
        {item.kind !== 'fix' && item.prompt && <p className="row-sub">{item.prompt}</p>}
        {item.note && <p className="row-sub">{item.note}</p>}
        {item.vi && (
          <p className="row-sub vi" lang="vi">
            {item.vi}
          </p>
        )}
        {!item.vi && aiEnabled && (
          <p className="row-sub">
            <Button variant="text" icon="translate" onClick={explain} disabled={explaining === 'busy'}>
              {explaining === 'busy' ? t('notebook.explaining') : t('notebook.explain')}
            </Button>
            {explaining && explaining !== 'busy' && <span className="err-text"> {explaining}</span>}
          </p>
        )}
      </div>
      <div className="nb-actions">
        <span
          className={`due ${due ? 'now' : ''}`}
          title={t('notebook.dueTitle', { when: dueText(t, item, now) })}
        >
          {due ? t('notebook.due') : dueText(t, item, now)}
        </span>
        <ListenButton text={item.text} />
        <button
          type="button"
          className="icon-btn press"
          aria-label={t('notebook.deleteLabel', { text: item.text })}
          title={t('common.delete')}
          onClick={onDelete}
        >
          <Icon name="trash" size="sm" />
        </button>
      </div>
    </li>
  );
}
