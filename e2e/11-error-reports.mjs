// 11. Error reports: with SENTRY_DSN set (pointing at the fake AI, see README), a backend error
// the learner was spared and a web error both reach Sentry, without the username or what the
// learner said. Skipped when the stack has no DSN.
import { open, check, summary, register, api, fake, fakeLog, wait, APP } from './lib.mjs';

const config = await (await fetch(`${APP}/api/client-config`)).json();
if (!config.sentry_dsn) {
  console.log('SKIP  error reports: the stack has no SENTRY_DSN_WEB (see README)');
  process.exit(0);
}
const SECRET = 'mysecretsentence';
const reports = async () => (await fakeLog()).filter((l) => l.kind === 'sentry').map((l) => l.body);

// backend: the review's AI note fails, the learner still gets a review, we get a report
const user = await register();
const before = (await reports()).length;
const s = (await api(user, '/sessions', { method: 'POST', body: JSON.stringify({ topic_id: 'daily' }) }))
  .body;
const fd = new FormData();
fd.append('text', `I like ${SECRET} very much`);
await fetch(`${APP}/api/sessions/${s.id}/turns`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${user.token}` },
  body: fd,
});
await fake({ fail_review: true });
const review = await api(user, `/sessions/${s.id}/review`);
await fake({ fail_review: false });
check('backend: the learner still gets a review', review.status === 200, String(review.status));
await wait(3000);
const backend = (await reports()).slice(before).filter((b) => b.includes('"where"') || b.includes('review'));
check('backend: the error was reported', backend.length > 0, `${backend.length} report(s)`);
check('backend: report has no username', !backend.some((b) => b.includes(user.username)));
check('backend: report has no learner text', !backend.some((b) => b.includes(SECRET)));
check('backend: report has no password header', !backend.some((b) => b.includes(user.token)));

// web: an uncaught error in the page
const mark = (await reports()).length;
const { browser, page } = await open({ user, prefs: { autoListen: false } });
await wait(2500); // Sentry is loaded after /api/client-config answers
await page.evaluate(() =>
  setTimeout(() => {
    throw new Error('e2e-web-error');
  }, 0),
);
await wait(3000);
const web = (await reports()).slice(mark).filter((b) => b.includes('e2e-web-error'));
check('web: the error was reported', web.length > 0, `${web.length} report(s)`);
check('web: report has no username', !web.some((b) => b.includes(user.username)));
check('web: report has no saved login', !web.some((b) => b.includes(user.token)));
await browser.close();
process.exit(summary() ? 1 : 0);
