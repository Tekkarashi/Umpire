// Umpire tools for AI assistants.
// Exposed to Rovo agents and to outside MCP clients (Claude, ChatGPT, Cursor) through
// the Atlassian MCP server, using the rovo:mcp module. Each handler receives
// (payload, context): payload holds the action's inputs by name.
// Jira is always read as the person asking, so the assistant can only see what they can.

import { checkItem, checkRelease, suggestedSubtasks } from './rules/matcher.js';
import { RULES, CAPABILITIES } from './rules/rulebook.js';
import { getIssue, getReleaseIssues, getVersions, toItem, notApplicableOf, getStores } from './jira.js';
import { blockingReasons, verdict } from './validator.js';
import { privacyChanges, PRIVACY_FORMS } from './rules/privacy.js';

const NOTE = 'Rule summaries are Umpire\'s own wording. The store\'s text at each url is what counts. Only use the urls given here.';
const storeName = (s) => (s === 'apple' ? 'App Store' : 'Google Play');
const STATUS_TEXT = {
  'at-risk': 'Review risk', planned: 'Planned, store sub-tasks not done yet', ready: 'Review ready', 'no-rules': 'No store rules triggered',
  bug: 'Bug report: Umpire checks new and changed features, so no store rules were applied',
};

function parseStores(value) {
  const v = String(value || '').toLowerCase();
  const stores = [];
  if (!v || /apple|ios|app store|both|all/.test(v)) stores.push('apple');
  if (!v || /google|android|play|both|all/.test(v)) stores.push('google');
  return stores.length ? stores : ['apple', 'google'];
}

function findingView(f) {
  return {
    store: storeName(f.store),
    rule: f.section,
    url: f.url,
    summary: f.summary,
    triggeredBy: f.triggeredBy.map((t) => `${t.label} ("${t.evidence}")`),
    planned: f.requirements.filter((r) => r.covered && !r.notApplicable).map((r) => r.text),
    markedNotApplicable: f.requirements.filter((r) => r.notApplicable).map((r) => `${r.text} (reason: ${r.notApplicable})`),
    missing: f.requirements.filter((r) => !r.covered).map((r) => r.text),
    wordingCheckedOn: f.verified ? (RULES.find((r) => r.id === f.ruleId)?.checked || null) : null,
  };
}

// 1. What store rules does a planned feature trigger? Works without Jira.
export async function getStoreRequirements(payload) {
  const feature = String(payload?.feature || '').trim();
  if (!feature) return { error: 'Describe the feature, for example "Sign in with Google and an AI chat that sends photos to OpenAI".' };
  const result = checkItem({ key: 'feature', summary: feature, description: payload?.details || '' }, { stores: parseStores(payload?.stores), includeBugs: true });
  return {
    feature,
    adds: result.capabilities.map((c) => c.label),
    rules: result.findings.map(findingView),
    subtasksToPlan: suggestedSubtasks(result).map((s) => ({ summary: s.summary, rules: s.refs })),
    note: result.findings.length ? NOTE : `No store review rule we track is triggered. We track: ${Object.values(CAPABILITIES).map((c) => c.label.toLowerCase()).join(', ')}.`,
  };
}

// 2. Check one Jira work item.
export async function checkWorkItem(payload) {
  const key = String(payload?.issueKey || payload?.context?.jira?.issueKey || '').trim().toUpperCase();
  if (!key) return { error: 'Ask which work item to check: give its key, for example MOBL-58.' };
  const issue = await getIssue(key);
  const stores = await getStores(issue.fields.project?.key);
  const result = checkItem(toItem(issue), { stores, dismissed: notApplicableOf(issue) });
  const gate = blockingReasons(issue, stores);
  return {
    workItem: key,
    summary: issue.fields.summary,
    status: STATUS_TEXT[verdict(result, gate.open)],
    storesChecked: stores.map(storeName),
    readyForStoreGate: gate.gaps.length || gate.open.length ? 'blocked' : 'passes',
    adds: result.capabilities.map((c) => c.label),
    rules: result.findings.map(findingView),
    subtasksToAdd: suggestedSubtasks(result).map((s) => s.summary),
    storeSubtasksNotDone: gate.open,
    note: NOTE,
  };
}

// Find a release by name (or the latest unreleased one) and check it.
// Returns { error } or { projectKey, version, issues, report }.
async function loadRelease(payload) {
  // No project named: use the page the person is on (a project, or a work item's project).
  const jiraContext = payload?.context?.jira || {};
  const projectKey = String(payload?.projectKey || jiraContext.projectKey || String(jiraContext.issueKey || '').split('-')[0] || '')
    .trim().toUpperCase();
  const releaseName = String(payload?.release || '').trim();
  if (!projectKey) return { error: 'Ask which Jira project to check: give its key, for example MOBL.' };
  const versions = await getVersions(projectKey);
  const unreleased = versions.filter((v) => !v.released && !v.archived);
  const version = releaseName
    ? versions.find((v) => v.name.toLowerCase() === releaseName.toLowerCase())
      || versions.find((v) => v.name.toLowerCase().includes(releaseName.toLowerCase()))
    : unreleased[unreleased.length - 1];
  if (!version) {
    return {
      error: releaseName ? `No release "${releaseName}" in ${projectKey}.` : `${projectKey} has no unreleased version. Name a release to check.`,
      releases: versions.map((v) => v.name),
    };
  }
  const [issues, stores] = await Promise.all([getReleaseIssues(version.id), getStores(projectKey)]);
  const dismissedByKey = Object.fromEntries(issues.map((i) => [i.key, notApplicableOf(i)]));
  return { projectKey, version, issues, stores, report: checkRelease(issues.map(toItem), { stores, dismissedByKey }) };
}

