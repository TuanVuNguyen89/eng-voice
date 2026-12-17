import { useTranslation } from 'react-i18next';
import { TABS } from '../../app/tabs';
import Logo from '../brand/Logo';
import Button from '../ui/Button';
import Icon from '../ui/Icon';

/**
 * The top bar: logo, the four screens in the middle (desktop), streak, the avatar that opens
 * Settings, and the black "Talk to Sao" button. On phones the screens move to <BottomTabs>.
 * dueCount: notebook cards due for review, shown on the Notebook link.
 */
export default function TopNav({ tab, onTab, streak, username, dueCount, onSettings, onTalk }) {
  const { t } = useTranslation();
  return (
    <header className="topnav">
      <Logo />
      <nav className="topnav-links" aria-label={t('nav.main')}>
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`press ${tab === item.id ? 'on' : ''}`}
            aria-current={tab === item.id ? 'page' : undefined}
            onClick={() => onTab(item.id)}
          >
            {t(`nav.${item.id}`)}
            {item.id === 'notebook' && dueCount > 0 && (
              <span className="nav-count">
                {dueCount > 99 ? '99+' : dueCount}
                <span className="sr-only"> {t('nav.due')}</span>
              </span>
            )}
          </button>
        ))}
      </nav>
      <div className="topnav-end">
        {streak > 0 && (
          <span className="streak" title={t('nav.streak', { count: streak })}>
            <Icon name="flame" size="sm" />
            {streak}
            <span className="sr-only">{t('nav.streak', { count: streak })}</span>
          </span>
        )}
        <button
          type="button"
          className="avatar press"
          onClick={onSettings}
          aria-haspopup="dialog"
          aria-label={t('nav.settings')}
          title={t('nav.settings')}
        >
          {(username || '?').slice(0, 1).toUpperCase()}
        </button>
        {/* On Talk itself the screen has its own big button: this one keeps its place, unseen. */}
        <Button className="topnav-cta" onClick={onTalk} hidden={tab === 'talk'}>
          {t('nav.talkToSao')}
        </Button>
      </div>
    </header>
  );
}
