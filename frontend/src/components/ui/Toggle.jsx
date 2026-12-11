/** An on/off switch: a real checkbox, drawn as a pill. */
export default function Toggle({ checked, onChange, label }) {
  return (
    <span className="toggle">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={label}
      />
      <span className="toggle-track" aria-hidden="true" />
    </span>
  );
}
