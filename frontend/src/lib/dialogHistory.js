// The browser's Back closes the top dialog. All open dialogs share one history entry (same
// address, state.sheet): it is added as soon as the first one opens (so a quick Back finds it) and
// removed only after the render in which the last one closed, so a dialog that closes while the
// next one opens hands the entry over.
// The app's own popstate handler (Workspace) asks popWasDialog() first and ignores those pops.

const closers = []; // onClose of each open dialog, the top one last
let hasEntry = false;
let ownPops = 0; // history.back() calls made here, whose popstate is not the learner's
let lastPopWasDialog = false;
let scheduled = false;

function addEntry() {
  if (hasEntry) return;
  window.history.pushState({ ...window.history.state, sheet: true }, '');
  hasEntry = true;
}

function sync() {
  scheduled = false;
  if (closers.length) addEntry();
  else if (hasEntry) {
    hasEntry = false;
    if (window.history.state?.sheet) {
      ownPops += 1;
      window.history.back();
    }
  }
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  setTimeout(sync, 0);
}

// Registered when this module loads, so it runs before the app's own popstate handler.
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    lastPopWasDialog = false;
    if (ownPops > 0) {
      ownPops -= 1;
      lastPopWasDialog = true;
      return;
    }
    if (hasEntry && !window.history.state?.sheet) {
      // Back: the shared entry is gone; close the top dialog (others get a new entry).
      hasEntry = false;
      lastPopWasDialog = true;
      closers[closers.length - 1]?.();
      schedule();
    }
  });
}

/** A dialog opened; returns the function to call when it closes. */
export function openDialog(close) {
  closers.push(close);
  addEntry();
  return () => {
    const i = closers.lastIndexOf(close);
    if (i >= 0) closers.splice(i, 1);
    schedule();
  };
}

/** For the app's popstate handler: was this pop a dialog closing (not a change of screen)? */
export const popWasDialog = () => lastPopWasDialog;

/**
 * The app is moving to another screen while the dialogs' entry is on top: hand it over. Returns
 * true when the caller must wait for the next popstate (it steps back off the entry first).
 */
export function leaveDialogEntry() {
  if (!hasEntry || !window.history.state?.sheet) return false;
  hasEntry = false;
  window.history.replaceState({ ...window.history.state, sheet: null }, '');
  window.history.back();
  if (closers.length) schedule(); // a dialog still open gets a new entry on the new screen
  return true;
}
