import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkItem, checkRelease, suggestedSubtasks, adfToText, detectCapabilities } from '../src/rules/matcher.js';
import { RULES, CAPABILITIES } from '../src/rules/rulebook.js';

const ids = (r) => r.findings.map((f) => f.ruleId).sort();
const gapsOf = (r, ruleId) => r.findings.find((f) => f.ruleId === ruleId).requirements.filter((q) => !q.covered).map((q) => q.id);

test('rule book is well formed', () => {
  const seen = new Set();
  for (const r of RULES) {
    assert.ok(!seen.has(r.id), `duplicate ${r.id}`); seen.add(r.id);
    assert.ok(['apple', 'google'].includes(r.store), r.id);
    assert.match(r.url, /^https:\/\/(developer\.apple\.com|support\.google\.com)\//, r.id);
    assert.ok(r.triggers.length && r.triggers.every((t) => CAPABILITIES[t]), `${r.id} has unknown trigger`);
    assert.ok(r.requirements.length, r.id);
    if (r.verified) assert.match(r.checked, /^\d{4}-\d{2}-\d{2}$/, r.id);
  }
});

test('Sign in with Google story: login services, deletion and demo account', () => {
  const r = checkItem({ key: 'MOB-1', summary: 'Sign in with Google',
    description: 'As a user I can create an account with my Google account so my recipes sync.' });
  assert.deepEqual(ids(r), ['apple-2.1-demo', 'apple-4.8', 'apple-5.1.1v', 'play-account-deletion', 'play-data-safety']);
  assert.equal(r.status, 'at-risk');
  assert.deepEqual(gapsOf(r, 'apple-4.8'), ['equiv-login']);
});

test('covered story is ready', () => {
  const r = checkItem({ key: 'MOB-2', summary: 'Sign in with Google and Sign in with Apple',
    description: 'Users can sign up. Account deletion in settings and a web page form to request deletion. Demo account for App Review. Update the Data safety form.' });
  assert.equal(r.status, 'ready');
  assert.equal(r.gapCount, 0);
});

test('AI recipe assistant: third-party AI consent and AI content reporting', () => {
  const r = checkItem({ key: 'MOB-3', summary: 'AI recipe assistant',
    description: 'User takes pantry photos and we send them to the OpenAI API to suggest recipes.' });
  const got = ids(r);
  for (const id of ['apple-5.1.2i-ai', 'apple-1.2-ai', 'play-ai-content', 'apple-5.1.1-purpose']) assert.ok(got.includes(id), id);
  assert.deepEqual(gapsOf(r, 'apple-5.1.2i-ai'), ['ai-disclose', 'ai-consent']);
});

test('Premium packs: IAP and restore; sub-tasks are de-duplicated', () => {
  const r = checkItem({ key: 'MOB-4', summary: 'Premium recipe packs', description: 'Unlock premium packs.' });
  assert.ok(ids(r).includes('apple-3.1.1') && ids(r).includes('play-billing'));
  const subs = suggestedSubtasks(r).map((s) => s.summary);
  assert.ok(subs.includes('Add a Restore Purchases option'));
  assert.equal(new Set(subs).size, subs.length);
});

test('sub-tasks covering a requirement close the gap', () => {
  const r = checkItem({ key: 'MOB-4', summary: 'Premium recipe packs', description: 'Unlock premium packs.',
    subtasks: [{ summary: 'StoreKit in-app purchase flow' }, { summary: 'Restore purchases button' }, { summary: 'Play Billing library' }] });
  assert.equal(r.status, 'ready');
});

test('shared deletion sub-task merges Apple and Google references', () => {
  const r = checkItem({ key: 'MOB-5', summary: 'User registration' });
  const del = suggestedSubtasks(r).find((s) => s.summary === 'Add in-app account deletion');
  assert.equal(del.refs.length, 2);
});

test('negations and unrelated items do not trigger', () => {
  assert.equal(checkItem({ key: 'MOB-6', summary: 'Fix crash on recipe list scroll' }).status, 'no-rules');
  assert.equal(detectCapabilities('Offline mode, no login required').length, 0);
});

test('ADF descriptions are read', () => {
  const adf = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Add a community forum' }] }] };
  assert.match(adfToText(adf), /community forum/);
  assert.ok(ids(checkItem({ key: 'MOB-7', summary: 'Community', description: adf })).includes('apple-1.2'));
});

test('store filter and release roll-up', () => {
  const r = checkItem({ key: 'MOB-8', summary: 'Sign in with Google' }, { stores: ['google'] });
  assert.ok(r.findings.every((f) => f.store === 'google'));
  const rel = checkRelease([{ key: 'A', summary: 'Sign in with Google' }, { key: 'B', summary: 'Fix typo' }]);
  assert.equal(rel.atRisk, 1); assert.equal(rel.untouched, 1); assert.ok(rel.gapCount > 0);
});
