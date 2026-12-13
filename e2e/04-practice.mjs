// 3. Practice: sentences (perfect / almost, mastered synced, levels, next/previous/shuffle, edit),
// my mistakes (empty, then from a real mistake), sound pairs.
import { open, check, summary, register, api, fake, wait, seen } from './lib.mjs';

const user = await register();
const { browser, page, errors, bad, shot } = await open({ user, prefs: { autoListen: false } });
const panel = page.getByRole('tabpanel');
await page.getByRole('button', { name: 'Practice', exact: true }).click();
await seen(page.getByText(/Sentence 1 of/));
const counter = async () =>
  (
    await page
      .getByText(/Sentence \d+ of \d+/)
      .first()
      .textContent()
  ).trim();
const sentence = async () => {
  for (const t of await panel.locator('p').allTextContents()) {
    const x = t.trim();
    if (x && !/^Not sure|^Focus:|^Sentence \d/.test(x)) return x;
  }
  return '';
};

// perfect reading
const s1 = await sentence();
check('a practice sentence shows', s1.length > 10, s1);
await fake({ stt_text: s1 });
await page.getByRole('button', { name: 'Read aloud' }).click();
check('perfect reading: Perfect!', await seen(page.getByText('Perfect!'), 20000));
check('mastered sentence is marked', await seen(page.getByText(/Sentence 1 of \d+ · Mastered/)));
await shot('t3-perfect');
const mastered = await api(user, '/mastered');
check(
  'mastered synced to the server',
  JSON.stringify(mastered.body).includes(s1.slice(0, 20)),
  JSON.stringify(mastered.body).slice(0, 120),
);

// almost: half the words
await page.getByRole('button', { name: 'Next' }).click();
await wait(400);
check('Next moves on', /Sentence 2 of/.test(await counter()), await counter());
check('count shows 1 mastered', /1 mastered/.test(await counter()), await counter());
const s2 = await sentence();
const half = s2
  .split(' ')
  .slice(0, Math.ceil(s2.split(' ').length / 2))
  .join(' ');
await fake({ stt_text: half });
await page.getByRole('button', { name: 'Read aloud' }).click();
check('partial reading: Almost!', await seen(page.getByText('Almost!'), 20000));
check('shows what Sao heard', await seen(page.getByText(/Sao heard:/)));
const shown = (await page.locator('.scored').first().textContent())
  .replace(/, missed, tap to hear it/g, '')
  .replace(/\s+/g, ' ')
  .trim();
check(
  'scored sentence keeps capitals and punctuation',
  shown === s2.replace(/\s+/g, ' ').trim(),
  `shown "${shown}" vs "${s2}"`,
);
const missed = page.getByRole('button', { name: /missed, tap to hear it/ });
check('missed words are marked', (await missed.count()) > 0, `${await missed.count()} missed`);
await shot('t3-almost');

await page.getByRole('button', { name: 'Previous' }).click();
await wait(300);
check('Previous goes back', /Sentence 1 of/.test(await counter()), await counter());
check('mastered sentence shows Mastered', await seen(page.getByText(/· Mastered/)));

// levels
const all = await counter();
await page.getByRole('button', { name: 'Hard' }).click();
await wait(400);
const hard = await counter();
check('Hard level changes the list', hard !== all || (await sentence()) !== s1, `${all} → ${hard}`);
await page.getByRole('button', { name: 'Easy' }).click();
await wait(400);
check('Easy level has sentences', /Sentence 1 of \d+/.test(await counter()), await counter());
await page.getByRole('button', { name: 'All levels' }).click();
await wait(300);

// shuffle keeps the count
await page.getByRole('button', { name: 'Shuffle' }).click();
await wait(300);
check('Shuffle keeps a valid counter', /Sentence \d+ of \d+/.test(await counter()), await counter());

// edit the sentence and read it
await page.getByRole('button', { name: 'Edit' }).click();
const box = page.getByLabel('The sentence to read (you can change it)');
check('edit box opens', await seen(box));
await box.fill('My best friend lives next door');
await page.getByRole('button', { name: 'Done editing' }).click();
await fake({ stt_text: 'My best friend lives next door' });
await page.getByRole('button', { name: 'Read aloud' }).click();
check('edited sentence can be read', await seen(page.getByText('Perfect!'), 20000));

// change topic
await page
  .getByRole('button', { name: /change topic/ })
  .first()
  .click();
await wait(500);
await page.getByLabel('Search topics').fill('food');
const food = page.getByRole('dialog').getByRole('button', { name: /food/i }).first();
check('practice topic search', await seen(food));
await food.click();
await wait(800);
check(
  'practice topic changed',
  /food/i.test(
    await page
      .getByRole('button', { name: /change topic/ })
      .first()
      .textContent(),
  ),
);

// my mistakes: empty first
await page.getByRole('tab', { name: 'My mistakes' }).click();
check('no mistakes yet', await seen(page.getByText('Nothing to fix yet.')));

// make a mistake through the API, then reload the tab
const sess = (await api(user, '/sessions', { method: 'POST', body: JSON.stringify({ topic_id: 'daily' }) }))
  .body;
const fd = new FormData();
fd.append('text', 'I goes to school every day');
await fetch(`http://localhost:8080/api/sessions/${sess.id}/turns`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${user.token}` },
  body: fd,
});
await page.getByRole('tab', { name: 'Sentences' }).click();
await wait(300);
await page.getByRole('tab', { name: 'My mistakes' }).click();
check('my mistake shows', await seen(page.getByText('I go', { exact: true }), 8000));
await shot('t3-mistakes');
await fake({ stt_text: 'I go' });
await page
  .getByRole('button', { name: /Say it|Read aloud/ })
  .first()
  .click();
check('saying the fix: Perfect!', await seen(page.getByText('Perfect!'), 20000));

// sound pairs
await page.getByRole('tab', { name: 'Sound pairs' }).click();
await wait(500);
await shot('t3-pairs');
const hint = await page
  .getByText(/Say the first word, “/)
  .first()
  .textContent();
const target = hint.match(/“([^”]+)”/)[1];
await fake({ stt_text: target });
await page
  .getByRole('button', { name: /Say it|Read aloud/ })
  .first()
  .click();
check('sound pair said right: Perfect!', await seen(page.getByText('Perfect!'), 20000), target);
const pairText = await page.getByRole('tabpanel').textContent();
const other = (pairText.match(/\b([a-z]+)\b/gi) || []).find(
  (w) =>
    w.toLowerCase() !== target.toLowerCase() &&
    pairText.includes(`${w}`) &&
    w.length > 2 &&
    /^[a-z]+$/.test(w),
);
await fake({ stt_text: 'banana' });
await page
  .getByRole('button', { name: /Say it|Read aloud|Try again/ })
  .first()
  .click();
check(
  'sound pair said wrong: feedback',
  await seen(page.getByText(/You sounded like|Almost!/), 20000),
  other,
);
await shot('t3-pairs-wrong');

check('no unexpected API errors', bad.length === 0, bad.join('; '));
check('no console errors', errors.length === 0, errors.join(' | '));
await browser.close();
process.exit(summary() ? 1 : 0);
