// Backend functions the issue panel calls with invoke().
// Requests run asUser(), so people only see and change what Jira already lets them.

import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { checkItem, suggestedSubtasks } from '../rules/matcher.js';

const resolver = new Resolver();

// Load the work item with the fields the matcher reads.
async function loadItem(issueKey) {
  const res = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,description,labels,subtasks,comment,project,issuetype`,
    { headers: { Accept: 'application/json' } },
  );
  if (!res.ok) throw new Error(`Could not read ${issueKey} (${res.status})`);
  const issue = await res.json();
  const f = issue.fields;
  return {
    issue,
    item: {
      key: issue.key,
      summary: f.summary,
      description: f.description,
      labels: f.labels || [],
      subtasks: (f.subtasks || []).map((s) => ({ key: s.key, summary: s.fields.summary })),
      comments: (f.comment?.comments || []).map((c) => c.body),
    },
  };
}

resolver.define('check', async ({ context }) => {
  const issueKey = context.extension.issue.key;
  const { item } = await loadItem(issueKey);
  const result = checkItem(item);
  return { ...result, subtasks: suggestedSubtasks(result) };
});

// Create one sub-task per missing requirement. Re-checks first so a stale panel
// cannot add duplicates.
resolver.define('addSubtasks', async ({ context }) => {
  const issueKey = context.extension.issue.key;
  const { issue, item } = await loadItem(issueKey);
  const todo = suggestedSubtasks(checkItem(item));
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

export const handler = resolver.getDefinitions();
