import Icon from '../../components/ui/Icon';

/** A group of Settings rows: a small heading over one rounded card. */
export function Section({ title, children }) {
  return (
    <section className="set-section">
      {title && <h3 className="set-group">{title}</h3>}
      <div className="set-card">{children}</div>
    </section>
  );
}

/**
 * One Settings row: a coloured icon, the title (and a hint under it), then its control.
 * stack: the control goes under the text (wide controls). onClick: the whole row is a button that
 * opens something, with a chevron. tone: blue | green | amber | flame | violet | red | gray.
 */
export function Row({ icon, tone = 'blue', title, hint, stack = false, onClick, danger, children, id }) {
  const head = (
    <>
      <span className={`set-icon tone-${danger ? 'red' : tone}`} aria-hidden="true">
        <Icon name={icon} size="sm" />
      </span>
      <span className="set-text">
        <span id={id}>{title}</span>
        {hint && <small>{hint}</small>}
      </span>
    </>
  );
  if (onClick) {
    return (
      <button type="button" className={`set set-link press ${danger ? 'danger' : ''}`} onClick={onClick}>
        {head}
        {children}
        <Icon name="right" size="sm" className="set-chev" />
      </button>
    );
  }
  return (
    <div className={`set ${stack ? 'set-stack' : ''}`}>
      <div className="set-head">
        {head}
        {!stack && children}
      </div>
      {stack && <div className="set-control">{children}</div>}
    </div>
  );
}
