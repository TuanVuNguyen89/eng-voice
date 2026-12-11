import { useId } from 'react';

/**
 * A row of mutually exclusive choices (pressed buttons, or tabs when `tabs` is set: arrow keys
 * then move between them and the caller renders a tabpanel with id `${id}-panel`).
 * options: [{ value, label, disabled?, lang? }]
 */
export default function Segmented({ options, value, onChange, label, tabs = false, id, size = 'md' }) {
  const autoId = useId();
  const baseId = id || autoId;

  function onKeyDown(e) {
    if (!tabs) return;
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const enabled = options.filter((o) => !o.disabled);
    const i = enabled.findIndex((o) => o.value === value);
    const next = enabled[(i + step + enabled.length) % enabled.length];
    onChange(next.value);
    document.getElementById(`${baseId}-${next.value}`)?.focus();
  }

  return (
    <div className={`seg seg-${size}`} role={tabs ? 'tablist' : 'group'} aria-label={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            id={`${baseId}-${o.value}`}
            type="button"
            className={on ? 'on' : ''}
            disabled={o.disabled}
            lang={o.lang}
            onClick={() => onChange(o.value)}
            onKeyDown={onKeyDown}
            {...(tabs
              ? {
                  role: 'tab',
                  'aria-selected': on,
                  'aria-controls': `${baseId}-panel`,
                  tabIndex: on ? 0 : -1,
                }
              : { 'aria-pressed': on })}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
