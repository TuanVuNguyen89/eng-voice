import { forwardRef } from 'react';
import Icon from './Icon';

/**
 * The design's buttons.
 * variant: 'primary' (black), 'ghost' (white with a border), 'text' (blue link), 'danger' (red).
 * size: 'md' (40px) or 'lg' (50px). icon: an Icon name shown before the label.
 * iconOnly: the label is for screen readers only (pass it as `label`).
 */
const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', icon, iconOnly = false, label, className = '', children, ...rest },
  ref,
) {
  const classes = [
    'btn',
    `btn-${variant}`,
    size === 'lg' && 'btn-lg',
    iconOnly && 'btn-icon',
    'press',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <button
      ref={ref}
      type="button"
      className={classes}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === 'lg' ? 'lg' : 'md'} />}
      {!iconOnly && (children ?? label)}
    </button>
  );
});

export default Button;
