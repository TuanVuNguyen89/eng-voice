import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ICONS } from '../icons.js';
import { scenarioStyle, TOPIC_GROUPS, topicStyle } from '../topicStyle.js';

const topics = JSON.parse(
  readFileSync(new URL('../../backend/app/content/topics.json', import.meta.url), 'utf8'),
);
const scenarios = JSON.parse(
  readFileSync(new URL('../../backend/app/content/scenarios.json', import.meta.url), 'utf8'),
);
const ids = (data) => (Array.isArray(data) ? data : Object.values(data).flat()).map((x) => x.id ?? x);

test('every topic of the server has an icon that exists and a group', () => {
  for (const id of ids(topics)) {
    const style = topicStyle(id);
    assert.ok(ICONS[style.icon], `${id}: no icon "${style.icon}"`);
    assert.ok(TOPIC_GROUPS.includes(style.group), `${id}: group ${style.group}`);
  }
});

test('every role-play of the server has an icon that exists', () => {
  for (const id of ids(scenarios)) assert.ok(ICONS[scenarioStyle(id).icon], `${id}: no icon`);
});
