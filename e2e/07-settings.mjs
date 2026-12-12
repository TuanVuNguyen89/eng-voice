// 6. Settings (language, explanations, theme, voice, speed, hands-free, voice input; saved across
// reload), privacy link, delete account, session expired, 390px phone
// layout in day and night, keyboard access.
import { open, check, summary, register, api, fake, wait, seen, APP } from './lib.mjs';

await fake({ fail_stt: false, fail_review: false, fail_explain: false, fail_placement: false });

// --- settings
{
  const user = await register();
  const { browser, page, errors, bad, shot } = await open({ user, prefs: { autoListen: false } });
  const dlg = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Settings' }).click();
  await dlg.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'Tiếng Việt' }).click();
  await wait(400);
  check('language switches the UI at once', await seen(dlg.getByRole('heading', { name: 'Cài đặt' })));
  check('html lang becomes vi', (await page.evaluate(() => document.documentElement.lang)) === 'vi');
  await dlg.getByRole('group', { name: 'Giao diện' }).getByRole('button', { name: 'Đêm' }).click();
  await wait(300);
  const night = await page.evaluate(
    () => document.documentElement.dataset.theme || document.documentElement.className,
  );
  check('Night theme applies', /dark|night/.test(night), night);
  await dlg.getByRole('group', { name: 'Giải thích' }).getByRole('button', { name: 'Tiếng Việt' }).click();
  await dlg.getByRole('slider').fill('1.2');
  await dlg.getByRole('checkbox').first().click();
  await shot('t6-vi-night');
  const prefs = JSON.parse(await page.evaluate(() => localStorage.getItem('speakbot.prefs.v2')));
  check(
    'prefs stored',
    prefs.uiLang === 'vi' &&
      prefs.theme === 'dark' &&
      prefs.explainLang === 'vi' &&
      Math.abs(prefs.rate - 1.2) < 0.01 &&
      prefs.autoListen === true,
    JSON.stringify(prefs),
  );
  await page.reload();
  await wait(1500);
  check(
    'settings survive reload',
    (await page.evaluate(() => document.documentElement.lang)) === 'vi' &&
      /dark|night/.test(
        await page.evaluate(
          () => document.documentElement.dataset.theme || document.documentElement.className,
        ),
      ),
  );
  await shot('t6-vi-night-home');

  // keyboard: Escape closes Settings, focus returns
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  await wait(300);
  await page.keyboard.press('Escape');
  await wait(300);
  check('Escape closes the dialog', (await dlg.count()) === 0);

  // voices: joke voices from macOS in the list?
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  const options = await dlg.getByRole('combobox').first().locator('option').allTextContents();
  const joke = options.filter((o) =>
    /^(Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Grandma|Grandpa)\b/.test(
      o,
    ),
  );
  check(
    'voice list has no novelty voices',
    joke.length === 0,
    `${joke.length}: ${joke.slice(0, 6).join(', ')}`,
  );

  // privacy link opens the policy in the app language
  const href = await dlg.getByRole('link').last().getAttribute('href');
  // Same tab: a new tab would re-seed the test's default settings.
  await page.goto(new URL(href, APP).href);
  check(
    'privacy page opens in the app language',
    (await page.evaluate(() => document.documentElement.lang)) === 'vi',
    href,
  );
  await page.goBack();
  check('settings: no console errors', errors.length === 0, errors.join(' | '));
  check('settings: no API errors', bad.length === 0, bad.join('; '));
  await browser.close();
}

// --- delete account
{
  const user = await register();
  await api(user, '/vocab', { method: 'POST', body: JSON.stringify({ kind: 'phrase', text: 'see you' }) });
  const { browser, page, shot } = await open({ user, prefs: { autoListen: false } });
  const dlg = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Settings' }).click();
  await dlg.getByRole('button', { name: 'Delete account' }).click();
  await wait(400);
  await shot('t6-delete');
  const confirmBtn = page.getByRole('button', { name: /Delete (my account|forever)/ }).last();
  check('delete asks to confirm', await seen(confirmBtn));
  const typeBox = page.getByRole('dialog').getByRole('textbox');
  if (await typeBox.count()) await typeBox.last().fill(user.username);
  await confirmBtn.click();
  await wait(1500);
  check('after delete: back at login', await seen(page.getByRole('heading', { name: 'Practice Speaking' })));
  const login = await fetch(`${APP}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: user.username, password: user.password }),
  });
  check('deleted user can no longer log in', login.status === 401, String(login.status));
  check(
    'local data cleared',
    !(await page.evaluate(
      () => localStorage.getItem('speakbot.auth') || sessionStorage.getItem('speakbot.auth'),
    )),
  );
  await browser.close();
}

// --- session expired: password changed elsewhere (simulate with a token for a removed user)
{
  const user = await register();
  const { browser, page, errors, shot } = await open({ user, prefs: { autoListen: false } });
  await api(user, '/account', { method: 'DELETE' });
  await page.getByRole('button', { name: 'Notebook', exact: true }).click();
  await wait(2000);
  await shot('t6-expired');
  check(
    'expired session goes to login',
    await seen(page.getByRole('heading', { name: 'Practice Speaking' }), 5000),
  );
  await browser.close();
}

// --- phone 390px, day and night, every tab
for (const dark of [false, true]) {
  const user = await register();
  const { browser, page, errors, shot } = await open({
    user,
    mobile: true,
    prefs: { autoListen: false, theme: dark ? 'dark' : 'light' },
  });
  const tabs = ['Talk', 'Practice', 'Notebook', 'Progress'];
  let overflow = [];
  for (const tab of tabs) {
    const b = page.getByRole('button', { name: tab, exact: true }).first();
    if (await seen(b, 3000)) await b.click();
    await wait(900);
    const w = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    if (w[0] > w[1] + 1) overflow.push(`${tab} ${w[0]}>${w[1]}`);
    await shot(`t6-phone-${dark ? 'night' : 'day'}-${tab.toLowerCase()}`);
  }
  check(`phone ${dark ? 'night' : 'day'}: no sideways scroll`, overflow.length === 0, overflow.join(', '));
  // small tap targets in the main area
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('button, a, [role=tab]')]
      .filter((el) => el.offsetParent)
      .map((el) => ({
        t: (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 24),
        r: el.getBoundingClientRect(),
      }))
      .filter(({ r }) => r.width > 0 && (r.height < 32 || r.width < 32))
      .map(({ t, r }) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`),
  );
  check(
    `phone ${dark ? 'night' : 'day'}: tap targets ≥ 32px`,
    small.length === 0,
    small.slice(0, 8).join(' | '),
  );
  check(`phone ${dark ? 'night' : 'day'}: no console errors`, errors.length === 0, errors.join(' | '));
  await browser.close();
}
process.exit(summary() ? 1 : 0);
