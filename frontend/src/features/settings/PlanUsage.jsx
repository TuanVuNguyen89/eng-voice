import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getUsage } from '../../lib/api';

/** Settings → Your plan: Free or Premium, and today's AI use against the plan's daily budget. */
export default function PlanUsage({ open }) {
  const { t, i18n } = useTranslation();
  const [usage, setUsage] = useState(null);

  useEffect(() => {
    if (!open) return;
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
    <div className="set set-stack plan">
      <div className="plan-head">
        <span className="set-text">{t('plan.title')}</span>
        {usage && (
          <span className={`plan-badge plan-${usage.plan}`}>
            {t(`plan.${usage.plan}`)}
            {until && <small> · {until}</small>}
          </span>
        )}
      </div>
      {usage ? (
        <>
          <span className="plan-used">
            {limit
              ? t('plan.used', { used: usage.used_today, limit })
              : t('plan.usedNoLimit', { used: usage.used_today })}
          </span>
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
          <small className="plan-hint">{t('plan.hint')}</small>
        </>
      ) : (
        <small className="plan-hint">{t('plan.loading')}</small>
      )}
    </div>
  );
}
