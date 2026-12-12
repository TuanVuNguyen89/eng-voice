// Opening the app while the server is down keeps the login; a wrong saved password still signs out.
import { open, check, summary, register, wait, seen, stack, APP } from './lib.mjs';
const user = await register();
stack('stop backend');
let browser, page, shot;
try {
  ({ browser, page, shot } = await open({ user, prefs: { autoListen: false } }));
  await wait(3000);
  await shot('t8-offline');
  check(
    'server down: still signed in',
    !(await page.getByRole('heading', { name: 'Practice Speaking' }).count()),
  );
  check(
    'server down: login kept in storage',
    !!(await page.evaluate(
      () => localStorage.getItem('speakbot.auth') || sessionStorage.getItem('speakbot.auth'),
    )),
  );
  await page.getByRole('button', { name: 'Notebook', exact: true }).click();
  await wait(2000);
  await shot('t8-offline-notebook');
  check(
    'server down: notebook says it could not load',
    await seen(page.getByRole('button', { name: /Try again/ }), 15000),
  );
} finally {
  stack('start backend');
}
for (
  let i = 0;
  i < 30 &&
  !(await fetch(`${APP}/api/topics`).then(
    (r) => r.status === 401,
    () => false,
  ));
  i++
)
  await wait(1000);
await page
  .getByRole('button', { name: /Try again/ })
  .first()
  .click();
check('server back: notebook loads', await seen(page.getByText('Your notebook is empty.'), 8000));
await browser.close();

// a saved login with a wrong password is still refused
const bad = { ...user, token: Buffer.from(`${user.username}:wrongpass`).toString('base64') };
const o2 = await open({ user: bad, prefs: { autoListen: false } });
check(
  'wrong saved password: back to login',
  await seen(o2.page.getByRole('heading', { name: 'Practice Speaking' }), 8000),
);
await o2.browser.close();
process.exit(summary() ? 1 : 0);
