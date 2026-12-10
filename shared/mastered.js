// Mastered practice sentences live on the server per account (GET/POST /api/mastered).
// Each device keeps a copy, so ticks show at once and Practice works offline. Sentences
// mastered while offline wait in `pending` until the server has them.
//
// A copy is { owner, items, pending }. Before syncing existed, devices kept a bare list of
// sentences: the first account to sign in adopts it and uploads it.

export const UPLOAD_LIMIT = 500; // the server takes at most this many per request

const unique = (list) => [...new Set(list.filter((t) => typeof t === 'string' && t.trim()))];

/** This account's copy, from what the device saved (another account's copy is ignored). */
export function cacheFor(saved, username) {
  if (Array.isArray(saved)) {
    const items = unique(saved);
    return { owner: username, items, pending: items };
  }
  if (saved && typeof saved === 'object' && saved.owner === username) {
    const items = unique(Array.isArray(saved.items) ? saved.items : []);
    const pending = unique(Array.isArray(saved.pending) ? saved.pending : []);
    return { owner: username, items: unique([...items, ...pending]), pending };
  }
  return { owner: username, items: [], pending: [] };
}

/** The learner just mastered `text` on this device. */
export function addLocal(cache, text) {
  if (cache.items.includes(text)) return cache;
  return { ...cache, items: [...cache.items, text], pending: [...cache.pending, text] };
}

/** What to send next: the oldest pending sentences, at most UPLOAD_LIMIT. */
export const nextUpload = (cache) => cache.pending.slice(0, UPLOAD_LIMIT);

/**
 * The server answered with its whole list, after receiving `sent` (empty for a plain read).
 * Anything mastered meanwhile stays pending.
 */
export function applyServer(cache, serverItems, sent = []) {
  const server = unique(serverItems);
  const pending = cache.pending.filter((t) => !sent.includes(t) && !server.includes(t));
  return { ...cache, items: unique([...server, ...pending]), pending };
}
