import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_STORIES, pickStoryType } from '../src/samples.js';
import { checkItem } from '../src/rules/matcher.js';

const check = (s) => checkItem({ key: 'S', summary: s.summary, description: s.text.join(' '), type: 'Story' });

test('sample stories show each kind of result', () => {
  const caps = Object.fromEntries(SAMPLE_STORIES.map((s) => [s.summary, check(s).capabilities.map((c) => c.id)]));
  assert.deepEqual(caps['Sign in with Google'].sort(), ['accounts', 'thirdPartyLogin']);
  assert.ok(caps['AI recipe assistant'].includes('thirdPartyAiData'));
  assert.deepEqual(caps['Premium recipe packs'], ['digitalPurchase']);
  assert.deepEqual(caps['Community recipe feed'], ['ugc']);
  assert.equal(check(SAMPLE_STORIES.at(-1)).status, 'no-rules');
});

test('sample stories use Story, then Task, then any standard type', () => {
  const sub = { id: '1', name: 'Subtask', subtask: true, hierarchyLevel: -1 };
  const epic = { id: '2', name: 'Epic', subtask: false, hierarchyLevel: 1 };
  const task = { id: '3', name: 'Task', subtask: false, hierarchyLevel: 0 };
  const story = { id: '4', name: 'Story', subtask: false, hierarchyLevel: 0 };
  const bug = { id: '5', name: 'Bug', subtask: false, hierarchyLevel: 0 };
  assert.equal(pickStoryType([sub, epic, task, story]).id, '4');
  assert.equal(pickStoryType([sub, epic, bug, task]).id, '3');
  assert.equal(pickStoryType([sub, epic, bug]).id, '5');
  assert.equal(pickStoryType([sub, epic]), null);
});
