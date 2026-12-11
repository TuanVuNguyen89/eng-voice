import { useRef } from 'react';
import Button from './Button';
import Modal from './Modal';

/**
 * Asks before doing something (replaces window.confirm). For a destructive action (danger),
 * focus starts on the safe choice.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);
  return (
    <Modal
      open={open}
      onClose={() => !busy && onCancel()}
      title={title}
      initialFocus={danger ? cancelRef : confirmRef}
      hideClose
    >
      {message && <p className="muted">{message}</p>}
      <div className="modal-actions">
        <Button ref={cancelRef} variant="ghost" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </Button>
        <Button ref={confirmRef} variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={busy}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
