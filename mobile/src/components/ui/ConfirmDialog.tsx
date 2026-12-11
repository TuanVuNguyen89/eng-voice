// "Are you sure?" as a bottom sheet: a message and two buttons, the risky one red.
import Button from './Button';
import Sheet from './Sheet';
import { Txt } from './Text';

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  danger,
  busy,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
  busy?: boolean;
}) {
  return (
    <Sheet
      open={open}
      onClose={onCancel}
      title={title}
      dismissable={!busy}
      footer={
        <>
          <Button
            size="lg"
            block
            variant={danger ? 'danger' : 'primary'}
            title={confirmLabel}
            onPress={onConfirm}
            busy={busy}
          />
          <Button size="lg" block variant="ghost" title={cancelLabel} onPress={onCancel} disabled={busy} />
        </>
      }
    >
      <Txt tone="mute">{message}</Txt>
    </Sheet>
  );
}
