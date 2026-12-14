// 15. Admin API (for the Admin Hub console): only its bearer token gets in; the numbers count a
// learner's practice; giving premium, signing a learner out everywhere and handling feedback
// work and are written to the audit log; nothing a learner said or typed is ever sent.
// Skipped when the stack has no ADMIN_API_TOKEN (see README).
import { execSync } from 'node:child_process';
import { check, summary, register, api, sql, APP } from './lib.mjs';

const project = process.env.E2E_COMPOSE_PROJECT || 'eng-voice';
const TOKEN = execSync(`docker compose -p ${project} exec -T backend printenv ADMIN_API_TOKEN || true`, {
  cwd: new URL('..', import.meta.url),
})
  .toString()
  .trim();
if (TOKEN.length < 32) {
  console.log('SKIP  admin API: the stack has no ADMIN_API_TOKEN (see README)');
  process.exit(0);
}

const admin = async (path, init = {}, token = TOKEN) => {
  const r = await fetch(`${APP}/api/admin${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  return { status: r.status, body: await r.json().catch(() => null) };
};

// the token
check('no token: 401', (await fetch(`${APP}/api/admin/overview`)).status === 401);
check('wrong token: 401', (await admin('/overview', {}, 'x'.repeat(40))).status === 401);
const learner = (await register()).token;
check(
  "a learner's own token: 401",
  (await fetch(`${APP}/api/admin/overview`, { headers: { Authorization: `Bearer ${learner}` } })).status ===
    401,
);

// a learner who practises and sends feedback
const SECRET = 'mysecretadminsentence';
const user = await register();
const uid = sql(`select id from users where username = '${user.username}'`);
const s = (await api(user, '/sessions', { method: 'POST', body: JSON.stringify({ topic_id: 'daily' }) }))
  .body;
for (let i = 0; i < 2; i++) {
  const fd = new FormData();
  fd.append('text', `I like ${SECRET} number ${i}`);
  await fetch(`${APP}/api/sessions/${s.id}/turns`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${user.token}` },
    body: fd,
  });
}
await api(user, '/feedback', {
  method: 'POST',
  body: JSON.stringify({ kind: 'idea', message: 'More topics please' }),
});

const overview = await admin('/overview');
check('overview answers', overview.status === 200, overview.status);
check(
  'overview counts today',
  overview.body.users.active_today >= 1 && overview.body.practice.turns_today >= 2,
);
check('a 30-day series', overview.body.series.length === 30 && overview.body.series.at(-1).turns >= 2);
check(
  'topics by name',
  overview.body.topics.some((t) => t.name === 'Daily routine'),
);

const list = await admin(`/users?q=${user.username}`);
check(
  'search finds the learner',
  list.body.total === 1 && list.body.items[0].id === uid,
  JSON.stringify(list.body),
);
const row = list.body.items[0];
check(
  'their turns and AI use',
  row.turns === 2 && row.ai_today >= 2 && row.plan === 'free',
  JSON.stringify(row),
);
check('a % in the search is not a wildcard', (await admin('/users?q=%25')).body.total === 0);

const detail = await admin(`/users/${uid}`);
check('learner detail', detail.status === 200 && detail.body.topics[0]?.turns === 2);
check('their devices', detail.body.devices.length === 1);
check('their feedback', detail.body.feedback[0]?.message === 'More topics please');
check('no such learner: 404', (await admin('/users/00000000-0000-0000-0000-000000000000')).status === 404);

// nothing the learner said leaves through the admin API
const everything = JSON.stringify([overview.body, list.body, detail.body, (await admin('/system')).body]);
check('no learner speech in admin answers', !everything.includes(SECRET));
check('no token hashes in admin answers', !everything.includes('token_hash') && !everything.includes('sao_'));

// give premium, then back to free
check(
  'a reason is required',
  (await admin(`/users/${uid}/plan`, { method: 'POST', body: JSON.stringify({ plan: 'premium' }) }))
    .status === 422,
);
const given = await admin(`/users/${uid}/plan`, {
  method: 'POST',
  body: JSON.stringify({ plan: 'premium', days: 30, reason: 'e2e gift' }),
});
check(
  'premium for 30 days',
  given.body.plan === 'premium' && given.body.daily_limit === 300,
  JSON.stringify(given.body),
);
check('the learner sees premium', (await api(user, '/usage')).body.plan === 'premium');
await admin(`/users/${uid}/plan`, {
  method: 'POST',
  body: JSON.stringify({ plan: 'free', reason: 'e2e back' }),
});
check('back to free', (await api(user, '/usage')).body.plan === 'free');

// sign the learner out everywhere
const out = await admin(`/users/${uid}/sign-out`, {
  method: 'POST',
  body: JSON.stringify({ reason: 'lost phone' }),
});
check('signed out everywhere', out.body?.ended === 1, JSON.stringify(out.body));
check("the learner's token stops working", (await api(user, '/auth/me')).status === 401);

// feedback handled
const fb = (await admin('/feedback?kind=idea&status=new')).body.items.find((f) => f.user_id === uid);
check('feedback is listed as new', fb?.message === 'More topics please');
const done = await admin(`/feedback/${fb.id}`, {
  method: 'PATCH',
  body: JSON.stringify({ status: 'done', note: 'planned' }),
});
check(
  'feedback marked done',
  done.body.status === 'done' && done.body.admin_note === 'planned' && done.body.handled_at,
);
check(
  'the done filter finds it',
  (await admin('/feedback?status=done')).body.items.some((f) => f.id === fb.id),
);

// the audit log
const log = (await admin('/audit')).body.items.filter((a) => a.user_id === uid).map((a) => a.action);
check(
  'every change is in the audit log',
  ['feedback', 'sign_out', 'plan', 'plan'].every((a, i) => log[i] === a),
  log,
);
const reasons = sql(
  `select string_agg(reason, '|' order by created_at) from admin_actions where user_id = '${uid}'`,
);
check('with their reasons', reasons.startsWith('e2e gift|e2e back|lost phone'), reasons);

summary();
