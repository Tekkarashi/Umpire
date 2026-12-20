import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getStoreRequirements, explainRejection } from '../src/tools.js';

test('store requirements for a described feature', async () => {
  const r = await getStoreRequirements({ feature: 'Sign in with Google and an AI chat that sends photos to the OpenAI API' });
  const rules = r.rules.map((x) => x.rule);
  assert.ok(rules.includes('4.8 Login Services'));
  assert.ok(rules.some((x) => x.startsWith('5.1.2(i)')));
  assert.ok(r.subtasksToPlan.length > 3);
});

test('store filter and empty input', async () => {
  const r = await getStoreRequirements({ feature: 'user accounts', stores: 'Google Play' });
  assert.ok(r.rules.every((x) => x.store === 'Google Play'));
  assert.ok((await getStoreRequirements({})).error);
  assert.match((await getStoreRequirements({ feature: 'dark mode' })).note, /No store review rule/);
});

test('explain an Apple rejection by guideline number', async () => {
  const r = await explainRejection({ rejection: 'Guideline 5.1.1(v) - Data Collection and Storage. Your app supports account creation but does not include an option to initiate account deletion.' });
  assert.equal(r.matchedBy, 'rule number');
  assert.deepEqual(r.rules.map((x) => x.rule), ['5.1.1(v) Account Sign-In']);
});

test('explain 4.8 and a Google policy name', async () => {
  assert.deepEqual((await explainRejection({ rejection: 'Guideline 4.8 - Design - Login Services' })).rules.map((x) => x.rule), ['4.8 Login Services']);
  const g = await explainRejection({ rejection: 'Your app does not meet the Account deletion requirements.' });
  assert.ok(g.rules.some((x) => x.store === 'Google Play' && /Account deletion/.test(x.rule)));
});

test('unknown rejection', async () => {
  const r = await explainRejection({ rejection: 'Guideline 9.9.9 something' });
  assert.deepEqual(r.matched, []);
});
