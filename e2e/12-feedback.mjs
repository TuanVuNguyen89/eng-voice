// 12. Send feedback: Settings → Feedback opens a dialog; a bug report is saved with the app it
// came from; Vietnamese UI; the API refuses an empty note and an unknown kind, and too many
// notes in an hour.
import { open, check, summary, register, api, sql, wait, seen } from './lib.mjs';

const user = await register();
const uid = sql(`select id from users where username = '${user.username}'`);
const { browser, page, errors, bad, shot } = await open({ user, prefs: { autoListen: false } });
const dlg = page.getByRole('dialog');

await page.getByRole('button', { name: 'Settings' }).click();
await dlg.getByRole('button', { name: 'Send', exact: true }).click();
check('the feedback dialog opens', await seen(dlg.getByRole('heading', { name: 'Send feedback' })));
check('the message box has focus', await page.evaluate(() => document.activeElement?.tagName === 'TEXTAREA'));
const submit = dlg.locator('button[type=submit]');
check('Send is off while the box is empty', await submit.isDisabled());
await dlg.getByRole('textbox').fill('The mic button does nothing on my phone');
await wait(600);
await shot('t12-feedback');
await submit.click();
check('a thank-you shows', await seen(dlg.getByText('Thank you! Your message reached the Sao team.')));
const row = sql(`select kind || '|' || message || '|' || app from feedback where user_id = '${uid}'`);
check('saved with its kind', row.startsWith('bug|The mic button does nothing on my phone|'), row);
check('saved with the app it came from', /\|web /.test(row), row);
await dlg.getByRole('button', { name: 'Close' }).last().click();
check('the dialog closes', await seen(dlg, 3000).then((v) => !v));

// Vietnamese, an idea
await page.evaluate(() => {
  const p = JSON.parse(localStorage.getItem('speakbot.prefs.v2'));
  localStorage.setItem('speakbot.prefs.v2', JSON.stringify({ ...p, uiLang: 'vi' }));
});
await page.reload();
await wait(1500);
await page.getByRole('button', { name: 'Cài đặt' }).click();
await dlg.getByRole('button', { name: 'Gửi', exact: true }).click();
check('Vietnamese title', await seen(dlg.getByRole('heading', { name: 'Gửi góp ý' })));
await dlg.getByRole('group').getByRole('button', { name: 'Ý tưởng' }).click();
await dlg.getByRole('textbox').fill('Thêm chủ đề phỏng vấn xin việc');
await wait(600);
await shot('t12-feedback-vi');
await dlg.locator('button[type=submit]').click();
check('Vietnamese thank-you', await seen(dlg.getByText('Cảm ơn bạn! Tin nhắn đã tới đội ngũ Sao.')));
check(
  'the idea is saved',
  sql(`select count(*) from feedback where user_id = '${uid}' and kind = 'idea'`) === '1',
);
check('no page errors', errors.length === 0, errors.join(' | '));
check('no failed requests', bad.length === 0, bad.join(' | '));
await browser.close();

// API
const post = (body) => api(user, '/feedback', { method: 'POST', body: JSON.stringify(body) });
check('empty note refused', (await post({ kind: 'bug', message: '   ' })).status === 422);
check('unknown kind refused', (await post({ kind: 'spam', message: 'x' })).status === 422);
check('too long refused', (await post({ kind: 'other', message: 'x'.repeat(2001) })).status === 422);
let last;
for (let i = 0; i < 9; i++) last = await post({ kind: 'other', message: `note ${i}` });
check('the 11th note in an hour is refused', last.status === 429, String(last.status));
check(
  'logged out cannot send',
  (await api({ token: 'bad' }, '/feedback', { method: 'POST', body: '{}' })).status === 401,
);
process.exit(summary() ? 1 : 0);
