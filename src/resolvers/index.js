// Backend functions the issue panel and the project page call with invoke().
// Requests run asUser(), so people only see and change what Jira already lets them.

import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { checkItem, checkRelease, suggestedSubtasks, requirementKey, itemText, cleanText } from '../rules/matcher.js';
import { hintsFor } from '../rules/hints.js';
import { privacyChanges } from '../rules/privacy.js';
import { RULES, CAPABILITIES } from '../rules/rulebook.js';
import {
  getIssue, getReleaseIssues, getVersions, toItem, notApplicableOf, getStores, setStores, saveNotApplicable,
} from '../jira.js';
import { blockingReasons, verdict } from '../validator.js';
import { addSampleStories, SAMPLE_ID, SAMPLE_LABEL } from '../samples.js';

const resolver = new Resolver();

// ---- Issue panel ----

async function checkIssue(issueKey, includeBugs = false) {
  const issue = await getIssue(issueKey);
  const stores = await getStores(issue.fields.project?.key);
  const result = checkItem(toItem(issue), { stores, dismissed: notApplicableOf(issue), includeBugs });
  return { issue, stores, result };
}

resolver.define('check', async ({ context, payload }) => {
  const { issue, stores, result } = await checkIssue(context.extension.issue.key, Boolean(payload?.includeBugs));
  const { open } = blockingReasons(issue, stores);
  const hints = result.status === 'bug' ? [] : hintsFor(cleanText(itemText(toItem(issue))), result.capabilities.map((c) => c.id));
  return { ...result, status: verdict(result, open), openSubtasks: open, stores, hints, subtasks: suggestedSubtasks(result) };
});

// Mark one requirement "Not applicable" (with a reason), or undo that.
// Stored on the work item, so the panel, the release page, the gate and the AI tools all respect it.
resolver.define('setNotApplicable', async ({ context, payload }) => {
  const issueKey = context.extension.issue.key;
  const text = String(payload?.requirement || '').trim();
  const known = RULES.some((r) => r.requirements.some((q) => requirementKey(q.text) === requirementKey(text)));
  if (!known) throw new Error('Unknown requirement.');
  const issue = await getIssue(issueKey);
  const current = { ...notApplicableOf(issue) };
  if (payload?.undo) {
    delete current[requirementKey(text)];
    await saveNotApplicable(issueKey, current, `Umpire: "${text}" is back on the list of things to plan.`);
  } else {
    const reason = String(payload?.reason || '').trim().slice(0, 300);
    if (!reason) throw new Error('Say why it does not apply, so the team can see the decision.');
    current[requirementKey(text)] = { reason, at: new Date().toISOString().slice(0, 10) };
    await saveNotApplicable(issueKey, current, `Umpire: marked "${text}" as not applicable. Reason: ${reason}`);
  }
  return { ok: true };
});

// Create one sub-task per missing requirement. Re-checks first so a stale panel
// cannot add duplicates.
resolver.define('addSubtasks', async ({ context }) => {
  const issueKey = context.extension.issue.key;
  const { issue, result } = await checkIssue(issueKey);
  const todo = suggestedSubtasks(result);
  if (!todo.length) return { created: [] };

  // Find the project's sub-task issue type.
  const typesRes = await api.asUser().requestJira(
    route`/rest/api/3/issuetype/project?projectId=${issue.fields.project.id}`,
    { headers: { Accept: 'application/json' } },
  );
  const types = typesRes.ok ? await typesRes.json() : [];
  const subtaskType = types.find((t) => t.subtask);
  if (!subtaskType) throw new Error('This project has no sub-task work type.');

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
          labels: ['umpire'],
          description: {
            type: 'doc', version: 1,
            content: [{ type: 'paragraph', content: [{ type: 'text', text: `Store review requirement: ${s.refs.join('; ')}. Added by Umpire.` }] }],
          },
        },
      }),
    });
    if (!res.ok) throw new Error(`Could not create sub-task "${s.summary}" (${res.status})`);
    created.push((await res.json()).key);
  }
  return { created };
});

// ---- Project page ----

