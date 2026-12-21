// Matches a Jira work item against the rule book.
// Pure functions only, so the same code runs in the issue panel, the release page,
// the workflow validator and the MCP tools.

import { CAPABILITIES, RULES } from './rulebook.js';

// Jira descriptions arrive as Atlassian Document Format (ADF). Flatten to text.
export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(adfToText).join(' ');
  let out = node.text || '';
  if (node.content) out += ' ' + adfToText(node.content);
  if (['paragraph', 'heading', 'listItem', 'tableRow'].includes(node.type)) out += '\n';
  return out;
}

// item: { key, summary, description (string or ADF), type, labels[], subtasks: [{ summary }], comments[] }
export function itemText(item) {
  const parts = [
    item.summary,
    adfToText(item.description),
    ...(item.labels || []),
    ...(item.subtasks || []).map((s) => s.summary),
    ...(item.comments || []).map(adfToText),
  ];
  return parts.filter(Boolean).join('\n');
}

// Text that mentions a feature without being about it: code, links, file paths,
// bot footers and issue-template boilerplate ("Generated with Claude Code" is not an AI feature).
export function cleanText(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\n]*`/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\S+\.(ya?ml|kts?|java|swift|jsx?|tsx?|json|xml|gradle|md|py|rb|go)\b/gi, ' ')
    .split('\n')
    // Unticked template options ("- [ ] Creating new passkey") are choices nobody made.
    .filter((line) => !/^\s*[-*] \[ \]/.test(line))
    .filter((line) => !/generated with|co-authored-by|assisted by|^\s*ai (assistance|disclosure|usage|use)\b|\b(helped|assisted) (to )?(investigate|write|draft|validate|prepare)|ai[\s-]generated (details|summary|description)|(text|issue|implementation|code|pr) (was|were|is) ai[\s-]generated|engine: \w+, model:|subscribed? to (receive|updates|this issue|notifications)|noise for everyone subscribed/i.test(line))
    .join('\n');
}

// Bug reports don't add features, so store rules are not applied to them.
// A work type of Bug, a bug-report heading, a bug-like title, or two weaker signals.
const BUG_TYPES = /^(bug|defect|incident|problem|error)$/i;
const BUG_HEADINGS = /steps to reproduce|reproduction steps|how to reproduce|to reproduce:|describe the bug|#+\s*the bug\b|bug report/i;
// A feature-request template can still have a "Steps to reproduce" section; these win over bug headings.
const FEATURE_LABELS = /^(enhancement|feature|feature[\s-]request|new feature|improvement|idea)$/i;
const FEATURE_TEMPLATE = /is your feature request related|describe the (ideal )?solution you'?d like|describe the ideal solution|^\s*\[?feature( request)?\]?:/im;
const BUG_TITLE = /\b(fails?|failing|failed|broken|not working|doesn'?t work|crash(es|ing)?|error|bug|regression|freez(es|ing)|hangs)\b/i;
const BUG_SIGNALS = [
  /expected (behaviou?r|result|outcome)/i,
  /(actual|current|observed) (behaviou?r|result|outcome)|what happened/i,
  /\bcrash(es|ed|ing)?\b|stack ?trace|\bexception\b|\banr\b/i,
  /\b(doesn'?t|does not|isn'?t|is not|won'?t|can'?t|cannot|no longer|stopped|fails? to|failed to|unable to)\b.{0,20}\b(work|load|open|show|display|sync|connect|log[\s-]?in|sign[\s-]?in|play|save|send|upload|download|start)/i,
  /\b(regression|broken)\b/i,
];

export function isBugReport(item) {
  if (item.type && BUG_TYPES.test(String(item.type).trim())) return true;
  if ((item.labels || []).some((l) => /^(bug|defect|regression|crash)$/i.test(l))) return true;
  const text = `${item.summary || ''}\n${adfToText(item.description)}`;
  if ((item.labels || []).some((l) => FEATURE_LABELS.test(l)) || FEATURE_TEMPLATE.test(text)) return false;
  if (BUG_TITLE.test(item.summary || '')) return true;
  if (BUG_HEADINGS.test(text)) return true;
  return BUG_SIGNALS.filter((p) => p.test(text)).length >= 2;
}

// Text with negated mentions removed, so "no chat" or "without login" does not trigger.
function stripNegations(text) {
  return text.replace(/\b(no|not|without|never|removes?|removing|drop(s|ping)?)\s+(any\s+|the\s+|a\s+)?[\w-]+(\s+[\w-]+)?/gi, ' ');
}

export function detectCapabilities(text) {
  const clean = stripNegations(cleanText(text));
  const found = new Map();
  for (const [id, cap] of Object.entries(CAPABILITIES)) {
    const hit = cap.patterns.map((p) => clean.match(p)).find(Boolean);
    if (hit) found.set(id, { id, label: cap.label, evidence: hit[0].trim() });
  }
  for (const c of [...found.values()]) {
    for (const id of CAPABILITIES[c.id].implies || []) {
      if (!found.has(id)) found.set(id, { id, label: CAPABILITIES[id].label, evidence: c.evidence });
    }
  }
  const order = Object.keys(CAPABILITIES);
  return [...found.values()].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}

// Requirements a person marked "not applicable", keyed by requirement text in lower case:
// { 'add in-app account deletion': { reason } }. They count as planned.
export const requirementKey = (text) => String(text).trim().toLowerCase();

// stores: ['apple', 'google'] (default both). dismissed: see requirementKey.
// includeBugs: check bug reports too (the "Check anyway" button).
export function checkItem(item, { stores = ['apple', 'google'], dismissed = {}, includeBugs = false } = {}) {
  const text = itemText(item);
  if (!includeBugs && isBugReport(item)) {
    return { key: item.key, capabilities: [], findings: [], gapCount: 0, status: 'bug' };
  }
  const capabilities = detectCapabilities(text);
  const capIds = new Set(capabilities.map((c) => c.id));
  const findings = [];

  for (const rule of RULES) {
    if (!stores.includes(rule.store)) continue;
    const triggeredBy = rule.triggers.filter((t) => capIds.has(t));
    if (!triggeredBy.length) continue;
    const requirements = rule.requirements.map((req) => {
      const hit = req.cover.map((p) => text.match(p)).find(Boolean);
      const na = !hit && dismissed[requirementKey(req.text)];
      return { id: req.id, text: req.text, covered: Boolean(hit || na), evidence: hit ? hit[0] : null,
        notApplicable: na ? (na.reason || 'Marked not applicable') : null };
    });
    const missing = requirements.filter((r) => !r.covered);
    findings.push({
      ruleId: rule.id,
      store: rule.store,
      section: rule.section,
      url: rule.url,
      summary: rule.summary,
      verified: rule.verified,
      triggeredBy: triggeredBy.map((t) => ({ id: t, label: CAPABILITIES[t].label,
        evidence: capabilities.find((c) => c.id === t).evidence })),
      requirements,
      status: missing.length ? 'gap' : 'covered',
    });
  }

  const gaps = findings.filter((f) => f.status === 'gap');
  return {
    key: item.key,
    capabilities,
    findings,
    gapCount: gaps.reduce((n, f) => n + f.requirements.filter((r) => !r.covered).length, 0),
    status: gaps.length ? 'at-risk' : findings.length ? 'ready' : 'no-rules',
  };
}

// Sub-tasks to add for every uncovered requirement, de-duplicated across stores.
export function suggestedSubtasks(result) {
  const seen = new Map();
  for (const f of result.findings) {
    for (const r of f.requirements) {
      if (r.covered) continue;
      const k = r.text.toLowerCase();
      if (!seen.has(k)) seen.set(k, { summary: r.text, refs: [] });
      seen.get(k).refs.push(`${f.store === 'apple' ? 'Apple' : 'Google Play'} ${f.section}`);
    }
  }
  return [...seen.values()];
}

// Release view: roll up many items.
// opts.dismissedByKey: { 'MOBL-58': { ... } } per work item.
export function checkRelease(items, { dismissedByKey = {}, ...opts } = {}) {
  const results = items.map((i) => checkItem(i, { ...opts, dismissed: dismissedByKey[i.key] || {} }));
  return {
    items: results,
    atRisk: results.filter((r) => r.status === 'at-risk').length,
    ready: results.filter((r) => r.status === 'ready').length,
    untouched: results.filter((r) => r.status === 'no-rules').length,
    bugs: results.filter((r) => r.status === 'bug').length,
    gapCount: results.reduce((n, r) => n + r.gapCount, 0),
  };
}
