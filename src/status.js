// Status shown on Umpire's section in every work item's details sidebar
// (jira:issueContext dynamic properties), so the verdict is visible without opening anything.

import { checkItem, suggestedSubtasks } from './rules/matcher.js';
import { getIssue, toItem, notApplicableOf, getStores } from './jira.js';
import { blockingReasons, verdict } from './validator.js';

export async function contextStatus(payload) {
  const key = payload?.extension?.issue?.key;
  try {
    const issue = await getIssue(key, 'app');
    const stores = await getStores(issue.fields.project?.key);
    const result = checkItem(toItem(issue), { stores, dismissed: notApplicableOf(issue) });
    const todo = suggestedSubtasks(result).length;
    const { open } = blockingReasons(issue, stores);
    const value = {
      'at-risk': { label: `${todo} to plan`, type: 'moved' },
      planned: { label: `${open.length} to finish`, type: 'inprogress' },
      ready: { label: 'Ready', type: 'success' },
      'no-rules': { label: 'No rules', type: 'default' },
      bug: { label: 'Bug', type: 'default' },
    }[verdict(result, open)];
    return { status: { type: 'lozenge', value } };
  } catch (e) {
    console.error('Umpire status could not check', key, e);
    return { status: { type: 'lozenge', value: { label: 'Open', type: 'default' } } };
  }
}
