// The web app's addresses: which screen a path shows, and the path of a screen, so the browser's
// Back and Forward, a reload and a bookmark all land where the learner was.
//   /                  Talk (start screen)        /talk/c/<id>      an open conversation
//   /practice /notebook /progress /profile /settings
//   /progress/c/<id>   a past conversation in Progress

const SCREENS = ['talk', 'practice', 'notebook', 'progress', 'profile', 'settings'];
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * @param {string} pathname location.pathname
 * @returns {{ tab: string, session: string | null, conversation: string | null, known: boolean }}
 *   session: the conversation open in Talk; conversation: the one open in Progress;
 *   known: false for an address that is not the app's (it then shows Talk).
 */
export function parsePath(pathname = '/') {
  const parts = pathname.split('/').filter(Boolean);
  const route = { tab: 'talk', session: null, conversation: null, known: true };
  if (parts.length === 0) return route;
  const [screen, kind, id] = parts;
  if (!SCREENS.includes(screen)) return { ...route, known: false };
  if (parts.length === 1) return { ...route, tab: screen };
  if (parts.length === 3 && kind === 'c' && ID.test(id)) {
    if (screen === 'talk') return { ...route, session: id.toLowerCase() };
    if (screen === 'progress') return { ...route, tab: 'progress', conversation: id.toLowerCase() };
  }
  return { ...route, tab: screen === 'talk' ? 'talk' : screen, known: false };
}

/** The path of a screen, the inverse of parsePath. */
export function pathOf({ tab = 'talk', session = null, conversation = null } = {}) {
  if (tab === 'talk') return session ? `/talk/c/${session}` : '/';
  if (tab === 'progress' && conversation) return `/progress/c/${conversation}`;
  return `/${tab}`;
}
