// 2b. Talk extras: hands-free loop, explanations in Vietnamese, VI interface, review fallback,
// New conversation.
import { open, check, summary, register, fake, wait, seen } from './lib.mjs';

await fake({ stt_text: 'I goes to school every day', fail_stt: false, fail_review: false });

// hands-free: after Sao speaks the mic opens by itself and the fake voice becomes a turn
{
  const user = await register();
  const { browser, page, errors } = await open({ user, prefs: { autoListen: true } });
  await page.getByRole('button', { name: 'Start a conversation' }).click();
  check(
    'hands-free: a turn arrives without tapping',
    await seen(page.getByText('You said: I goes to school every day'), 30000),
  );
  check('hands-free: no console errors', errors.length === 0, errors.join(' | '));
  await browser.close();
}

// explanations in Vietnamese, interface in Vietnamese
{
  const user = await register();
  const { browser, page, errors, shot } = await open({
    user,
    prefs: { autoListen: false, explainLang: 'vi', uiLang: 'vi' },
  });
  check(
    'VI interface on the home screen',
    await seen(page.getByRole('button', { name: 'Bắt đầu trò chuyện' })),
    '',
  );
  await page
    .getByRole('button', { name: 'Bắt đầu trò chuyện' })
    .click()
    .catch(() => {});
  await seen(page.getByText('Sao đã sẵn sàng'), 20000);
  await page
    .getByRole('button', { name: /^Gõ/ })
    .first()
    .click()
    .catch(() => {});
  await page.getByRole('textbox').first().fill('I goes to school every day');
  await page.keyboard.press('Enter');
  check('correction explained in Vietnamese', await seen(page.getByText("Dùng 'go' với 'I'."), 15000));
  await shot('t2b-vi');
  // review in Vietnamese, then the review fallback when the AI fails
  await seen(page.getByText('Sao đã sẵn sàng'), 20000);
  await page
    .getByRole('button', { name: /^Kết thúc/ })
    .first()
    .click();
  check('review written in Vietnamese', await seen(page.getByText('Bạn trả lời rất rõ ràng.'), 15000));
  await shot('t2b-vi-review');
  check('VI: no console errors', errors.length === 0, errors.join(' | '));
  await browser.close();
}

// review fallback when the AI fails, and New conversation
{
  const user = await register();
  const { browser, page, errors, shot } = await open({ user, prefs: { autoListen: false } });
  await page.getByRole('button', { name: 'Start a conversation' }).click();
  await seen(page.getByText('Sao is ready'), 20000);
  await page.getByRole('button', { name: 'Type' }).click();
  await page.getByLabel('Type an English sentence').fill('I like playing football');
  await page.getByRole('button', { name: 'Send' }).click();
  await seen(page.getByText('Sao is ready'), 20000);
  await fake({ fail_review: true });
  await page.getByRole('button', { name: 'Finish' }).click();
  check(
    'review fallback when AI fails',
    await seen(page.getByText('Here is how this conversation went.'), 15000),
  );
  check('fallback still shows counts', await seen(page.getByText(/word.? spoken/)));
  await shot('t2b-fallback');
  await fake({ fail_review: false });
  await page.keyboard.press('Escape');
  await wait(500);
  const heading = await page.getByRole('heading', { level: 1 }).first().textContent();
  await page.getByRole('button', { name: 'New conversation' }).click();
  await wait(800);
  const ask = page.getByRole('button', { name: 'Start new conversation' });
  if (await seen(ask, 2000)) await ask.click();
  await wait(1500);
  const after = await page.getByRole('heading', { level: 1 }).first().textContent();
  check('New conversation starts fresh', !/sentence/.test(after), `${heading} → ${after}`);
  check('extras: no console errors', errors.length === 0, errors.join(' | '));
  await browser.close();
}
process.exit(summary() ? 1 : 0);
