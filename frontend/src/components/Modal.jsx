import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../focusTrap';

// Comic-style modal. variant "sheet" slides up from the bottom on small screens.
// Escape and a click on the backdrop close it; focus returns to where it was.
// Rendered into <body>, so a parent's stacking context (e.g. inside the chat) cannot cover it.
// wide: room for longer content, such as a conversation review.
export default function Modal({ open, onClose, title, variant = 'dialog', wide = false, children }) {
  const titleId = useId();
  const boxRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useFocusTrap(boxRef, open);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    if (boxRef.current) boxRef.current.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current && closeRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (previous && previous.focus) previous.focus();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className={`modal-backdrop ${variant === 'sheet' ? 'as-sheet' : ''}`}
      role="presentation" // a click here is a mouse shortcut; the keyboard closes with Escape
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={boxRef}
        tabIndex={-1}
        className={`modal ${variant}${wide ? ' wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-head">
          <h2 id={titleId} className="display">
            {title}
          </h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
