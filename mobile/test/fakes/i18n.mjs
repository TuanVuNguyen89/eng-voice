// The app's i18n for tests: English strings from shared/i18n/en.json, with {{name}} filled in
// and plurals picked by count.
import { readFileSync } from 'node:fs';

const en = JSON.parse(readFileSync(new URL('../../../shared/i18n/en.json', import.meta.url), 'utf8'));
const find = (key) => key.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), en);

// With a count, English has a "_one" and an "_other" form.
const pick = (key, count) =>
  count === undefined ? find(key) : (find(`${key}_${count === 1 ? 'one' : 'other'}`) ?? find(key));

export default {
  exists: (key) => typeof find(key) === 'string',
  t: (key, values = {}) =>
    (pick(key, values.count) ?? key).replace(/\{\{(\w+)\}\}/g, (_, name) => String(values[name] ?? '')),
};
