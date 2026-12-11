// The app's i18n for tests: English strings from shared/i18n/en.json, with {{name}} filled in.
import { readFileSync } from 'node:fs';

const en = JSON.parse(readFileSync(new URL('../../../shared/i18n/en.json', import.meta.url), 'utf8'));
const find = (key) => key.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), en);

export default {
  exists: (key) => typeof find(key) === 'string',
  t: (key, values = {}) =>
    (find(key) ?? key).replace(/\{\{(\w+)\}\}/g, (_, name) => String(values[name] ?? '')),
};
