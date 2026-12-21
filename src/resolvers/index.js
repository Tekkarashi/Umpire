// Backend functions the issue panel and the release page call with invoke().
// Requests run asUser(), so people only see and change what Jira already lets them.

import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { checkItem, checkRelease, suggestedSubtasks } from '../rules/matcher.js';
import { privacyChanges } from '../rules/privacy.js';
import { getIssue, getReleaseIssues, getVersions, toItem } from '../jira.js';

const resolver = new Resolver();

// ---- Issue panel ----

resolver.define('check', async ({ context }) => {
  const issue = await getIssue(context.extension.issue.key);
  const result = checkItem(toItem(issue));
  return { ...result, subtasks: suggestedSubtasks(result) };
});

// Create one sub-task per missing requirement. Re-checks first so a stale panel
// cannot add duplicates.
resolver.define('addSubtasks', async ({ context }) => {
  const issueKey = context.extension.issue.key;
  const issue = await getIssue(issueKey);
  const todo = suggestedSubtasks(checkItem(toItem(issue)));
  if (!todo.length) return { created: [] };

  // Find the project's sub-task issue type.
  const typesRes = await api.asUser().requestJira(
    route`/rest/api/3/issuetype/project?projectId=${issue.fields.project.id}`,
    { headers: { Accept: 'application/json' } },
  );
  const types = typesRes.ok ? await typesRes.json() : [];
  const subtaskType = types.find((t) => t.subtask);
  if (!subtaskType) throw new Error('This project has no sub-task issue type.');

  const created = [];
  for (const s of todo) {
    const res = await api.asUser().requestJira(route`/rest/api/3/issue`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          project: { id: issue.fields.project.id },
          parent: { key: issueKey },
          issuetype: { id: subtaskType.id },
          summary: s.summary,
          labels: ['review-ready'],
          description: {
            type: 'doc', version: 1,
            content: [{ type: 'paragraph', content: [{ type: 'text', text: `Store review requirement: ${s.refs.join('; ')}. Added by Review Ready.` }] }],
          },
        },
      }),
    });
    if (!res.ok) throw new Error(`Could not create sub-task "${s.summary}" (${res.status})`);
    created.push((await res.json()).key);
  }
  return { created };
});

// ---- Release page ----

resolver.define('releases', async ({ context }) => {
  const versions = await getVersions(context.extension.project.key);
  // Unreleased first, newest first.
  return versions
    .filter((v) => !v.archived)
    .sort((a, b) => (a.released - b.released) || String(b.releaseDate || '').localeCompare(String(a.releaseDate || '')))
    .map((v) => ({ id: v.id, name: v.name, released: v.released, releaseDate: v.releaseDate || null }));
});

resolver.define('checkRelease', async ({ payload }) => {
  const issues = await getReleaseIssues(payload.versionId);
  const report = checkRelease(issues.map(toItem));
  report.privacy = privacyChanges(report);
  // Add what the table needs and keep the payload small.
  report.items = report.items.map((r, i) => ({
    key: r.key,
    summary: issues[i].fields.summary,
    status: issues[i].fields.status?.name,
    type: issues[i].fields.issuetype?.name,
    result: r.status,
    capabilities: r.capabilities.map((c) => c.label),
    gaps: suggestedSubtasks(r).map((s) => s.summary),
    stores: [...new Set(r.findings.filter((f) => f.status === 'gap').map((f) => f.store))],
  }));
  return report;
});

export const handler = resolver.getDefinitions();
