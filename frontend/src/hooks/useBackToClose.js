import { useEffect, useRef } from 'react';
import { openDialog } from '../lib/dialogHistory';

/**
 * The browser's Back closes an open dialog instead of leaving the screen (on phones, Back is the
 * reflex for "close this"). See lib/dialogHistory for how the history entry is shared.
 */
export function useBackToClose(open, onClose) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open || !closeRef.current) return undefined;
    return openDialog(() => closeRef.current?.());
  }, [open]);
}
