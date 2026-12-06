import { useEffect, useId, useRef } from 'react';
import { useFocusTrap } from '../focusTrap';

// Comic-style confirmation dialog (replaces the browser's window.confirm).
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}) {
  const titleId = useId();
  const boxRef = useRef(null);
  const confirmRef = useRef(null);
  const cancelRef = useRef(null);
  const cancelFn = useRef(onCancel);
  cancelFn.current = onCancel;
  useFocusTrap(boxRef, open);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    // For destructive actions, default focus goes to the safe choice (cancel).
    const target = danger ? cancelRef.current : confirmRef.current;
    if (target) target.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') cancelFn.current && cancelFn.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      // Back to where the learner was, if that element is still on the page.
      if (previous && previous.isConnected && previous.focus) previous.focus();
    };
  }, [open, danger]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => e.target === e.currentTarget && onCancel && onCancel()}
    >
      <div ref={boxRef} className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId} className="display">
          {title}
        </h2>
        {message && <p className="muted">{message}</p>}
        <div className="row modal-actions">
          <button type="button" ref={cancelRef} className="ghost" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            ref={confirmRef}
            className={danger ? 'primary danger-btn' : 'primary'}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
