import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blockingReasons, message } from '../src/validator.js';

const issue = (summary, subtasks = [], description = '') => ({
  key: 'MOBL-1',
  fields: { summary, description, labels: [], comment: { comments: [] },
    subtasks: subtasks.map(([key, s, cat]) => ({ key, fields: { summary: s, status: { statusCategory: { key: cat } } } })) },
});

test('blocks when gaps are not planned', () => {
  const r = blockingReasons(issue('Premium recipe packs'));
  assert.ok(r.gaps.length >= 2);
  assert.match(message('MOBL-1', r), /isn't ready for the store/);
});

test('blocks when store sub-tasks exist but are open', () => {
  const r = blockingReasons(issue('Premium recipe packs', [
    ['S-1', 'Sell digital content through In-App Purchase', 'new'],
    ['S-2', 'Add a Restore Purchases option', 'done'],
    ['S-3', 'Sell digital content through Google Play Billing', 'indeterminate'],
  ]));
  assert.equal(r.gaps.length, 0);
  assert.deepEqual(r.open, ['S-1 Sell digital content through In-App Purchase', 'S-3 Sell digital content through Google Play Billing']);
});

test('passes when everything is planned and done, or nothing applies', () => {
  const done = blockingReasons(issue('Premium recipe packs', [
    ['S-1', 'Sell digital content through In-App Purchase', 'done'],
    ['S-2', 'Add a Restore Purchases option', 'done'],
    ['S-3', 'Sell digital content through Google Play Billing', 'done'],
  ]));
  assert.deepEqual(done, { gaps: [], open: [] });
  assert.deepEqual(blockingReasons(issue('Fix typo on Contact Us page')), { gaps: [], open: [] });
});

test('verdict: planned until Umpire sub-tasks are done, then ready', async () => {
  const { verdict } = await import('../src/validator.js');
  assert.equal(verdict({ status: 'ready' }, ['MOBL-60 Add a restore purchases option']), 'planned');
  assert.equal(verdict({ status: 'ready' }, []), 'ready');
  assert.equal(verdict({ status: 'at-risk' }, ['MOBL-60 x']), 'at-risk');
  assert.equal(verdict({ status: 'bug' }, []), 'bug');
});
