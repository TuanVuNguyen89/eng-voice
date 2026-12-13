// 5. Placement test (record each step, rating, failure, result shown in Progress and Practice),
// Progress with data (stats, chart, conversations: search, filter, open, continue, review, delete).
import { open, check, summary, register, api, fake, wait, seen, APP } from './lib.mjs';

await fake({ fail_placement: false, placement_level: 'B1', fail_review: false });
const user = await register();

// two conversations through the API: Daily routine (2 turns) and Travel (1 turn)
async function convo(topic, lines) {
  const s = (await api(user, '/sessions', { method: 'POST', body: JSON.stringify({ topic_id: topic }) }))
    .body;
  for (const text of lines) {
    const fd = new FormData();
    fd.append('text', text);
    await fetch(`${APP}/api/sessions/${s.id}/turns`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${user.token}` },
      body: fd,
    });
  }
  return s;
}
const topics = (await api(user, '/topics')).body;
const travel = (topics.topics || topics).find((t) => /travel/i.test(t.name)).id;
await convo('daily', ['I goes to school every day', 'I like my school']);
await convo(travel, ['I want to visit Da Nang next summer']);

const { browser, page, errors, bad, shot } = await open({ user, prefs: { autoListen: false } });
const dialog = page.getByRole('dialog');
await page.getByRole('button', { name: 'Progress', exact: true }).click();
await wait(1200);
const mainText = await page.getByRole('main').textContent();
check('stats: 3 sentences today', /3 sentences today/.test(mainText), mainText.slice(0, 160));
check('stats: 1 day streak', /1\s*day streak/.test(mainText));
check('Sao note mentions today', /Nice work: 3 sentences today/.test(mainText));
check(
  'chart has a bar for today',
  await seen(page.getByRole('button', { name: /Today/ }).or(page.getByText(/Today/))),
  '',
);
check('2 conversations listed', await seen(page.getByRole('heading', { name: /Conversations with Sao 2/ })));
await shot('t5-progress');

// search and filter conversations
await page.getByLabel('Search conversations').fill('Da Nang');
await wait(400);
let region = await page.getByRole('region', { name: /Conversations with Sao/ }).textContent();
check(
  'search finds the travel talk',
  /Da Nang/.test(region) && !/I like my school/.test(region),
  region.slice(0, 160),
);
await page.getByLabel('Search conversations').fill('');
await wait(300);
const filter = page.getByLabel('Filter by topic');
if (await seen(filter, 2000)) {
  const tag = await filter.evaluate((el) => el.tagName);
  if (tag === 'SELECT') await filter.selectOption({ label: 'Daily routine' });
  else await page.getByRole('button', { name: 'Daily routine' }).first().click();
  await wait(400);
  region = await page.getByRole('region', { name: /Conversations with Sao/ }).textContent();
  check('topic filter', /I goes to school/.test(region) && !/Da Nang/.test(region), region.slice(0, 160));
  if (tag === 'SELECT') await filter.selectOption({ index: 0 });
  else await page.getByRole('button', { name: 'All topics' }).first().click();
} else check('topic filter exists', false);
await wait(300);

// open a conversation: messages, feedback, review, continue
await page
  .getByRole('region', { name: /Conversations with Sao/ })
  .getByText(/I goes to school every day/)
  .first()
  .click();
await wait(1200);
await shot('t5-detail');
check('detail shows my messages', await seen(page.getByText('I like my school').first()));
await page
  .getByRole('button', { name: /1 fix · 1 tip/ })
  .first()
  .click();
check('detail shows feedback when opened', await seen(page.getByText("Use 'go' with I.").first()));
const showReview = page.getByRole('button', { name: 'Review this conversation' });
if (await seen(showReview, 3000)) {
  await showReview.click();
  check(
    'saved review shows in detail',
    await seen(page.getByText('You answered every question clearly.'), 10000),
  );
} else check('review button in detail', false);
const cont = page.getByRole('button', { name: 'Continue' });
check('Continue button', await seen(cont));
await cont.click();
await wait(1500);
check(
  'Continue opens it in Talk',
  /2 sentences/.test(await page.getByRole('heading', { level: 1 }).first().textContent()),
);
await page.getByRole('button', { name: 'Progress', exact: true }).click();
await wait(1000);

// delete the travel conversation
await page.getByRole('button', { name: /Delete conversation: I want to visit Da Nang/ }).click();
check('delete asks first', await seen(page.getByText('Delete this conversation?')));
await dialog.getByRole('button', { name: 'Delete forever' }).click();
await wait(1200);
check('conversation deleted', await seen(page.getByRole('heading', { name: /Conversations with Sao 1/ })));
const left = (await api(user, '/sessions')).body;
check('deleted on the server', !JSON.stringify(left).includes('Da Nang'));

// placement test, first with the rating failing, then for real
await page
  .getByRole('button', { name: /3-minute test|Find your level|Retake/ })
  .first()
  .click();
await dialog.getByRole('button', { name: 'Start the test' }).click();
await wait(800);
check('test step 1 of 7', await seen(dialog.getByText('Step 1 of 7')));
// try to finish with nothing: skip everything
for (let i = 0; i < 7; i++) {
  const skip = dialog.getByRole('button', { name: 'Skip' });
  if (await seen(skip, 2000)) await skip.click();
  await wait(300);
}
await shot('t5-skipped');
const see = dialog.getByRole('button', { name: 'See my level' });
if (await seen(see, 2000)) await see.click();
check(
  'needs at least one answer',
  await seen(dialog.getByText('Say or type at least one answer first.'), 3000),
);
await dialog.getByRole('button', { name: 'Close' }).click();
await wait(500);

await page
  .getByRole('button', { name: /3-minute test|Find your level|Retake/ })
  .first()
  .click();
await dialog.getByRole('button', { name: 'Start the test' }).click();
await wait(600);
for (let step = 1; step <= 7; step++) {
  const target =
    (await dialog.locator('p').allTextContents()).find(
      (x) => !/^Read this|^Answer in English/.test(x.trim()) && x.trim().length > 8,
    ) || '';
  const isRead = await dialog
    .getByText('Read this sentence aloud')
    .isVisible()
    .catch(() => false);
  await fake({
    stt_text: isRead ? target : 'I like reading books and playing football with my friends after school',
  });
  await dialog.getByRole('button', { name: 'Record' }).click();
  const box = dialog.getByRole('textbox');
  await box
    .first()
    .waitFor({ timeout: 2000 })
    .catch(() => {});
  for (
    let k = 0;
    k < 40 &&
    !(await box
      .first()
      .inputValue()
      .catch(() => ''));
    k++
  )
    await wait(500);
  if (step === 1)
    check(
      'recording fills the heard text',
      !!(await box.first().inputValue()),
      await box.first().inputValue(),
    );
  if (step === 5) await shot('t5-answer');
  const next = dialog.getByRole('button', { name: step === 7 ? 'See my level' : 'Next' });
  await next.click();
  await wait(500);
}
check('level result B1', await seen(dialog.getByText(/B1/), 15000));
await shot('t5-result');
const placement = (await api(user, '/placement')).body;
check(
  'placement saved',
  placement.latest && placement.latest.level === 'B1',
  JSON.stringify(placement.latest || {}).slice(0, 120),
);
const logs = await (await fetch('http://localhost:18999/log')).json();
const rated = logs.filter((l) => l.kind === 'placement').pop();
check(
  'examiner got the readings and answers',
  rated && /Lan/.test(rated.input) && /football/.test(rated.input),
);
await page.keyboard.press('Escape');
await dialog
  .getByRole('button', { name: /Close|Done/ })
  .first()
  .click()
  .catch(() => {});
await wait(800);
check('Progress shows level B1', await seen(page.getByRole('heading', { name: /Level B1/ })));

// retake with the AI rating down: a rough estimate is shown, the B1 level stays
await fake({ fail_placement: true });
await page
  .getByRole('button', { name: /Retake|3-minute test|Find your level/ })
  .first()
  .click();
await dialog.getByRole('button', { name: 'Start the test' }).click();
await dialog.getByRole('textbox').first().fill('My name is Lan.');
for (let i = 0; i < 6; i++) {
  await dialog.getByRole('button', { name: /^(Next|Skip)$/ }).click();
  await wait(250);
}
await dialog.getByRole('button', { name: 'See my level' }).click();
check(
  'AI down: rough estimate explained',
  await seen(dialog.getByText(/the AI rating was unavailable/), 15000),
);
check('AI down: says the level stays B1', await seen(dialog.getByText(/Your level stays B1/)));
await shot('t5-kept');
await fake({ fail_placement: false });
await dialog
  .getByRole('button', { name: /Close|Done/ })
  .first()
  .click();
await wait(600);
check('AI down: Progress still B1', await seen(page.getByRole('heading', { name: /Level B1/ })));
const after = (await api(user, '/placement')).body;
check(
  'AI down: nothing saved',
  after.latest.level === 'B1' && after.history.length === 1,
  JSON.stringify(after.history),
);

await page.getByRole('button', { name: 'Practice', exact: true }).click();
await wait(1000);
const pressed = await page
  .getByRole('group', { name: 'Difficulty' })
  .getByRole('button', { pressed: true })
  .textContent();
check('Practice picks the level after the test', pressed !== 'All levels', pressed);

check('no unexpected API errors', bad.length === 0, bad.join('; '));
check('no console errors', errors.length === 0, errors.join(' | '));
await browser.close();
process.exit(summary() ? 1 : 0);
