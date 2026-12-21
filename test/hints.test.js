import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HINTS, hintsFor } from '../src/rules/hints.js';
import { checkItem } from '../src/rules/matcher.js';

const ids = (text, found = []) => hintsFor(text, found).map((h) => h.id);

test('vague ideas get a question instead of a dead end', () => {
  assert.equal(checkItem({ key: 'T', summary: 'Make it AI native' }).status, 'no-rules');
  assert.deepEqual(ids('Make it AI native'), ['ai']);
  assert.equal(checkItem({ key: 'T', summary: 'Enable user data storage' }).status, 'no-rules');
  assert.deepEqual(ids('Enable user data storage'), ['data']);
  assert.deepEqual(ids('Monetize the app'), ['money']);
});

test('no hint for a topic a rule already covers', () => {
  assert.deepEqual(ids('AI assistant using the OpenAI API', ['generativeAi']), []);
  assert.deepEqual(ids('Improve recipe list scrolling'), []);
});

test('every hint example is specific enough to trigger a rule', () => {
  for (const h of HINTS) {
    const r = checkItem({ key: 'T', summary: h.example });
    assert.notEqual(r.status, 'no-rules', `${h.id}: "${h.example}" triggers nothing`);
    assert.ok(!h.unless.length || r.capabilities.some((c) => h.unless.includes(c.id)), `${h.id}: example misses its topic`);
  }
});
