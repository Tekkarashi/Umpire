// Sample stories, so someone trying Umpire on an empty site can see every part of it
// in a minute. Created only when a person clicks "Add sample stories", as that person.

import api, { route } from '@forge/api';

export const SAMPLE_LABEL = 'umpire-sample';
export const SAMPLE_ID = 'umpire-sample';

export const SAMPLE_STORIES = [
  {
    summary: 'Sign in with Google',
    text: [
      'As a new user, I want to sign in with my Google account so my saved recipes sync across devices.',
      'Acceptance criteria: Google button on the welcome screen; profile name and avatar pulled from Google.',
    ],
  },
  {
    summary: 'AI recipe assistant',
    text: [
      'As a home cook, I want to take pantry photos and get recipe ideas from what I already have.',
      'We send the photos to the OpenAI API, which returns ingredients and three recipe suggestions.',
    ],
  },
  {
    summary: 'Premium recipe packs',
    text: [
      'Sell premium recipe packs (Italian, Vegan, Baking) for $2.99 each.',
      'Users buy a pack in the app and it unlocks on all their devices.',
    ],
  },
  {
    summary: 'Community recipe feed',
    text: ['Users post photos of their dishes to a public feed, and others can comment on them.'],
  },
  {
    summary: 'Dark mode for the recipe list',
    text: ['Follow the system setting and use dark colours on the recipe list and recipe pages.'],
  },
];

const doc = (paragraphs) => ({
  type: 'doc', version: 1,
  content: paragraphs.map((t) => ({ type: 'paragraph', content: [{ type: 'text', text: t }] })),
});

async function jira(path, method = 'GET', body) {
  const res = await api.asUser().requestJira(path, {
    method,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

// The work type to use for the stories: Story, then Task, then any standard type.
export function pickStoryType(types) {
  const standard = (types || []).filter((t) => !t.subtask && (t.hierarchyLevel ?? 0) === 0);
  return standard.find((t) => /^story$/i.test(t.name)) || standard.find((t) => /^task$/i.test(t.name)) || standard[0] || null;
}

// Returns { created: ['KEY-1', ...] }. The stories carry the SAMPLE_LABEL, and the project
// page lists them as "Sample stories" next to the releases, so no release is needed
// (creating one would need an extra permission).
export async function addSampleStories(project) {
  const types = await jira(route`/rest/api/3/issuetype/project?projectId=${project.id}`);
  const type = pickStoryType(types.ok ? types.data : []);
  if (!type) throw new Error('This project has no work type Umpire can use for stories.');

  const created = [];
  for (const s of SAMPLE_STORIES) {
    const fields = { project: { id: project.id }, issuetype: { id: type.id }, summary: s.summary, description: doc(s.text) };
    let res = await jira(route`/rest/api/3/issue`, 'POST', { fields: { ...fields, labels: [SAMPLE_LABEL] } });
    if (!res.ok && res.status === 400) {
      // Some projects keep labels off the create screen: create, then add the label.
      res = await jira(route`/rest/api/3/issue`, 'POST', { fields });
      if (res.ok) await jira(route`/rest/api/3/issue/${res.data.key}`, 'PUT', { update: { labels: [{ add: SAMPLE_LABEL }] } });
    }
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) throw new Error('You need permission to create work items in this project.');
      throw new Error(`Could not create "${s.summary}" (${res.status}).`);
    }
    created.push(res.data.key);
  }
  // Jira's search index lags a few seconds behind new work items; wait so the page shows all of them.
  for (let i = 0; i < 12; i++) {
    const found = await jira(route`/rest/api/3/search/jql`, 'POST', { jql: `key in (${created.join(',')}) AND labels = ${SAMPLE_LABEL}`, fields: ['summary'], maxResults: 10 });
    if (found.ok && found.data.issues?.length >= created.length) break;
    await new Promise((r) => setTimeout(r, 1000));
  }
  return { created };
}
