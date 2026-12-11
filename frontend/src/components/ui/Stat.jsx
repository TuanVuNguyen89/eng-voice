/** One number with a label under it, in a white panel. tone: '' | 'blue' | 'flame'. */
export default function Stat({ value, label, tone = '' }) {
  return (
    <div className={`stat panel ${tone}`.trim()}>
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}
