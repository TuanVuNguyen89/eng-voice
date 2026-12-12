// Runs every numbered check in order (or the ones named: node run.mjs talk notebook) and
// exits non-zero if any failed. Needs the stack on E2E_APP and the fake AI on E2E_FAKE_AI.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { APP, FAKE } from './lib.mjs';

const reachable = (url) =>
  fetch(url).then(
    () => true,
    () => false,
  );
if (!(await reachable(`${FAKE}/log`))) {
  console.error(`The fake AI is not running on ${FAKE}. Start it with: npm run fake-ai`);
  process.exit(2);
}
if (!(await reachable(`${APP}/`))) {
  console.error(`The app is not reachable on ${APP}. See e2e/README.md to start the stack.`);
  process.exit(2);
}

const wanted = process.argv.slice(2);
const files = readdirSync(new URL('.', import.meta.url))
  .filter((f) => /^\d\d-.*\.mjs$/.test(f))
  .filter((f) => !wanted.length || wanted.some((w) => f.includes(w)))
  .sort();

const results = [];
for (const file of files) {
  console.log(`\n=== ${file}`);
  const r = spawnSync(process.execPath, [file], { stdio: 'inherit', cwd: new URL('.', import.meta.url) });
  results.push([file, r.status === 0]);
}
console.log('\n=== Summary');
for (const [file, ok] of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${file}`);
process.exit(results.every(([, ok]) => ok) ? 0 : 1);
