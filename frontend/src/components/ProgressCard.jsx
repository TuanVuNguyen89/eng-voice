import { useEffect, useRef, useState } from 'react';
import { getProgress } from '../api';
import LoadError from './LoadError';

const dayName = (iso, opts) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', opts);

// Streak, today's turns, recent score, and a 14-day bar chart of turns per day.
// Bump refreshKey to reload, e.g. after a conversation is deleted.
export default function ProgressCard({ refreshKey = 0 }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0); // bumped by "Try again"
  const [hover, setHover] = useState(null); // index of the hovered (or tapped) day
  const plotRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    getProgress()
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError('');
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [refreshKey, attempt]);

  // On touch screens there is no hover: a tap shows the tooltip, a tap elsewhere hides it.
  useEffect(() => {
    if (hover === null) return undefined;
    const onDown = (e) => {
      if (plotRef.current && !plotRef.current.contains(e.target)) setHover(null);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [hover]);

  if (error) {
    return (
      <LoadError
        what="your progress"
        message={error}
        onRetry={() => {
          setError('');
          setData(null);
          setAttempt((n) => n + 1);
        }}
      />
    );
  }
  if (!data) return <div className="progress-card muted">Loading your progress...</div>;

  const max = Math.max(1, ...data.days.map((d) => d.turns));
  const quiet = data.days.every((d) => d.turns === 0); // nothing to chart yet
  const last = data.days.length - 1;
  const tip = hover !== null ? data.days[hover] : null;

  return (
    <section className="progress-card" aria-labelledby="progress-title">
      <h2 id="progress-title" className="display">
        Your progress
      </h2>

      <div className="stats">
        <div className="stat">
          <span className="stat-value">
            <span aria-hidden="true">🔥</span> {data.streak}
          </span>
          <span className="stat-label">{data.streak === 1 ? 'day streak' : 'days streak'}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{data.today_turns}</span>
          <span className="stat-label">sentences today</span>
        </div>
        <div className="stat">
          <span className="stat-value">{data.avg_score_7d ?? '—'}</span>
          <span className="stat-label">avg score, 7 days</span>
        </div>
        <div className="stat">
          <span className="stat-value">{data.total_turns}</span>
          <span className="stat-label">sentences in total</span>
        </div>
      </div>

      <div className="chart">
        <div className="chart-title muted">Sentences per day, last 14 days</div>
        {quiet ? (
          <p className="chart-empty">
            No practice in the last 14 days yet. Say a few sentences to Sao and your days will show up here.
          </p>
        ) : (
          <>
            {/* Pointer events, filtered by type: a touch ends with a synthetic mouseleave that
                would hide the tooltip it just opened. */}
            <div
              className="chart-plot"
              aria-hidden="true"
              ref={plotRef}
              onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}
            >
              <span className="chart-max">{max}</span>
              {data.days.map((d, i) => (
                <div
                  key={d.date}
                  className={`chart-col ${hover === i ? 'hover' : ''}`}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(i)}
                  onPointerUp={(e) => e.pointerType !== 'mouse' && setHover((h) => (h === i ? null : i))}
                >
                  <div
                    className={`chart-bar ${d.turns ? '' : 'zero'}`}
                    style={{ height: d.turns ? `${(d.turns / max) * 100}%` : '2px' }}
                  />
                </div>
              ))}
              {tip && (
                <div
                  className={`chart-tip ${hover < 2 ? 'start' : hover > last - 2 ? 'end' : ''}`}
                  style={{ left: `${((hover + 0.5) / data.days.length) * 100}%` }}
                >
                  <b>{dayName(tip.date, { weekday: 'short', month: 'short', day: 'numeric' })}</b>
                  <span>
                    {tip.turns} {tip.turns === 1 ? 'sentence' : 'sentences'}
                  </span>
                  {tip.avg_score !== null && <span>avg score {tip.avg_score}</span>}
                </div>
              )}
            </div>
            <div className="chart-axis" aria-hidden="true">
              {data.days.map((d, i) => (
                <span key={d.date}>
                  {i === last
                    ? 'Today'
                    : i === 0 || i === 7
                      ? dayName(d.date, { month: 'short', day: 'numeric' })
                      : ''}
                </span>
              ))}
            </div>
            {/* A <table> ignores width: 1px, so the screen-reader copy sits in a hidden wrapper. */}
            <div className="sr-only">
              <table>
                <caption>Sentences per day, last 14 days</caption>
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Sentences</th>
                    <th>Average score</th>
                  </tr>
                </thead>
                <tbody>
                  {data.days.map((d) => (
                    <tr key={d.date}>
                      <td>{dayName(d.date, { weekday: 'long', month: 'long', day: 'numeric' })}</td>
                      <td>{d.turns}</td>
                      <td>{d.avg_score ?? 'none'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
