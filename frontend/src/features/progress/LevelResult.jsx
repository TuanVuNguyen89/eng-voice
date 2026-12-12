import { useTranslation } from 'react-i18next';
import { scoreRows } from '@shared/placement';

/**
 * A placement result's details: sub-scores as bars, what went well and what to work on next.
 * The level itself is shown by the caller (the page title, or the test's last step).
 */
export default function LevelResult({ result }) {
  const { t } = useTranslation();
  const rows = scoreRows(result);
  return (
    <div className="level-result">
      {result.summary && <p>{result.summary}</p>}
      {!result.ai && <p className="muted">{t('level.rough')}</p>}
      {result.kept_level && (
        <p className="notice notice-info">{t('level.kept', { level: result.kept_level })}</p>
      )}
      {rows.length > 0 && (
        <dl className="level-scores">
          {rows.map((r) => (
            <div key={r.key} className="level-score">
              <dt>{t(`level.score.${r.key}`)}</dt>
              <dd>
                <span className="level-bar" aria-hidden="true">
                  <span style={{ width: `${r.value}%` }} />
                </span>
                {r.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {result.strengths?.length > 0 && (
        <section>
          <h3 className="section-title">{t('level.goingWell')}</h3>
          <ul className="dot-list">
            {result.strengths.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
      )}
      {result.focus?.length > 0 && (
        <section>
          <h3 className="section-title">{t('level.workOn')}</h3>
          <ul className="dot-list">
            {result.focus.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
