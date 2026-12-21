// Regression tests from real issues: each false alarm the first version raised on
// open-source app issue trackers (see eval/RESULTS.md) stays fixed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkItem, detectCapabilities, isBugReport, cleanText, suggestedSubtasks } from '../src/rules/matcher.js';

const caps = (text) => detectCapabilities(text).map((c) => c.id);

test('bot footers and AI-disclosure lines are not AI features', () => {
  assert.deepEqual(caps('Speed up unit tests.\n🤖 Generated with [Claude Code](https://claude.com/claude-code)'), []);
  assert.deepEqual(caps('Refactor the repository.\nAssisted by Codex:GPT-6'), []);
  assert.deepEqual(caps('Add auto-play.\nThis issue text and the referenced implementation were AI generated.'), []);
  assert.deepEqual(caps('Add an AI recipe assistant'), ['generativeAi']);
});

test('issue-template boilerplate and code do not count', () => {
  const template = '### Passkey Action\n- [ ] Creating new passkey (Registration)\n- [x] Signing in (Authentication)';
  assert.deepEqual(caps(template), []);
  assert.deepEqual(caps('Subscribe to receive notifications on status changes.'), []);
  assert.deepEqual(caps('Fix the flow in `subflows/post-login.yaml` and `LoginActivity.kt`'), []);
});

test('everyday words need context', () => {
  assert.deepEqual(caps('Limit episodes per podcast subscription; subscribe to any feed'), []);
  assert.deepEqual(caps('Add a health check endpoint for the sync service'), []);
  assert.deepEqual(caps('Render child components lazily'), []);
  assert.deepEqual(caps('Show an error message when the upload fails'), []);
  assert.deepEqual(caps('Unlock the vault with biometrics'), []);
  assert.deepEqual(caps('Move the file to a new storage location'), []);
  assert.deepEqual(caps('Add batch add and folder scanning'), []);
});

test('real feature wording still triggers', () => {
  assert.deepEqual(caps('Add Google sign-in'), ['thirdPartyLogin', 'accounts']);
  assert.deepEqual(caps('Add Login with Facebook'), ['thirdPartyLogin', 'accounts']);
  assert.deepEqual(caps('Add In-App-Purchases'), ['digitalPurchase']);
  assert.deepEqual(caps('Add premium subscription with RevenueCat IAP'), ['digitalPurchase', 'subscription']);
  assert.deepEqual(caps('Add location sharing to trusted contacts'), ['location']);
  assert.deepEqual(caps('Add chat between users'), ['ugc']);
  assert.deepEqual(caps('Add a kids mode for children under 13'), ['kids']);
  assert.deepEqual(caps('Show heart rate from the watch'), ['health']);
});

test('bug reports are skipped unless asked', () => {
  assert.ok(isBugReport({ type: 'Bug', summary: 'Sign in with Google' }));
  assert.ok(isBugReport({ summary: 'Login screen crashes on Android 14' }));
  assert.ok(isBugReport({ summary: 'Storage template not applied', description: '### The bug\nUpload image on mobile' }));
  assert.ok(isBugReport({ summary: 'Photos', labels: ['bug'] }));
  assert.ok(!isBugReport({ type: 'Story', summary: 'Sign in with Google' }));
  const bug = { key: 'B-1', type: 'Bug', summary: 'Sign in with Google button does nothing' };
  assert.equal(checkItem(bug).status, 'bug');
  assert.equal(checkItem(bug, { includeBugs: true }).status, 'at-risk');
});

test('"Not applicable" counts as planned and keeps the reason', () => {
  const item = { key: 'S-1', type: 'Story', summary: 'Premium recipe packs' };
  const before = suggestedSubtasks(checkItem(item)).map((s) => s.summary);
  assert.ok(before.includes('Add a Restore Purchases option'));
  const r = checkItem(item, { dismissed: { 'add a restore purchases option': { reason: 'Consumables only' } } });
  assert.ok(!suggestedSubtasks(r).some((s) => s.summary === 'Add a Restore Purchases option'));
  const req = r.findings.flatMap((f) => f.requirements).find((q) => q.text === 'Add a Restore Purchases option');
  assert.equal(req.notApplicable, 'Consumables only');
});

test('cleanText keeps prose and drops links and code', () => {
  const t = cleanText('Users can sign in with Google. See https://example.com/login and ```login()```');
  assert.match(t, /sign in with Google/);
  assert.doesNotMatch(t, /example\.com|login\(\)/);
});

test('feature-request templates are not bug reports', () => {
  const body = '**Is your feature request related to a problem?**\nThe preview is wrong.\n**Steps to reproduce**\n1. Open a track\n**Describe the ideal solution**\nLet users pick the start.';
  assert.ok(!isBugReport({ summary: 'Let users preview a saved track', description: body }));
  assert.ok(!isBugReport({ summary: 'Map freezes when zooming', labels: ['enhancement'] }));
  assert.ok(isBugReport({ type: 'Bug', summary: 'Map freezes', labels: ['enhancement'] }));
  assert.deepEqual(caps('Fix the resize helper.\nAI assistance: OpenAI Codex helped investigate and validate this report.'), []);
});
