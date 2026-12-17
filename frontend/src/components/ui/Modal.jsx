import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useBackToClose } from '../../hooks/useBackToClose';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import Icon from './Icon';

/**
 * A dialog over the page, rendered into <body>.
 * variant: 'dialog' (centred; a bottom sheet on phones) or 'drawer' (slides in from the right).
 * size: 'md' or 'lg' (room for longer content, such as a conversation review).
 * Escape, a click on the backdrop and the browser's Back close it; focus moves in, stays in, and
 * returns afterwards.
 * initialFocus: a ref to focus first instead of the dialog itself.
 */
export default function Modal({
  open,
  onClose,
  title,
  variant = 'dialog',
  size = 'md',
  initialFocus,
  hideClose = false,
  children,
}) {
  const { t } = useTranslation();
  const titleId = useId();
  const boxRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useFocusTrap(boxRef, open);
  useBackToClose(open, onClose);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    (initialFocus?.current || boxRef.current)?.focus();
    const onKey = (e) => e.key === 'Escape' && closeRef.current?.();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (previous?.isConnected) previous.focus();
    };
  }, [open, initialFocus]);

  if (!open) return null;

  return createPortal(
    <div
      className={`overlay overlay-${variant}`}
      role="presentation" // a click here is a mouse shortcut; the keyboard closes with Escape
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div
        ref={boxRef}
        tabIndex={-1}
        className={`${variant} ${variant}-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-head">
          <h2 id={titleId}>{title}</h2>
          {!hideClose && (
            <button type="button" className="icon-btn press" aria-label={t('common.close')} onClick={onClose}>
              <Icon name="x" />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
