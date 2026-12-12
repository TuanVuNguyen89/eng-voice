// 4. Notebook: add (with/without meaning, duplicate), Vietnamese explanation (and retry when the
// AI failed), filter, search, delete, spaced review with a spoken answer and grades.
import { open, check, summary, register, api, fake, wait, seen } from './lib.mjs';

await fake({ fail_explain: false, stt_text: 'I go' });
const user = await register();
const { browser, page, errors, bad, shot } = await open({ user, prefs: { autoListen: false } });
const main = page.getByRole('main');
await page.getByRole('button', { name: 'Notebook', exact: true }).click();
check('empty notebook message', await seen(page.getByText('Your notebook is empty.')));

async function add(text, meaning = '') {
  if (
    !(await page
      .getByLabel('English word or phrase')
      .isVisible()
      .catch(() => false))
  )
    await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByLabel('English word or phrase').fill(text);
  await page.getByLabel('Meaning (optional)').fill(meaning);
  await page.getByRole('button', { name: 'Add to notebook' }).click();
}

await add('on my way', 'đang trên đường tới');
check('added message', await seen(page.getByText('Saved “on my way”.')));
const listText = async () => (await main.locator('ul, ol').allTextContents()).join(' | ');
check('item listed', (await listText()).includes('on my way'), await listText());
check('AI explanation in Vietnamese', await seen(main.getByText(/Nghĩa là: 'on my way'/), 10000));
check('count says 1 thing', await seen(page.getByText('1 thing Sao helped with')));

await add('on my way');
check('duplicate is refused nicely', await seen(page.getByText('“on my way” is already in your notebook.')));

// explanation fails, then retried
await fake({ fail_explain: true });
await add('look forward to');
await wait(1500);
await fake({ fail_explain: false });
const explain = page.getByRole('button', { name: 'Explain in Vietnamese' });
check('explain button when AI failed', await seen(explain));
await explain.first().click();
check('explain retry works', await seen(main.getByText(/Nghĩa là: 'look forward to'/), 10000));

// a fix and a word, as saved from Talk
await api(user, '/vocab', {
  method: 'POST',
  body: JSON.stringify({ kind: 'fix', text: 'I go', prompt: 'I goes', note: "Use 'go' with I." }),
});
await api(user, '/vocab', {
  method: 'POST',
  body: JSON.stringify({ kind: 'word', text: 'school', note: 'Say /skuːl/.' }),
});
await page.getByRole('button', { name: 'Talk', exact: true }).click();
await wait(400);
await page
  .getByRole('button', { name: /Notebook/ })
  .first()
  .click();
check('list has 4 items', await seen(page.getByText('4 things Sao helped with')));
await shot('t4-list');

// filters
const group = page.getByRole('group', { name: 'Show' });
await group.getByRole('button', { name: 'Words' }).click();
await wait(300);
let lt = await listText();
check('Words filter', lt.includes('school') && !lt.includes('on my way'), lt);
await group.getByRole('button', { name: 'Fixes' }).click();
await wait(300);
lt = await listText();
check('Fixes filter', lt.includes('I go') && !lt.includes('school'), lt);
await group.getByRole('button', { name: 'All' }).click();

// search
await page.getByLabel('Search your notebook').fill('forward');
await wait(300);
lt = await listText();
check('search finds one', lt.includes('look forward to') && !lt.includes('school'), lt);
await page.getByLabel('Search your notebook').fill('zzzz');
check('search with no match', await seen(page.getByText('Nothing matches.')));
await page.getByLabel('Search your notebook').fill('');

// delete
await page.getByRole('button', { name: 'Delete “look forward to”' }).click();
check('delete asks first', await seen(page.getByText('Delete “look forward to”?')));
await page
  .getByRole('dialog')
  .getByRole('button', { name: /^Delete$/ })
  .click();
await wait(1000);
check('item deleted', !(await listText()).includes('look forward to'));
check('deleted on the server', !JSON.stringify((await api(user, '/vocab')).body).includes('look forward'));

// review: new items are due now
const reviewBtn = page.getByRole('button', { name: /^Review \d+ card/ });
check(
  'review button shows due cards',
  await seen(reviewBtn),
  (await reviewBtn.textContent().catch(() => '')) || '',
);
check(
  'tab badge shows due count',
  /\d/.test(
    (await page
      .getByRole('button', { name: /Notebook/ })
      .first()
      .textContent()) || '',
  ),
);
await reviewBtn.click();
check('review starts at card 1', await seen(page.getByText(/Card 1 of 3/)));
await shot('t4-review-card');
let reviewed = 0;
for (let n = 0; n < 3; n++) {
  const prompt = await page.getByRole('main').textContent();
  const answer = prompt.includes('I goes') ? 'I go' : prompt.includes('school') ? 'school' : 'on my way';
  await fake({ stt_text: answer });
  const say = page.getByRole('button', { name: /Say it|Read aloud|Start speaking|Record/ }).first();
  if (await seen(say, 3000)) {
    await say.click();
    await seen(page.getByText(/Sao suggests:/), 20000);
  } else {
    await page
      .getByRole('button', { name: /Show answer|I know it/ })
      .first()
      .click();
  }
  if (n === 0)
    check('spoken answer gets a suggested grade', await seen(page.getByText(/Sao suggests:/), 2000));
  if (n === 0) await shot('t4-review-graded');
  await page.getByRole('button', { name: n === 1 ? /^Hard/ : /^Good/ }).click();
  reviewed++;
  await wait(800);
}
check('review done screen', await seen(page.getByText('Review done!')), `${reviewed} graded`);
check('done screen counts', await seen(page.getByText('3 cards reviewed')));
await shot('t4-done');
await page.getByRole('button', { name: 'Back to notebook' }).click();
check('caught up after review', await seen(page.getByText('All caught up')));
const items = (await api(user, '/vocab')).body;
const list = items.items || items;
check(
  'reviews saved on the server',
  list.every((x) => x.due_at || x.next_review_at || x.reps || x.interval),
  JSON.stringify(list[0]).slice(0, 220),
);

check('no unexpected API errors', bad.length === 0, bad.join('; '));
check('no console errors', errors.length === 0, errors.join(' | '));
await browser.close();
process.exit(summary() ? 1 : 0);
