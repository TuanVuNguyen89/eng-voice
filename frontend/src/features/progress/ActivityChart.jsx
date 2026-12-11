import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { tipSide } from '@shared/progress';
import { dayText } from '../../i18n/format';

/**
 * Sentences per day over the last 14 days, as blue bars (today in full blue). Hover or tap a bar
 * for the day's numbers; screen readers get the same data as a table.
 * days: [{ date, turns, avg_score }] from /api/progress.
 */
export default function ActivityChart({ days }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [hover, setHover] = useState(null);
  const plotRef = useRef(null);

  // On touch screens there is no hover: a tap shows the tooltip, a tap elsewhere hides it.
  useEffect(() => {
    if (hover === null) return undefined;
    const onDown = (e) => plotRef.current && !plotRef.current.contains(e.target) && setHover(null);
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [hover]);

  const max = Math.max(1, ...days.map((d) => d.turns));
  const quiet = days.every((d) => d.turns === 0);
  const tip = hover !== null ? days[hover] : null;
  const axis = (i) => {
    if (i === days.length - 1) return t('progress.today');
    if (i === 0 || i === 7) return dayText(lang, days[i].date, { month: 'short', day: 'numeric' });
    return '';
  };

  return (
    <section className="chart-box panel" aria-labelledby="chart-title">
      <h2 id="chart-title" className="section-title">
        {t('progress.chartTitle')} <small>{t('progress.chartRange')}</small>
      </h2>
      {quiet ? (
        <p className="chart-empty muted">{t('progress.chartEmpty')}</p>
      ) : (
        <>
          {/* Pointer events, filtered by type: a touch ends with a synthetic mouseleave that
              would hide the tooltip it just opened. */}
          <div
            className="chart"
            aria-hidden="true"
            ref={plotRef}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}
          >
            {days.map((d, i) => (
              <div
                key={d.date}
                className={`chart-col ${hover === i ? 'hover' : ''}`}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(i)}
                onPointerUp={(e) => e.pointerType !== 'mouse' && setHover((h) => (h === i ? null : i))}
              >
                <div
                  className={`bar ${i === days.length - 1 ? 'today' : ''}`}
                  style={{ height: `${Math.max(3, (d.turns / max) * 100)}%`, '--i': i }}
                />
              </div>
            ))}
            {tip && (
              <div
                className={`chart-tip ${tipSide(hover, days.length)}`}
                style={{ left: `${((hover + 0.5) / days.length) * 100}%` }}
              >
                <b>{dayText(lang, tip.date, { weekday: 'short', month: 'short', day: 'numeric' })}</b>
                <span>{t('progress.sentences', { count: tip.turns })}</span>
                {tip.avg_score !== null && <span>{t('progress.avg', { score: tip.avg_score })}</span>}
              </div>
            )}
          </div>
          <div className="chart-x" aria-hidden="true">
            {days.map((d, i) => (
              <span key={d.date}>{axis(i)}</span>
            ))}
          </div>
          {/* A <table> ignores width: 1px, so the screen-reader copy sits in a hidden wrapper. */}
          <div className="sr-only">
            <table>
              <caption>{t('progress.chartTitle')}</caption>
              <thead>
                <tr>
                  <th>{t('progress.day')}</th>
                  <th>{t('progress.sentencesHead')}</th>
                  <th>{t('progress.avgHead')}</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date}>
                    <td>{dayText(lang, d.date, { weekday: 'long', month: 'long', day: 'numeric' })}</td>
                    <td>{d.turns}</td>
                    <td>{d.avg_score ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
