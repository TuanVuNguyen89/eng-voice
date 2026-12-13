// 10. AI limits and plans: a free learner who used today's AI budget is told kindly (EN and VI),
// nothing is saved, and the notebook still works without the AI explanation. Settings shows the
// plan and today's use; premium (set with python -m app.plans) has a bigger budget until it ends.
import { execSync } from 'node:child_process';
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
          day: /Bạn đã dùng hết lượt luyện AI miễn phí/,
        }
      : {
          start: 'Start a conversation',
          ready: 'Sao is ready',
          type: 'Type',
          box: 'Type an English sentence',
          send: 'Send',
          day: /You've used all of today's free AI practice/,
        };
  await page.getByRole('button', { name: L.start }).click();
  await seen(page.getByText(L.ready), 20000);
  // spend today's whole budget
  sql(
    `insert into ai_usage (user_id, day, count) select id, (now() at time zone 'Asia/Ho_Chi_Minh')::date, 60 from users where username = '${user.username}'`,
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
  check(`${lang}: usage not counted past the limit`, usage === '60', usage);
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
      headers: { Authorization: `Bearer ${user.token}` },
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
// plans
{
  const user = await register();
  const turn = async () => {
    const s = (await api(user, '/sessions', { method: 'POST', body: JSON.stringify({ topic_id: 'daily' }) }))
      .body;
    const fd = new FormData();
    fd.append('text', 'I like football');
    return fetch(`http://localhost:8080/api/sessions/${s.id}/turns`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${user.token}` },
      body: fd,
    });
  };
  let u = (await api(user, '/usage')).body;
  check(
    'plans: a new learner is on free, 60 a day',
    u.plan === 'free' && u.daily_limit === 60 && u.used_today === 0,
    JSON.stringify(u),
  );

  const { browser, page, errors, shot } = await open({ user, prefs: { autoListen: false, uiLang: 'vi' } });
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  const dlg = page.getByRole('dialog');
  check('plans: Settings shows the free plan', await seen(dlg.getByText('Miễn phí', { exact: true })));
  check("plans: Settings shows today's use", await seen(dlg.getByText('Hôm nay đã dùng 0/60 lượt AI')));
  const bar = dlg.getByRole('progressbar');
  check('plans: a meter for screen readers', (await bar.getAttribute('aria-valuemax')) === '60');
  await dlg.getByText('Gói của bạn').scrollIntoViewIfNeeded();
  await wait(400);
  await shot('t10-plan-free');

  // premium for 30 days, by the admin command
  const out = execSync(
    `docker compose -p ${process.env.E2E_COMPOSE_PROJECT || 'eng-voice'} exec -T backend python -m app.plans ${user.username} premium 30`,
  ).toString();
  check('plans: the admin command sets premium', /: premium until /.test(out), out.trim());
  u = (await api(user, '/usage')).body;
  const days = (new Date(u.plan_until) - Date.now()) / 86400000;
  check(
    'plans: premium, 300 a day, for 30 days',
    u.plan === 'premium' && u.daily_limit === 300 && days > 29.9 && days < 30.1,
    JSON.stringify(u),
  );
  sql(
    `insert into ai_usage (user_id, day, count) select id, (now() at time zone 'Asia/Ho_Chi_Minh')::date, 60 from users where username = '${user.username}'`,
  );
  check('plans: premium goes past the free budget', (await turn()).status === 200);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Cài đặt' }).click();
  check('plans: Settings shows premium', await seen(dlg.getByText(/^Premium · Đến /)));
  check('plans: and the new count', await seen(dlg.getByText('Hôm nay đã dùng 61/300 lượt AI')));
  await dlg.getByText('Gói của bạn').scrollIntoViewIfNeeded();
  await wait(400);
  await shot('t10-plan-premium');
  check('plans: no console errors', errors.length === 0, errors.join(' | '));
  await browser.close();

  // when premium ends, the free budget is back
  sql(`update users set plan_until = now() - interval '1 minute' where username = '${user.username}'`);
  const r = await turn();
  check(
    'plans: expired premium is free again',
    r.status === 429 && r.headers.get('x-plan') === 'free',
    `${r.status} ${r.headers.get('x-plan')}`,
  );
  u = (await api(user, '/usage')).body;
  check('plans: usage says free', u.plan === 'free' && u.plan_until === null, JSON.stringify(u));
}
await wait(100);
process.exit(summary() ? 1 : 0);
