// Small helpers for reading Jira work items in the shape the matcher expects.

import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { adfToText } from './rules/matcher.js';

export const ITEM_FIELDS = 'summary,description,labels,subtasks,comment,status,issuetype,project';

// Requirements someone marked "Not applicable" (with the reason) live on the work item
// itself, as an entity property, so Jira's edit permission applies.
export const NA_PROPERTY = 'umpire-not-applicable';
export const ALL_STORES = ['apple', 'google'];

// Turn a Jira REST issue into the matcher's item shape.
export function toItem(issue) {
  const f = issue.fields;
  return {
    key: issue.key,
    summary: f.summary,
    description: f.description,
    type: f.issuetype?.name,
    labels: f.labels || [],
    subtasks: (f.subtasks || []).map((s) => ({ key: s.key, summary: s.fields.summary })),
    // Umpire's own audit comments ("Umpire: marked ... as not applicable") are not evidence.
    comments: (f.comment?.comments || []).map((c) => c.body).filter((b) => !/^\s*Umpire:/.test(adfToText(b))),
  };
}

// { 'add in-app account deletion': { reason } } from an issue read with properties.
export function notApplicableOf(issue) {
  const v = issue?.properties?.[NA_PROPERTY];
  return v && typeof v === 'object' ? v : {};
}

// who: 'user' (default) reads with the signed-in user's permissions; 'app' with the app's.
function requester(who) {
  return who === 'app' ? api.asApp() : api.asUser();
}

export async function getIssue(issueKey, who = 'user') {
  const res = await requester(who).requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=${ITEM_FIELDS}&properties=${NA_PROPERTY}`,
    { headers: { Accept: 'application/json' } },
  );
  if (!res.ok) throw new Error(`Could not read ${issueKey} (${res.status})`);
  return res.json();
}

// All work items in a release (fix version), sub-tasks excluded. Pass { jql } instead of
// a version id for another set, such as the sample stories.
export async function getReleaseIssues(versionId, who = 'user', jql = null) {
  const issues = [];
  let nextPageToken;
  do {
    const res = await requester(who).requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jql: jql || `fixVersion = ${Number(versionId)} AND issuetype not in subTaskIssueTypes() ORDER BY key ASC`,
        fields: ITEM_FIELDS.split(','),
        properties: [NA_PROPERTY],
        maxResults: 100,
        ...(nextPageToken ? { nextPageToken } : {}),
      }),
    });
    if (!res.ok) throw new Error(`Could not search the release (${res.status})`);
    const page = await res.json();
    issues.push(...page.issues);
    nextPageToken = page.nextPageToken;
  } while (nextPageToken && issues.length < 500);
  return issues;
}

export async function getVersions(projectKey) {
  const res = await api.asUser().requestJira(route`/rest/api/3/project/${projectKey}/versions`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Could not read releases for ${projectKey} (${res.status})`);
  return res.json();
}

// Which stores a project ships to. Defaults to both. Kept in Forge storage under the
// project id (no personal data); only project admins can change it.
const storesKey = (projectKey) => `stores:${String(projectKey).toUpperCase()}`;

export async function getStores(projectKey) {
  if (!projectKey) return ALL_STORES;
  const stores = await kvs.get(storesKey(projectKey)).catch(() => null);
  return Array.isArray(stores) && stores.length ? ALL_STORES.filter((x) => stores.includes(x)) : ALL_STORES;
}

export async function setStores(projectKey, stores) {
  const clean = ALL_STORES.filter((x) => stores.includes(x));
  if (!clean.length) throw new Error('Pick at least one store.');
  const res = await api.asUser().requestJira(
    route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=ADMINISTER_PROJECTS`,
    { headers: { Accept: 'application/json' } },
  );
  const allowed = res.ok && (await res.json())?.permissions?.ADMINISTER_PROJECTS?.havePermission;
  if (!allowed) throw new Error('Only a project admin can change which stores this project checks.');
  await kvs.set(storesKey(projectKey), clean);
  return clean;
}

// Save the work item's "Not applicable" list, and leave a comment as the person
// so the team can see who decided and why.
export async function saveNotApplicable(issueKey, value, comment) {
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/properties/${NA_PROPERTY}`, {
    method: 'PUT',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  });
  if (res.status === 403 || res.status === 401) throw new Error('You need permission to edit this work item.');
  if (!res.ok) throw new Error(`Could not save (${res.status})`);
  await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: comment }] }] } }),
  });
}
