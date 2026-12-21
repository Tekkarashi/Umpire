import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkRelease } from '../src/rules/matcher.js';
import { CAPABILITIES } from '../src/rules/rulebook.js';
import {
  PRIVACY_MAP, PRIVACY_FORMS, APPLE_DATA_TYPES, GOOGLE_DATA_TYPES, privacyChanges,
} from '../src/rules/privacy.js';

const types = (list) => list.map((e) => e.dataType);

test('privacy map uses real capability ids and the stores\' exact data type names', () => {
  for (const [capId, stores] of Object.entries(PRIVACY_MAP)) {
    assert.ok(CAPABILITIES[capId], `unknown capability ${capId}`);
    for (const e of stores.apple || []) assert.ok(APPLE_DATA_TYPES.includes(e.dataType), `Apple: ${e.dataType}`);
    for (const e of stores.google || []) assert.ok(GOOGLE_DATA_TYPES.includes(e.dataType), `Google: ${e.dataType}`);
  }
  for (const form of Object.values(PRIVACY_FORMS)) assert.match(form.url, /^https:\/\//);
});

test('accounts and location release', () => {
  const report = checkRelease([
    { key: 'APP-1', summary: 'Users can sign in with an email account and share their location with friends' },
  ]);
  const p = privacyChanges(report);
  assert.deepEqual(types(p.apple).sort(), ['Email Address', 'Precise Location', 'User ID']);
  assert.deepEqual(types(p.google).sort(), ['Email address', 'Precise location', 'User IDs']);
  assert.ok(p.apple.every((e) => e.because.every((b) => b.startsWith('APP-1 ('))));
});

test('same data type from several work items is listed once with every reason', () => {
  const report = checkRelease([
    { key: 'APP-1', summary: 'Sign in with Google' },
    { key: 'APP-2', summary: 'User registration with email and password' },
  ]);
  const p = privacyChanges(report);
  const email = p.apple.filter((e) => e.dataType === 'Email Address');
  assert.equal(email.length, 1);
  assert.ok(email[0].because.some((b) => b.startsWith('APP-1')));
  assert.ok(email[0].because.some((b) => b.startsWith('APP-2')));
  // Shared sentences are not repeated.
  assert.equal(email[0].note.split('Usually linked to the user\'s identity.').length, 2);
});

test('AI photo feature declares photos and the third-party sharing', () => {
  const report = checkRelease([
    { key: 'APP-3', summary: 'AI recipe assistant: users take pantry photos with the camera and we send them to the OpenAI API' },
  ]);
  const p = privacyChanges(report);
  assert.ok(types(p.apple).includes('Photos or Videos'));
  assert.ok(types(p.google).includes('Photos'));
  assert.ok(p.apple.some((e) => /third-party AI/.test(e.note)));
  // One entry per work item, features grouped, acronyms kept.
  const content = p.apple.find((e) => e.dataType === 'Other User Content');
  assert.equal(content.because.length, 1);
  assert.match(content.because[0], /^APP-3 \(.*AI-generated content/);
});

test('release with no data features, and no report at all', () => {
  const p = privacyChanges(checkRelease([{ key: 'APP-4', summary: 'Fix typo on Contact Us page' }]));
  assert.deepEqual(p, { apple: [], google: [] });
  assert.deepEqual(privacyChanges(undefined), { apple: [], google: [] });
});
