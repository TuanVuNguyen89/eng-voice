import { ICONS } from '@shared/icons';

/**
 * A line icon from icons.js. Decorative by default (aria-hidden): give the button around it a label.
 * size: 'sm' (15px), 'md' (18px) or 'lg' (22px).
 */
export default function Icon({ name, size = 'md', className = '' }) {
  return (
    <svg
      className={`icon icon-${size} ${className}`.trim()}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: ICONS[name] || '' }}
    />
  );
}
