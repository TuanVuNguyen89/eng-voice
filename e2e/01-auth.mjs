// 1. Login page: EN/VI switch, validation, register, wrong password, remember me, logout.
import { open, check, summary, register, wait, APP } from './lib.mjs';

const { browser, page, errors, bad, shot, ctx } = await open();
await page.waitForTimeout(800);
await shot('t1-login');
check('login page shows title', await page.getByRole('heading', { name: /Practice Speaking/ }).isVisible());

// language switch
await page.getByRole('button', { name: 'VI' }).click();
await wait(300);
check(
  'VI switch translates the page',
  await page.getByRole('heading', { name: /Luyện nói tiếng Anh/ }).isVisible(),
);
check('html lang is vi', (await page.evaluate(() => document.documentElement.lang)) === 'vi');
await page.getByRole('button', { name: 'EN' }).click();
await wait(300);

// validation
await page.getByRole('button', { name: 'Log in', exact: true }).click();
await wait(300);
check('empty fields show a notice', await page.getByText('Enter both username and password.').isVisible());

// sign up with a short password
await page.getByRole('button', { name: 'Create an account' }).click();
const name = `e2e${Date.now().toString(36)}`;
await page.getByLabel('Username').fill(name);
await page.getByLabel('Password').fill('123');
await page.getByRole('button', { name: 'Sign up and start' }).click();
await wait(300);
check('short password rejected', await page.getByText('at least 6 characters').isVisible());

// sign up for real
await page.getByLabel('Password').fill('secret123');
await page.getByRole('button', { name: 'Sign up and start' }).click();
await page.waitForTimeout(2500);
await shot('t1-after-signup');
const signedIn = await page
  .getByText(new RegExp(`Hi ${name}`))
  .isVisible()
  .catch(() => false);
check('sign up lands in the app', signedIn);

// duplicate sign up via API
const dup = await fetch(`${APP}/api/auth/register`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: name, password: 'secret123' }),
});
check('duplicate username refused', dup.status === 409 || dup.status === 400, `status ${dup.status}`);

// reload keeps the session (remember me was on by default)
await page.reload();
await page.waitForTimeout(2000);
check(
  'reload keeps me signed in',
  await page
    .getByText(new RegExp(`Hi ${name}`))
    .isVisible()
    .catch(() => false),
);

// log out via settings
await page.getByRole('button', { name: 'Settings' }).first().click();
await wait(600);
await shot('t1-settings');
await page.getByRole('button', { name: 'Log out' }).click();
await page.waitForTimeout(1200);
check('log out returns to login', await page.getByRole('heading', { name: /Practice Speaking/ }).isVisible());

// wrong password
await page.getByLabel('Username').fill(name);
await page.getByLabel('Password').fill('wrongpass');
await page.getByRole('button', { name: 'Log in', exact: true }).click();
await page.waitForTimeout(1500);
await shot('t1-wrongpw');
const alertText = await page
  .getByRole('alert')
  .textContent()
  .catch(() => '');
check('wrong password shows an error', !!alertText, alertText);

// remember me off: session only for this tab
await page.getByLabel('Password').fill('secret123');
await page.getByLabel('Remember me on this device').uncheck();
await page.getByRole('button', { name: 'Log in', exact: true }).click();
await page.waitForTimeout(2000);
check(
  'login works',
  await page
    .getByText(new RegExp(`Hi ${name}`))
    .isVisible()
    .catch(() => false),
);
const stored = await page.evaluate(() => [
  localStorage.getItem('speakbot.auth'),
  sessionStorage.getItem('speakbot.auth'),
]);
check('remember off: not in localStorage', !stored[0] && !!stored[1], JSON.stringify(stored.map(Boolean)));
const p2 = await ctx.newPage();
await p2.goto(APP);
await p2.waitForTimeout(1500);
check(
  'remember off: a new tab asks to log in',
  await p2.getByRole('heading', { name: /Practice Speaking/ }).isVisible(),
);

const expected = bad.filter((b) => !/401 .*\/api\/auth\/(login|session)/.test(b)); // the wrong password
check('no unexpected API errors', expected.length === 0, expected.join('; '));
check('no console errors', errors.length === 0, errors.join(' | '));
await browser.close();
process.exit(summary() ? 1 : 0);
