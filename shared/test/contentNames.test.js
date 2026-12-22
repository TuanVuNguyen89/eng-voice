// Every topic and role-play the server offers has its words in both interface languages, and the
// English ones are the server's own (the names in topics.json / scenarios.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const topics = json('../../backend/app/content/topics.json');
const scenarios = json('../../backend/app/content/scenarios.json');
const en = json('../i18n/en.json');
const vi = json('../i18n/vi.json');

test('every topic has an English and a Vietnamese name', () => {
  for (const topic of topics) {
    assert.equal(en.topicNames[topic.id], topic.name, topic.id);
    assert.ok(vi.topicNames[topic.id], `vi: ${topic.id}`);
  }
});

test('every role-play has its name, roles and goals in both languages', () => {
  for (const s of scenarios) {
    assert.deepEqual(
      en.roleplay[s.id],
      { name: s.name, sao: s.sao_role, you: s.learner_role, goals: s.goals },
      s.id,
    );
    const v = vi.roleplay[s.id];
    assert.ok(v?.name && v.sao && v.you, `vi: ${s.id}`);
    assert.equal(v.goals.length, s.goals.length, `vi goals: ${s.id}`);
  }
});

test('no role-play has the name of a topic, in either language', () => {
  for (const lang of [en, vi]) {
    const topicNames = new Set(Object.values(lang.topicNames).map((n) => n.toLowerCase()));
    for (const [id, r] of Object.entries(lang.roleplay)) {
      assert.ok(!topicNames.has(r.name.toLowerCase()), `${id}: ${r.name}`);
    }
  }
});
