import { useEffect, useRef } from 'react';

/**
 * The browser's Back closes an open dialog instead of leaving the screen (on phones, Back is the
 * reflex for "close this"). Opening adds a history entry for the same address; Back pops it and
 * calls onClose. Closing it any other way removes that entry again, unless the app has already
 * replaced it while moving to another screen (see Workspace).
 */
export function useBackToClose(open, onClose) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open || !closeRef.current) return undefined;
    const id = Math.random().toString(36).slice(2);
    window.history.pushState({ ...window.history.state, sheet: id }, '');
    let poppedByBack = false;
    const onPop = () => {
      if (window.history.state?.sheet === id) return;
      poppedByBack = true;
      closeRef.current?.();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      if (poppedByBack) return;
      // After this render: if the app moved on in the same moment, it replaced the entry already.
      setTimeout(() => {
        if (window.history.state?.sheet === id) window.history.back();
      }, 0);
    };
  }, [open]);
}
