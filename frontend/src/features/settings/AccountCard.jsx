import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../components/ui/Button';
import { getUsage } from '../../lib/api';

/**
 * The top of Profile: who is signed in, their plan, today's AI use against the plan's daily
 * budget, and Log out when onLogout is given.
 */
export default function AccountCard({ open, username, onLogout }) {
  const { t, i18n } = useTranslation();
  const [usage, setUsage] = useState(null);

  useEffect(() => {
    if (!open) return undefined;
    let live = true;
    getUsage()
      .then((u) => live && setUsage(u))
      .catch(() => live && setUsage(null));
    return () => {
      live = false;
    };
  }, [open]);

  const limit = usage?.daily_limit;
  const share = limit ? Math.min(1, usage.used_today / limit) : 0;
  const until =
    usage?.plan_until &&
    t('plan.until', { date: new Date(usage.plan_until).toLocaleDateString(i18n.language) });

  return (
    <section className="account-card" aria-label={t('settings.accountGroup')}>
      <div className="account-who">
        <span className="account-avatar" aria-hidden="true">
          {(username || '?').slice(0, 1).toUpperCase()}
        </span>
        <span className="account-name">
          <b>{username}</b>
          {usage ? (
            <span className={`plan-badge plan-${usage.plan}`}>
              {t(`plan.${usage.plan}`)}
              {until && <small> · {until}</small>}
            </span>
          ) : (
            <small className="muted">{t('plan.loading')}</small>
          )}
        </span>
        {onLogout && (
          <Button variant="ghost" icon="logout" onClick={onLogout}>
            {t('settings.logout')}
          </Button>
        )}
      </div>
      {usage && (
        <div className="plan">
          <div className="plan-line">
            <span>
              {limit
                ? t('plan.used', { used: usage.used_today, limit })
                : t('plan.usedNoLimit', { used: usage.used_today })}
            </span>
          </div>
          {limit && (
            <div
              className={`plan-bar ${share >= 0.9 ? 'plan-bar-low' : ''}`}
              role="progressbar"
              aria-label={t('plan.used', { used: usage.used_today, limit })}
              aria-valuemin={0}
              aria-valuemax={limit}
              aria-valuenow={Math.min(usage.used_today, limit)}
            >
              <span style={{ width: `${share * 100}%` }} />
            </div>
          )}
          <details className="plan-what">
            <summary>{t('plan.what')}</summary>
            <p>{t('plan.hint')}</p>
          </details>
        </div>
      )}
    </section>
  );
}
