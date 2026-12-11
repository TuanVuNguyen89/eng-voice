import Icon from './Icon';

/** A search input with a magnifier, labelled for screen readers by its placeholder. */
export default function SearchField({ value, onChange, placeholder, label, className = '' }) {
  return (
    <label className={`search ${className}`.trim()}>
      <Icon name="search" size="sm" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label || placeholder}
      />
    </label>
  );
}
