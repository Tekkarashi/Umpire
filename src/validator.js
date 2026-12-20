// Workflow validator: blocks a transition (for example "Ready for store")
// while the work item still has store-review gaps, or while the sub-tasks that
// close those gaps are not done yet.
// Jira calls this with { issue: { id, key }, user, transition, ... } and expects
// { result: boolean, errorMessage?: string }.

import { checkItem, suggestedSubtasks } from './rules/matcher.js';
import { RULES } from './rules/rulebook.js';
import { getIssue, toItem } from './jira.js';

// Every requirement text Review Ready can turn into a sub-task.
const REQUIREMENT_TEXTS = new Set(RULES.flatMap((r) => r.requirements.map((q) => q.text.toLowerCase())));

export function blockingReasons(issue) {
  const gaps = suggestedSubtasks(checkItem(toItem(issue)));
  const openSubtasks = (issue.fields.subtasks || []).filter((s) =>
    REQUIREMENT_TEXTS.has(String(s.fields.summary).trim().toLowerCase())
    && s.fields.status?.statusCategory?.key !== 'done');
  return {
    gaps: gaps.map((g) => `${g.summary} (${g.refs.join('; ')})`),
    open: openSubtasks.map((s) => `${s.key} ${s.fields.summary}`),
  };
}

export function message(key, { gaps, open }) {
  const lines = [];
  if (gaps.length) {
    lines.push(`${gaps.length} store review gap${gaps.length === 1 ? '' : 's'} not planned yet:`);
    lines.push(...gaps.slice(0, 4).map((g) => `• ${g}`));
    if (gaps.length > 4) lines.push(`…and ${gaps.length - 4} more.`);
  }
  if (open.length) {
    lines.push(`${open.length} store review sub-task${open.length === 1 ? '' : 's'} not done yet:`);
    lines.push(...open.slice(0, 4).map((o) => `• ${o}`));
    if (open.length > 4) lines.push(`…and ${open.length - 4} more.`);
  }
  return `Review Ready: ${key} is not ready for the store.\n${lines.join('\n')}`;
}

export async function validate(args) {
  const key = args?.issue?.key;
  try {
    const issue = await getIssue(key, 'app');
    const reasons = blockingReasons(issue);
    if (!reasons.gaps.length && !reasons.open.length) return { result: true };
    return { result: false, errorMessage: message(key, reasons) };
  } catch (e) {
    // Never block people's work because the check itself failed.
    console.error('Review Ready validator could not check', key, e);
    return { result: true };
  }
}
