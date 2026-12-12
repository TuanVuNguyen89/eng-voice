// 2. Talk: typed and spoken turns, feedback, save to notebook, review, topics, role-play,
// failures (speech server down, turn not saved).
import { open, check, summary, register, api, fake, fakeLog, wait, seen } from './lib.mjs';

await fake({ stt_text: 'I goes to school every day', fail_stt: false, fail_review: false });
const user = await register();
const { browser, page, errors, bad, shot } = await open({ user, prefs: { autoListen: false } });
const main = page.getByRole('main');
const idle = async (ms = 20000) => seen(page.getByText('Sao is ready'), ms);

await page.getByRole('button', { name: 'Start a conversation' }).click();
check('conversation opens with Sao speaking', await seen(page.getByText('Sao is speaking').first(), 5000));
check('Sao finishes speaking (idle)', await idle());

// typed turn
await page.getByRole('button', { name: 'Type' }).click();
await page.getByLabel('Type an English sentence').fill('I goes to school every day');
await page.getByRole('button', { name: 'Send' }).click();
check(
  'my sentence appears',
  await seen(main.getByText('You said: I goes to school every day').first(), 5000),
);
check(
  'feedback shows score 70',
  await seen(page.getByRole('button', { name: /Score 70 out of 100/ }), 10000),
);
check('correction I go shown', await seen(main.getByText("Use 'go' with I.")));
check('pronunciation tip shown', await seen(main.getByText('Say /skuːl/, a long oo.')));
check('Sao replies', await seen(main.getByText('Sao says: Nice! How do you get there?').first(), 10000));
await shot('t2-typed');

// save a correction
await page.getByRole('button', { name: 'Save “I go” to your notebook' }).click();
await wait(1500);
const vocab = await api(user, '/vocab');
const items = vocab.body.items || vocab.body;
check(
  'saved correction is in the notebook',
  JSON.stringify(items).includes('I go'),
  JSON.stringify(items).slice(0, 160),
);
check('save button says Saved', await seen(main.getByText('Saved', { exact: true })));

// spoken turn (server speech recognizer, fake microphone)
await idle();
await fake({ stt_text: 'I usually eat breakfast with my family' });
const before = (await fakeLog()).length;
await page.getByRole('button', { name: 'Start speaking' }).click();
check(
  'spoken sentence transcribed',
  await seen(main.getByText('You said: I usually eat breakfast with my family').first(), 20000),
);
const stt = (await fakeLog()).slice(before).find((l) => l.kind === 'stt');
check(
  'audio uploaded for transcription',
  !!stt && stt.bytes > 2000,
  stt ? `${stt.bytes} bytes ${stt.ctype.split(';')[0]} ${stt.filename}` : 'none',
);
check('Sao answers the spoken turn', await idle(25000));
await shot('t2-spoken');

// recording playback control exists on my spoken message
check('my recording can be played', await seen(page.locator('audio')));
const dur = await page
  .locator('audio')
  .first()
  .evaluate(
    (a) =>
      new Promise((r) =>
        a.readyState ? r(a.duration) : a.addEventListener('loadedmetadata', () => r(a.duration)),
      ),
  );
check('recording has a length', dur > 0.5, `${Number(dur).toFixed(1)} s`);

// the session stored both turns
const sessions = await api(user, '/sessions');
const sess = (sessions.body.sessions || sessions.body)[0];
const detail = await api(user, `/sessions/${sess.id}`);
const userMsgs = (detail.body.messages || []).filter((m) => m.role === 'user');
check(
  'session has 2 turns on the server',
  userMsgs.length === 2,
  `${userMsgs.length} user messages; audio: ${userMsgs
    .map((m) =>
      Object.keys(m)
        .filter((k) => /audio/.test(k))
        .map((k) => k + '=' + !!m[k])
        .join(' '),
    )
    .join(' | ')}`,
);

// speech server down
await fake({ fail_stt: true });
await page.getByRole('button', { name: 'Start speaking' }).click();
await wait(9000);

check(
  'speech failure shows a friendly message',
  await seen(page.getByText("Sao couldn't make out your words this time. Try again, or type instead.")),
);
check('no raw server text', !(await page.getByText(/stt down|Speech service error/).count()));
await shot('t2-sttfail');
await fake({ fail_stt: false });

// a turn that cannot be saved (network refused), then retried
await page.route('**/api/sessions/*/turns', (r) => r.abort(), { times: 1 });
await page
  .getByRole('button', { name: 'Type' })
  .click()
  .catch(() => {});
const box = page.getByLabel('Type an English sentence');
if (!(await box.isVisible().catch(() => false))) await page.getByRole('button', { name: 'Type' }).click();
await box.fill('My school is near my house');
await page.getByRole('button', { name: 'Send' }).click();
await wait(2500);
check('unsaved turn is marked', await seen(main.getByText(/not saved/).first()));
await shot('t2-unsaved');

// review
await page.getByRole('button', { name: 'Finish' }).click();
check(
  'review shows the AI overall',
  await seen(page.getByText('You answered every question clearly.'), 10000),
);
check('review lists phrases to try', await seen(page.getByText('I usually go to school by bus')));
await shot('t2-review');
const keep = page.getByRole('button', { name: 'Keep talking' });
if (await keep.isVisible().catch(() => false)) await keep.click();
else await page.keyboard.press('Escape');
await wait(500);

// topic picker: switch topic (asks first because I have spoken)
await page
  .getByRole('button', { name: /change topic/ })
  .first()
  .click();
await wait(600);
await page.getByLabel('Search topics').fill('travel');
await wait(300);
await shot('t2-topics');
const topicBtn = page
  .getByRole('dialog')
  .getByRole('button', { name: /Travel/i })
  .first();
check('topic search finds travel', await seen(topicBtn));
await topicBtn.click();
await wait(600);
const confirm = page.getByRole('button', { name: 'Start new conversation' });
check('switching asks for confirmation', await seen(confirm));
await confirm.click().catch(() => {});
await wait(1500);
check(
  'new topic is open',
  /travel/i.test(await page.getByRole('heading', { level: 1 }).first().textContent()),
);

// role-play: order at a café, complete all three goals
await page
  .getByRole('button', { name: /change topic/ })
  .first()
  .click();
await wait(600);
await page.getByLabel('Search topics').fill('');
await wait(300);
const cafe = page.getByRole('dialog').getByRole('button', { name: /café/i }).first();
check('role-play is listed', await seen(cafe));
await cafe.click();
await wait(600);
await page
  .getByRole('button', { name: 'Start new conversation' })
  .click()
  .catch(() => {});
await wait(1500);
check('role-play shows goals', await seen(page.getByText('Order a drink and choose its size')));
await idle();
for (const s of ['I want latte please', 'Can I have a croissant too', 'How much is it? I pay by card']) {
  if (!(await seen(page.getByLabel('Type an English sentence'))))
    await page.getByRole('button', { name: 'Type' }).click();
  await page.getByLabel('Type an English sentence').fill(s);
  await page.getByRole('button', { name: 'Send' }).click();
  await idle(25000);
}
await shot('t2-roleplay');
check('mission complete', await seen(page.getByText('Mission complete!').first()));
check('role-play correction (a latte)', await seen(page.getByText("Use 'a' before the noun.").first()));

const unexpected = bad.filter((b) => !b.includes('/turns') && !b.includes('/transcribe'));
check('no unexpected API errors', unexpected.length === 0, unexpected.join('; '));
check('no console errors', errors.length === 0, errors.join(' | '));
await browser.close();
process.exit(summary() ? 1 : 0);
