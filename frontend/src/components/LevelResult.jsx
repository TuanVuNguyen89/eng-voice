import { LEVEL_NAMES, PRACTICE_NAMES, scoreRows } from '@shared/placement';

// A placement result: the level, sub-scores as bars, what went well and what to work on.
// Used at the end of the test and in History.
export default function LevelResult({ result, headingLevel = 3 }) {
  const H = `h${headingLevel}`;
  const rows = scoreRows(result);
  return (
    <div className="level-result">
      <p className="level-badge">
        <span className="level-code display">{result.level}</span>
        <span>
          <b>{LEVEL_NAMES[result.level]}</b>
          <br />
          <span className="muted">Practice: {PRACTICE_NAMES[result.practice_level]} sentences suit you</span>
        </span>
      </p>
      {result.summary && <p>{result.summary}</p>}
      {!result.ai && (
        <p className="muted">
          A rough estimate from your reading and how much you said (AI rating was unavailable).
        </p>
      )}
      {rows.length > 0 && (
        <dl className="level-scores">
          {rows.map((r) => (
            <div key={r.key} className="level-score">
              <dt>{r.label}</dt>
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
        <>
          <H className="level-sub">Going well</H>
          <ul>
            {result.strengths.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </>
      )}
      {result.focus?.length > 0 && (
        <>
          <H className="level-sub">Work on next</H>
          <ul>
            {result.focus.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