// 3. Check a whole release.
export async function checkReleaseTool(payload) {
  const loaded = await loadRelease(payload);
  if (loaded.error) return loaded;
  const { projectKey, version, issues, report, stores } = loaded;
  // Same verdict as the sidebar and the gate: planned items still have Umpire sub-tasks open.
  const openOf = (key) => blockingReasons(issues.find((i) => i.key === key), stores).open;
  const planned = report.items.filter((r) => r.status === 'ready' && openOf(r.key).length);
  const plannedKeys = new Set(planned.map((r) => r.key));
  return {
    project: projectKey,
    release: version.name,
    verdict: report.atRisk ? `Not ready: ${report.atRisk} work item${report.atRisk === 1 ? '' : 's'} with unplanned store review gaps` : 'No unplanned store review gaps',
    counts: { reviewRisk: report.atRisk, plannedSubtasksNotDone: planned.length, reviewReady: report.ready - planned.length, noStoreRules: report.untouched, bugReportsSkipped: report.bugs, thingsToPlan: report.items.reduce((n, r) => n + suggestedSubtasks(r).length, 0) },
    atRisk: report.items.filter((r) => r.status === 'at-risk').map((r, _i) => ({
      workItem: r.key,
      summary: issues.find((i) => i.key === r.key)?.fields.summary,
      missing: suggestedSubtasks(r).map((s) => `${s.summary} (${s.refs.join('; ')})`),
      rules: r.findings.filter((f) => f.status === 'gap').map((f) => ({ store: storeName(f.store), rule: f.section, url: f.url })),
    })),
    plannedNotDone: planned.map((r) => ({ workItem: r.key, storeSubtasksNotDone: openOf(r.key) })),
    ready: report.items.filter((r) => r.status === 'ready' && !plannedKeys.has(r.key)).map((r) => r.key),
    note: NOTE,
  };
}

// 5. Privacy declarations a release may need to update.
export async function getPrivacyChanges(payload) {
  const loaded = await loadRelease(payload);
  if (loaded.error) return loaded;
  const { projectKey, version, report, stores } = loaded;
  const changes = privacyChanges(report);
  for (const st of ['apple', 'google']) if (!stores.includes(st)) changes[st] = [];
  const form = (store) => (!stores.includes(store) ? { form: PRIVACY_FORMS[store].title, skipped: 'This project does not ship to this store.' } : {
    form: PRIVACY_FORMS[store].title,
    url: PRIVACY_FORMS[store].url,
    dataTypesToCheck: changes[store],
  });
  const total = changes.apple.length + changes.google.length;
  return {
    project: projectKey,
    release: version.name,
    verdict: total
      ? 'This release adds features that collect or share data. Check these entries on both forms before submitting.'
      : 'Nothing in this release adds data the privacy label or Data safety form asks about.',
    apple: form('apple'),
    google: form('google'),
    note: 'Data type names are the stores\' own; the notes are Umpire\'s wording. Each team must confirm what its app actually collects. Only use the urls given here.',
  };
}

// 4. Explain a rejection: map the rule numbers in Apple's or Google's message to our rules.
export async function explainRejection(payload) {
  const text = String(payload?.rejection || '').trim();
  if (!text) return { error: 'Paste the rejection message or the guideline number, for example "Guideline 5.1.1(v)".' };
  const lower = text.toLowerCase();
  const isApple = /guideline\s*\d/i.test(text);
  const matches = RULES.filter((r) => {
    const num = r.section.split(' ')[0].toLowerCase(); // e.g. "5.1.1(v)" or "account"
    if (r.store === 'apple' && /^\d/.test(num)) {
      const bare = num.replace(/\(.*\)$/, '');
      const re = new RegExp(`(guideline\\s*)?${bare.replace(/\./g, '\\.')}(?![\\d.])`, 'i');
      if (!re.test(text)) return false;
      const sub = num.match(/\((\w+)\)/)?.[1];
      // If the message names a sub-clause, prefer rules with that sub-clause.
      const msgSub = text.match(new RegExp(`${bare.replace(/\./g, '\\.')}\\s*\\((\\w+)\\)`, 'i'))?.[1];
      return !msgSub || (sub || '').toLowerCase() === msgSub.toLowerCase();
    }
    if (r.store !== 'google' || isApple) return false;
    // Google names policies rather than numbers: "Account deletion", "Data safety", "AI-Generated Content".
    const name = r.section.toLowerCase().split(' (')[0].replace(/\s+(policy|section|requirements)$/, '');
    return lower.includes(name);
  });
  if (!matches.length) {
    // Fall back to the features the message talks about.
    const byFeature = checkItem({ key: 'rejection', summary: text }, { includeBugs: true });
    if (!byFeature.findings.length) return { rejection: text, matched: [], note: 'No rule in our rule book matches this message. Check the guideline number on the store page.' };
    return { rejection: text, matchedBy: 'features mentioned', rules: byFeature.findings.map(findingView), note: NOTE };
  }
  return {
    rejection: text,
    matchedBy: 'rule number',
    rules: matches.map((r) => ({
      store: storeName(r.store), rule: r.section, url: r.url, summary: r.summary,
      whatToDo: r.requirements.map((q) => q.text),
    })),
    preventNextTime: 'Add these as sub-tasks on the Jira work item now. Umpire will flag the same rule on future work items that add this feature.',
    note: NOTE,
  };
}