resolver.define('releases', async ({ context }) => {
  const projectKey = context.extension.project.key;
  const [versions, stores] = await Promise.all([getVersions(projectKey), getStores(projectKey)]);
  // Unreleased first, newest first.
  const list = versions
    .filter((v) => !v.archived)
    .sort((a, b) => (a.released - b.released) || String(b.releaseDate || '').localeCompare(String(a.releaseDate || '')))
    .map((v) => ({ id: v.id, name: v.name, released: v.released, releaseDate: v.releaseDate || null }));
  // Sample stories (from "Add sample stories") show as their own entry, after real releases.
  const sample = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ jql: sampleJql(projectKey), fields: ['summary'], maxResults: 1 }),
  });
  if (sample.ok && (await sample.json()).issues?.length) list.push({ id: SAMPLE_ID, name: 'Sample stories', released: false, releaseDate: null });
  return { versions: list, stores };
});

// Sample stories for an empty project, so Umpire can be tried in a minute.
resolver.define('addSamples', async ({ context }) => addSampleStories(context.extension.project));

const sampleJql = (projectKey) => `project = "${projectKey}" AND labels = ${SAMPLE_LABEL} AND issuetype not in subTaskIssueTypes() ORDER BY key ASC`;

resolver.define('checkRelease', async ({ context, payload }) => {
  const projectKey = context.extension.project.key;
  const [issues, stores] = await Promise.all([
    payload.versionId === SAMPLE_ID ? getReleaseIssues(null, 'user', sampleJql(projectKey)) : getReleaseIssues(payload.versionId),
    getStores(projectKey),
  ]);
  const dismissedByKey = Object.fromEntries(issues.map((i) => [i.key, notApplicableOf(i)]));
  const report = checkRelease(issues.map(toItem), { stores, dismissedByKey });
  report.privacy = privacyChanges(report);
  for (const s of ['apple', 'google']) if (!stores.includes(s)) report.privacy[s] = null;
  // Same verdict as the sidebar and the gate: "planned" while Umpire's sub-tasks are open.
  const open = issues.map((issue) => blockingReasons(issue, stores).open.map((o) => o.split(' ')[0]));
  report.planned = report.items.filter((r, i) => verdict(r, open[i]) === 'planned').length;
  report.ready -= report.planned;
  // Add what the table needs and keep the payload small.
  report.items = report.items.map((r, i) => ({
    key: r.key,
    summary: issues[i].fields.summary,
    status: issues[i].fields.status?.name,
    type: issues[i].fields.issuetype?.name,
    result: verdict(r, open[i]),
    toFinish: open[i],
    capabilities: r.capabilities.map((c) => c.label),
    gaps: suggestedSubtasks(r).map((s) => s.summary),
    notApplicable: r.findings.flatMap((f) => f.requirements.filter((q) => q.notApplicable).map((q) => q.text)),
    stores: [...new Set(r.findings.filter((f) => f.status === 'gap').map((f) => f.store))],
  }));
  return report;
});

resolver.define('setStores', async ({ context, payload }) => ({
  stores: await setStores(context.extension.project.key, payload?.stores || []),
}));

// "Try a feature": check a description without creating a work item.
resolver.define('tryFeature', async ({ context, payload }) => {
  const text = String(payload?.text || '').trim().slice(0, 4000);
  if (!text) return null;
  const stores = await getStores(context.extension.project?.key);
  const [summary, ...rest] = text.split('\n');
  const result = checkItem({ key: 'try', summary, description: rest.join('\n') }, { stores, includeBugs: true });
  return { ...result, hints: hintsFor(text, result.capabilities.map((c) => c.id)), subtasks: suggestedSubtasks(result) };
});

// "Rules we track": the whole rule book, so people can see what is and isn't covered.
resolver.define('rules', async () => RULES.map((r) => ({
  id: r.id, store: r.store, section: r.section, url: r.url, summary: r.summary, checked: r.checked || null,
  triggers: r.triggers.map((t) => CAPABILITIES[t].label),
  requirements: r.requirements.map((q) => q.text),
})));

export const handler = resolver.getDefinitions();
