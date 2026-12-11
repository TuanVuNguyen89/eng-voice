import { useTranslation } from 'react-i18next';
import { TABS } from '../../app/tabs';
import Icon from '../ui/Icon';

/** The four screens as a tab bar at the bottom, on phones only (CSS hides it on wide screens). */
export default function BottomTabs({ tab, onTab, dueCount }) {
  const { t } = useTranslation();
  return (
    <nav className="bottom-tabs" aria-label={t('nav.main')}>
      {TABS.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`btab ${tab === item.id ? 'on' : ''}`}
          aria-current={tab === item.id ? 'page' : undefined}
          onClick={() => onTab(item.id)}
        >
          <span className="btab-icon">
            <Icon name={item.icon} size="lg" />
            {item.id === 'notebook' && dueCount > 0 && <span className="btab-dot" aria-hidden="true" />}
          </span>
          {t(`nav.${item.id}`)}
        </button>
      ))}
    </nav>
  );
}
