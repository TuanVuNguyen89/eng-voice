// Where the learner is, as the server records it for a sign-in or a feedback note:
// "web Chrome/147.0.0.0". The browser's name and version only, nothing that identifies the person.
export function deviceLabel() {
  const browser = navigator.userAgent.match(/(Edg|Firefox|Chrome|Safari)\/[\d.]+/)?.[0];
  return browser ? `web ${browser}` : 'web';
}
