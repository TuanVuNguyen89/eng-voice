// 10. AI limits: a learner who used today's AI budget is told kindly (EN and VI), nothing is
// saved, and the notebook still works without the AI explanation.
import { open, check, summary, register, api, fake, sql, wait, seen } from './lib.mjs';

await fake({ fail_stt: false, fail_explain: false });

for (const lang of ['en', 'vi']) {
  const user = await register();
  const { browser, page, errors, shot } = await open({ user, prefs: { autoListen: false, uiLang: lang } });
  const L =
    lang === 'vi'
      ? {
          start: 'Bắt đầu trò chuyện',
          ready: 'Sao đã sẵn sàng',
          type: /^Gõ/,
          box: 'Gõ một câu tiếng Anh',
          send: 'Gửi',
          day: /Hôm nay bạn luyện nhiều lắm rồi/,
        }
      : {
          start: 'Start a conversation',
          ready: 'Sao is ready',
          type: 'Type',
          box: 'Type an English sentence',
          send: 'Send',
          day: /You've practised a lot today/,
        };
  await page.getByRole('button', { name: L.start }).click();
  await seen(page.getByText(L.ready), 20000);
  // spend today's whole budget
  sql(
    `insert into ai_usage (user_id, day, count) select id, (now() at time zone 'Asia/Ho_Chi_Minh')::date, 300 from users where username = '${user.username}'`,
  );
  await page.getByRole('button', { name: L.type }).first().click();
  await page.getByLabel(L.box).fill('I like football');
  await page.getByRole('button', { name: L.send }).click();
  check(`${lang}: daily limit message in Talk`, await seen(page.getByText(L.day), 10000));
  await shot(`t10-limit-${lang}`);
  const sessions = (await api(user, '/sessions')).body;
  check(
    `${lang}: the refused turn was not saved`,
    (sessions.sessions || sessions).length === 0,
    JSON.stringify(sessions).slice(0, 100),
  );
  const usage = sql(
    `select count from ai_usage join users on users.id = ai_usage.user_id where username = '${user.username}'`,
  );
  check(`${lang}: usage not counted past the limit`, usage === '300', usage);
  // notebook: the item is saved, without the AI explanation
  const add = await api(user, '/vocab', {
    method: 'POST',
    body: JSON.stringify({ kind: 'phrase', text: 'on my way' }),
  });
  check(
    `${lang}: notebook still saves over the limit`,
    add.status === 201 && !add.body.vi,
    JSON.stringify(add.body).slice(0, 120),
  );
  const explain = await api(user, `/vocab/${add.body.id}/explain`, { method: 'POST' });
  check(`${lang}: explain says which limit`, explain.status === 429, String(explain.status));
  check(`${lang}: no console errors`, errors.length === 0, errors.join(' | '));
  await browser.close();
}

// the burst limit: 30 AI calls a minute
{
  const user = await register();
  const s = (await api(user, '/sessions', { method: 'POST', body: JSON.stringify({ topic_id: 'daily' }) }))
    .body;
  const statuses = [];
  for (let i = 0; i < 32; i++) {
    const fd = new FormData();
    fd.append('text', `Sentence number ${i}`);
    const r = await fetch(`http://localhost:8080/api/sessions/${s.id}/turns`, {
      method: 'POST',
      headers: { Authorization: `Basic ${user.token}` },
      body: fd,
    });
    statuses.push(r.status);
    if (r.status === 429) {
      check('burst: X-Limit says minute', r.headers.get('x-limit') === 'minute', r.headers.get('x-limit'));
      break;
    }
  }
  check(
    'burst: the 31st call in a minute is refused',
    statuses.length === 31 && statuses.slice(0, 30).every((x) => x === 200),
    statuses.join(','),
  );
}
await wait(100);
process.exit(summary() ? 1 : 0);
