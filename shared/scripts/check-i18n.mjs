// Checks the interface translations of the web app (frontend/src) and the mobile app (mobile/src):
// every key the code uses exists in English and Vietnamese, and both files have the same keys
// (English also has a "_one" form where Vietnamese has none).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const repo = new URL('../../', import.meta.url).pathname;
const roots = ['frontend/src/', 'mobile/src/'];
const langs = {
  en: JSON.parse(readFileSync(new URL('../i18n/en.json', import.meta.url), 'utf8')),
  vi: JSON.parse(readFileSync(new URL('../i18n/vi.json', import.meta.url), 'utf8')),
};

const flatten = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
const PLURAL = /_(zero|one|two|few|many|other)$/;
const keys = Object.fromEntries(Object.entries(langs).map(([l, json]) => [l, new Set(flatten(json))]));
// A key as the code says it: plural forms count as the key itself.
const base = Object.fromEntries(
  Object.entries(keys).map(([l, set]) => [l, new Set([...set].map((k) => k.replace(PLURAL, '')))]),
);

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(jsx?|tsx?)$/.test(name) ? [path] : [];
  });
}

const problems = [];
const used = new Set();
const CALL = /\bt\(\s*(['`])([^'`]+)\1/g;
for (const file of roots.flatMap((r) => files(join(repo, r)))) {
  const text = readFileSync(file, 'utf8');
  for (const [, , key] of text.matchAll(CALL)) {
    const where = file.slice(repo.length);
    if (key.includes('${')) {
      // A computed key: its fixed part must name a group of keys.
      const prefix = key.slice(0, key.indexOf('${'));
      for (const l of Object.keys(langs)) {
        if (![...base[l]].some((k) => k.startsWith(prefix))) {
          problems.push(`${l}: nothing under "${prefix}" (${where})`);
        }
      }
      continue;
    }
    used.add(key);
    for (const l of Object.keys(langs)) {
      if (!base[l].has(key)) problems.push(`${l}: missing "${key}" (${where})`);
    }
  }
}

// Both languages say the same things.
for (const [a, b] of [
  ['en', 'vi'],
  ['vi', 'en'],
]) {
  for (const k of base[a]) if (!base[b].has(k)) problems.push(`${b}: missing "${k}" (in ${a}.json)`);
}
// Every plural has its "other" form, which i18next falls back to.
for (const [l, set] of Object.entries(keys)) {
  for (const k of set) {
    if (PLURAL.test(k) && !set.has(k.replace(PLURAL, '_other'))) {
      problems.push(`${l}: "${k}" has no _other form`);
    }
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} translation problem(s).`);
  process.exit(1);
}
// eslint-disable-next-line no-console -- the script reports to the terminal
console.log(`i18n: ${used.size} keys used, en and vi complete.`);
