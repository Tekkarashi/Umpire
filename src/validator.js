// Workflow validator: blocks a transition (for example "Ready for store")
// while the work item still has store-review gaps, or while the sub-tasks that
// close those gaps are not done yet.
// Jira calls this with { issue: { id, key }, user, transition, ... } and expects
// { result: boolean, errorMessage?: string }.

import { checkItem, suggestedSubtasks } from './rules/matcher.js';
import { RULES } from './rules/rulebook.js';
import { getIssue, toItem, notApplicableOf, getStores } from './jira.js';

// Every requirement text Umpire can turn into a sub-task.
const REQUIREMENT_TEXTS = new Set(RULES.flatMap((r) => r.requirements.map((q) => q.text.toLowerCase())));

// stores: which stores the project ships to. Requirements marked "Not applicable"
// on the work item count as planned.
export function blockingReasons(issue, stores) {
  const gaps = suggestedSubtasks(checkItem(toItem(issue), { stores, dismissed: notApplicableOf(issue) }));
  const openSubtasks = (issue.fields.subtasks || []).filter((s) =>
    REQUIREMENT_TEXTS.has(String(s.fields.summary).trim().toLowerCase())
    && s.fields.status?.statusCategory?.key !== 'done');
  return {
    gaps: gaps.map((g) => `${g.summary} (${g.refs.join('; ')})`),
    open: openSubtasks.map((s) => `${s.key} ${s.fields.summary}`),
  };
}

// One verdict for the sidebar, the panel and Rovo, so they never disagree with the gate.
// "planned": every gap is planned, but Umpire's sub-tasks are not done yet, so the gate still blocks.
export function verdict(result, open) {
  return result.status === 'ready' && open.length ? 'planned' : result.status;
}

// Jira shows this as one paragraph, so keep it short: counts, the first item, a next step.
export function message(key, { gaps, open }) {
  const parts = [];
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  if (gaps.length) {
    const first = gaps[0].replace(/\s*\([^()]*\)$/, '');
    parts.push(`${plural(gaps.length, 'store review gap')} not planned (first: "${first}")`);
  }
  if (open.length) parts.push(`${plural(open.length, 'store sub-task')} not done (${open.slice(0, 3).map((o) => o.split(' ')[0]).join(', ')}${open.length > 3 ? '…' : ''})`);
  return `Umpire: ${key} isn't ready for the store. ${parts.join('; ')}. Open the Umpire panel on ${key} to see the rules.`;
}

export async function validate(args) {
  const key = args?.issue?.key;
  try {
    const issue = await getIssue(key, 'app');
    const reasons = blockingReasons(issue, await getStores(issue.fields.project?.key));
    if (!reasons.gaps.length && !reasons.open.length) return { result: true };
    return { result: false, errorMessage: message(key, reasons) };
  } catch (e) {
    // Never block people's work because the check itself failed.
    console.error('Umpire validator could not check', key, e);
    return { result: true };
  }
}
