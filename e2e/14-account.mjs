// 14. Account: Settings shows the signed-in devices and signs the others out; a new password
// signs every other device out and keeps this one; a wrong current password is refused without
// signing out.
import { open, check, summary, register, api, wait, seen, APP } from './lib.mjs';

const signIn = async (username, password) => {
  const r = await fetch(`${APP}/api/auth/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, device: 'ios 0.2.0' }),
  });
  return { status: r.status, token: r.ok ? (await r.json()).token : null };
};
const works = async (token) => (await api({ token }, '/auth/me')).status === 200;

const user = await register();
const phone = (await signIn(user.username, user.password)).token;
const { browser, page, errors, shot } = await open({ user, prefs: { autoListen: false } });
const dlg = page.getByRole('dialog');

// devices
await page.getByRole('button', { name: 'Settings' }).click();
check('devices: this one and 1 other', await seen(dlg.getByText('This device and 1 other.')));
const devices = (await api(user, '/auth/sessions')).body;
check(
  'devices: the API marks this one',
  devices.length === 2 &&
    devices.filter((d) => d.current).length === 1 &&
    devices.some((d) => d.device === 'ios 0.2.0'),
  JSON.stringify(devices.map((d) => [d.device, d.current])),
);
await dlg.getByText('Signed-in devices').scrollIntoViewIfNeeded();
await wait(400);
await shot('t14-devices');
await dlg.getByRole('button', { name: 'Sign out others' }).click();
check('devices: signed out 1', await seen(dlg.getByText('Signed out 1 device.')));
check('devices: the phone is signed out', !(await works(phone)));
check('devices: this one still works', await works(user.token));
check(
  'devices: the button goes away',
  (await dlg.getByRole('button', { name: 'Sign out others' }).count()) === 0,
);

// change password
const tablet = (await signIn(user.username, user.password)).token;
await dlg.getByRole('button', { name: 'Change', exact: true }).click();
check('password: dialog opens', await seen(dlg.getByRole('heading', { name: 'Change password' })));
check(
  'password: focus on the current password',
  await page.evaluate(() => document.activeElement?.autocomplete === 'current-password'),
);
const fill = async (current, next, again) => {
  await dlg.getByLabel('Current password').fill(current);
  await dlg.getByLabel('New password', { exact: true }).fill(next);
  await dlg.getByLabel('New password again').fill(again);
  await dlg.locator('button[type=submit]').click();
};
await fill(user.password, 'newpass123', 'newpass124');
check('password: mismatch caught', await seen(dlg.getByText('The two new passwords are not the same.')));
await fill('wrongpass', 'newpass123', 'newpass123');
check(
  'password: wrong current password refused',
  await seen(dlg.getByText('The current password is not right.')),
);
check('password: still signed in after a wrong try', await works(user.token));
await shot('t14-password-wrong');
await fill(user.password, 'newpass123', 'newpass123');
check(
  'password: changed',
  await seen(dlg.getByText(/Your password is changed\. 1 other device was signed out\./)),
);
check('password: other devices signed out', !(await works(tablet)));
check('password: this device stays signed in', await works(user.token));
check(
  'password: the old password no longer signs in',
  (await signIn(user.username, user.password)).status === 401,
);
check('password: the new one does', (await signIn(user.username, 'newpass123')).status === 201);
check(
  'password: the old Basic login stops too',
  (await api({ token: user.basic }, '/auth/me')).status === 401,
);
await dlg.getByRole('button', { name: 'Close' }).last().click();
await page.reload();
check(
  'password: still signed in after reload',
  await seen(page.getByText(new RegExp(`Hi ${user.username}`))),
);
check('no page errors', errors.length === 0, errors.join(' | '));
await browser.close();

// Vietnamese
{
  const vi = await register();
  const {
    browser: b,
    page: p,
    shot: s,
  } = await open({ user: vi, prefs: { autoListen: false, uiLang: 'vi' } });
  await p.getByRole('button', { name: 'Cài đặt' }).click();
  const d = p.getByRole('dialog');
  check('vi: devices row', await seen(d.getByText('Chỉ có thiết bị này.')));
  await d.getByRole('button', { name: 'Đổi', exact: true }).click();
  check('vi: dialog title', await seen(d.getByRole('heading', { name: 'Đổi mật khẩu' })));
  await d.getByLabel('Mật khẩu hiện tại').fill(vi.password);
  await d.getByLabel('Mật khẩu mới', { exact: true }).fill('abc');
  await d.getByLabel('Nhập lại mật khẩu mới').fill('abc');
  await d.locator('button[type=submit]').click();
  check('vi: short password caught', await seen(d.getByText('Mật khẩu mới cần ít nhất 6 ký tự.')));
  await wait(400);
  await s('t14-password-vi');
  await b.close();
}
process.exit(summary() ? 1 : 0);
