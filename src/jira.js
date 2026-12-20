// Small helpers for reading Jira work items in the shape the matcher expects.

import api, { route } from '@forge/api';

export const ITEM_FIELDS = 'summary,description,labels,subtasks,comment,status,issuetype,project';

// Turn a Jira REST issue into the matcher's item shape.
export function toItem(issue) {
  const f = issue.fields;
  return {
    key: issue.key,
    summary: f.summary,
    description: f.description,
    labels: f.labels || [],
    subtasks: (f.subtasks || []).map((s) => ({ key: s.key, summary: s.fields.summary })),
    comments: (f.comment?.comments || []).map((c) => c.body),
  };
}

// who: 'user' (default) reads with the signed-in user's permissions; 'app' with the app's.
function requester(who) {
  return who === 'app' ? api.asApp() : api.asUser();
}

export async function getIssue(issueKey, who = 'user') {
  const res = await requester(who).requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=${ITEM_FIELDS}`,
    { headers: { Accept: 'application/json' } },
  );
  if (!res.ok) throw new Error(`Could not read ${issueKey} (${res.status})`);
  return res.json();
}

// All work items in a release (fix version), sub-tasks excluded.
export async function getReleaseIssues(versionId, who = 'user') {
  const issues = [];
  let nextPageToken;
  do {
    const res = await requester(who).requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jql: `fixVersion = ${Number(versionId)} AND issuetype not in subTaskIssueTypes() ORDER BY key ASC`,
        fields: ITEM_FIELDS.split(','),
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
