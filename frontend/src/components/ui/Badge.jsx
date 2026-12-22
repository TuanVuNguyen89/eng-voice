import Mascot from '../brand/Mascot';

/**
 * The grey pill above a title. withSao: Sao's face at the start.
 * live: a dot at the end: green when Sao is ready ('ready'), green and pulsing while Sao listens or
 * speaks ('on'), amber while busy ('busy').
 */
export default function Badge({ withSao = false, live, children }) {
  return (
    <span className={`badge ${withSao ? '' : 'badge-plain'}`}>
      {withSao && (
        <span className="badge-face">
          <Mascot size={18} decorative />
        </span>
      )}
      <span>{children}</span>
      {live && <span className={`badge-dot ${live}`} aria-hidden="true" />}
    </span>
  );
}
