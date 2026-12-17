// Which browser the learner uses, to show the right steps for turning the microphone back on.
// The order matters: Edge and the iPhone/Android browsers all say "Chrome" or "Safari" too.

/**
 * @param {string} ua navigator.userAgent
 * @returns {'ios' | 'android' | 'edge' | 'chrome' | 'firefox' | 'safari' | 'other'}
 */
export function micBrowser(ua = '') {
  if (/iPhone|iPad|iPod/.test(ua)) return 'ios'; // every iPhone browser is Safari underneath
  if (/Android/.test(ua)) return 'android';
  if (/Edg\//.test(ua)) return 'edge';
  if (/Firefox\//.test(ua)) return 'firefox';
  if (/Chrome\//.test(ua)) return 'chrome';
  if (/Safari\//.test(ua)) return 'safari';
  return 'other';
}
