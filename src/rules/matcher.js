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

// item: { key, summary, description (string or ADF), labels[], subtasks: [{ summary }], comments[] }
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

// Text with negated mentions removed, so "no chat" or "without login" does not trigger.
function stripNegations(text) {
  return text.replace(/\b(no|not|without|never|removes?|removing|drop(s|ping)?)\s+(any\s+|the\s+|a\s+)?[\w-]+(\s+[\w-]+)?/gi, ' ');
}

export function detectCapabilities(text) {
  const clean = stripNegations(text);
  const found = [];
  for (const [id, cap] of Object.entries(CAPABILITIES)) {
    const hit = cap.patterns.map((p) => clean.match(p)).find(Boolean);
    if (hit) found.push({ id, label: cap.label, evidence: hit[0].trim() });
  }
  return found;
}

// stores: ['apple', 'google'] (default both)
export function checkItem(item, { stores = ['apple', 'google'] } = {}) {
  const text = itemText(item);
  const capabilities = detectCapabilities(text);
  const capIds = new Set(capabilities.map((c) => c.id));
  const findings = [];

  for (const rule of RULES) {
    if (!stores.includes(rule.store)) continue;
    const triggeredBy = rule.triggers.filter((t) => capIds.has(t));
    if (!triggeredBy.length) continue;
    const requirements = rule.requirements.map((req) => {
      const hit = req.cover.map((p) => text.match(p)).find(Boolean);
      return { id: req.id, text: req.text, covered: Boolean(hit), evidence: hit ? hit[0] : null };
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
export function checkRelease(items, opts) {
  const results = items.map((i) => checkItem(i, opts));
  return {
    items: results,
    atRisk: results.filter((r) => r.status === 'at-risk').length,
    ready: results.filter((r) => r.status === 'ready').length,
    untouched: results.filter((r) => r.status === 'no-rules').length,
    gapCount: results.reduce((n, r) => n + r.gapCount, 0),
  };
}
