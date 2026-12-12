// Voice picker: no novelty voices, grouped list, pick + keyboard, saved; day/night/VI/phone shots.
import { open, check, summary, register, wait, seen } from './lib.mjs';
for (const [name, opts] of [
  ['day', {}],
  ['night', { prefs: { theme: 'dark', uiLang: 'vi' } }],
  ['phone', { mobile: true }],
]) {
  const user = await register();
  const { browser, page, errors, shot } = await open({
    user,
    ...opts,
    prefs: { autoListen: false, ...(opts.prefs || {}) },
  });
  const dlg = page.getByRole('dialog');
  await page.getByRole('button', { name: /^(Settings|Cài đặt)$/ }).click();
  await wait(500);
  const trigger = dlg.locator('.voice-current');
  await shot(`t7-${name}-closed`);
  await trigger.click();
  await wait(400);
  const radios = dlg.getByRole('radio');
  const labels = await dlg.locator('.voice-opt').allTextContents();
  check(`${name}: list opens with voices`, (await radios.count()) > 3, `${await radios.count()} voices`);
  check(
    `${name}: no novelty voices`,
    !labels.some((l) => /Bubbles|Zarvox|Grandma|Boing|Bad News/.test(l)),
    labels.slice(0, 12).join(' | '),
  );
  check(`${name}: names are short`, !labels.some((l) => /\(en-|Tiếng Anh/.test(l)));
  await shot(`t7-${name}-open`);
  const daniel = dlg.locator('.voice-opt', { hasText: 'Daniel' }).first();
  await daniel.click();
  await wait(300);
  const prefs = JSON.parse(await page.evaluate(() => localStorage.getItem('speakbot.prefs.v2')));
  check(`${name}: picking saves`, /Daniel/.test(prefs.voiceName), prefs.voiceName);
  check(
    `${name}: trigger shows the pick`,
    /Daniel/.test(await trigger.textContent()),
    await trigger.textContent(),
  );
  await page.keyboard.press('ArrowDown');
  await wait(300);
  const p2 = JSON.parse(await page.evaluate(() => localStorage.getItem('speakbot.prefs.v2')));
  check(
    `${name}: arrow keys move the choice`,
    p2.voiceName && p2.voiceName !== prefs.voiceName,
    p2.voiceName,
  );
  await shot(`t7-${name}-picked`);
  const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  check(`${name}: no sideways scroll`, w[0] <= w[1] + 1, w.join('>'));
  check(`${name}: no console errors`, errors.length === 0, errors.join(' | '));
  await browser.close();
}
process.exit(summary() ? 1 : 0);
