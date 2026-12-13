// 13. Sessions: signing in gives a token (the password is never saved), a login saved by an older
// build is swapped for a token on the next visit, logging out ends the token on the server, an
// expired session goes back to the login page, and wrong passwords are limited.
import { createHash } from 'node:crypto';
import { open, check, summary, register, api, sql, wait, seen, APP } from './lib.mjs';

const hash = (t) => createHash('sha256').update(t).digest('hex');
const post = (path, body, headers = {}) =>
  fetch(`${APP}/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

// tokens
const user = await register();
const uid = sql(`select id from users where username = '${user.username}'`);
check(
  'sign-up gives a session token',
  user.token.startsWith('sao_') && user.token.length > 40,
  user.token.slice(0, 8),
);
check('the token works', (await api(user, '/auth/me')).body.username === user.username);
check(
  'only its hash is stored',
  sql(`select count(*) from auth_sessions where token_hash = '${hash(user.token)}'`) === '1' &&
    sql(`select count(*) from auth_sessions where token_hash = '${user.token}'`) === '0',
);
const signIn = await post('/auth/session', {
  username: user.username,
  password: user.password,
  device: 'e2e',
});
const second = (await signIn.json()).token;
check('signing in again gives another token', signIn.status === 201 && second !== user.token);
check('a made-up token is refused', (await api({ token: 'sao_madeup' }, '/auth/me')).status === 401);
check(
  'the old Basic login still works for now',
  (await api({ token: user.basic }, '/auth/me')).status === 200,
);

// the web app: a login saved by an older build is swapped for a token
{
  const old = await register();
  const { browser, page, errors, bad } = await open({ user: { username: old.username, token: old.basic } });
  check('old saved login: still signed in', await seen(page.getByText(new RegExp(`Hi ${old.username}`))));
  const saved = JSON.parse(await page.evaluate(() => localStorage.getItem('speakbot.auth')));
  check('old saved login: now a token', saved.token.startsWith('sao_'), saved.token.slice(0, 8));
  check(
    'old saved login: the password is gone from the browser',
    !JSON.stringify(saved).includes(old.password),
  );
  const device = sql(`select device from auth_sessions where token_hash = '${hash(saved.token)}'`);
  check('old saved login: the session names the browser', /^web Chrome\//.test(device), device);

  // logging out ends the session on the server
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Log out' }).click();
  await seen(page.getByRole('heading', { name: /Practice Speaking/ }));
  await wait(500);
  check('log out: the token stops working', (await api({ token: saved.token }, '/auth/me')).status === 401);
  check(
    'log out: nothing saved in the browser',
    (await page.evaluate(() => localStorage.getItem('speakbot.auth'))) === null,
  );

  // signing in through the page saves a token, never the password
  await page.getByLabel('Username').fill(old.username);
  await page.getByLabel('Password').fill(old.password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await seen(page.getByText(new RegExp(`Hi ${old.username}`)));
  // localStorage with "Remember me", sessionStorage without
  const fresh = await page.evaluate(
    () => localStorage.getItem('speakbot.auth') || sessionStorage.getItem('speakbot.auth'),
  );
  check('log in: a token is saved', JSON.parse(fresh).token.startsWith('sao_'));
  check('log in: the password is not', !fresh.includes(old.password) && !fresh.includes(old.basic));
  check('no page errors', errors.length === 0, errors.join(' | '));
  check(
    'only the expected 401 (the ended token)',
    bad.every((b) => b.startsWith('401')),
    bad.join(' | '),
  );

  // an expired session goes back to the login page
  sql(
    `update auth_sessions set expires_at = now() - interval '1 minute' where user_id = (select id from users where username = '${old.username}')`,
  );
  await page.reload();
  check(
    'expired: back to the login page',
    await seen(page.getByRole('heading', { name: /Practice Speaking/ })),
  );
  await browser.close();
}

// wrong passwords (from their own made-up IP, so other tests' logins are not blocked)
{
  const target = await register();
  const ip = { 'CF-Connecting-IP': `203.0.113.${Math.floor(Math.random() * 200) + 1}` };
  const statuses = [];
  for (let i = 0; i < 11; i++) {
    statuses.push(
      (await post('/auth/session', { username: target.username, password: `nope${i}` }, ip)).status,
    );
  }
  check(
    '10 wrong passwords, then refused',
    statuses.slice(0, 10).every((s) => s === 401) && statuses[10] === 429,
    statuses.join(','),
  );
  const right = await post(
    '/auth/session',
    { username: target.username, password: target.password },
    { 'CF-Connecting-IP': '198.51.100.7' },
  );
  check(
    'the right password waits too (the username is locked)',
    right.status === 429 && right.headers.get('x-limit') === 'login',
    String(right.status),
  );
  check('a signed-in device keeps working', (await api(target, '/auth/me')).status === 200);

  // the page says it in the learner's language
  const { browser, page } = await open({ prefs: { uiLang: 'vi' } });
  await page.getByLabel('Tên đăng nhập').fill(target.username);
  await page.getByLabel('Mật khẩu').fill('nope');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  check(
    'locked: Vietnamese message',
    await seen(page.getByText('Bạn nhập sai mật khẩu nhiều lần quá. Đợi 15 phút rồi thử lại nhé.')),
  );
  await page.screenshot({ path: 'shots/t13-locked-vi.png' });
  await browser.close();
}

// deleting the account ends its sessions
await api(user, '/account', { method: 'DELETE' });
check(
  'delete account: sessions gone',
  sql(`select count(*) from auth_sessions where user_id = '${uid}'`) === '0',
);
check('delete account: the other token stops too', (await api({ token: second }, '/auth/me')).status === 401);
process.exit(summary() ? 1 : 0);
