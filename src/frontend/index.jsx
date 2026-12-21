// Umpire issue panel (UI Kit).
// Shows which App Store / Google Play rules this work item triggers and what it hasn't planned for.

import React, { useEffect, useState, useCallback } from 'react';
import ForgeReconciler, {
  Button, ButtonGroup, Heading, Inline, LoadingButton, Lozenge, SectionMessage,
  Spinner, Stack, Tag, TagGroup, Text, Textfield,
} from '@forge/react';
import { invoke, router, events } from '@forge/bridge';
import { Finding, Hints, storeName } from './shared.jsx';

const STATUS = {
  'at-risk': { appearance: 'moved', label: 'Review risk' },
  planned: { appearance: 'inprogress', label: 'Planned' },
  ready: { appearance: 'success', label: 'Review ready' },
  'no-rules': { appearance: 'default', label: 'No store rules triggered' },
  bug: { appearance: 'default', label: 'Bug report' },
};

// One open requirement with "Not applicable" (needs a reason), or a not-applicable one with "Undo".
function Requirement({ r, onChanged }) {
  const [editing, setEditing] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const save = async (undo) => {
    setBusy(true); setError(null);
    try {
      await invoke('setNotApplicable', { requirement: r.text, reason, undo });
      setEditing(false); setReason('');
      onChanged();
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  if (r.notApplicable) {
    return (
      <Inline space="space.100" alignBlock="center" shouldWrap>
        <Text>➖ {r.text}: not applicable ({r.notApplicable})</Text>
        <LoadingButton appearance="subtle" spacing="compact" isLoading={busy} onClick={() => save(true)}>Undo</LoadingButton>
      </Inline>
    );
  }
  if (r.covered) return <Text>✅ {r.text} (found "{r.evidence}")</Text>;
  return (
    <Stack space="space.050">
      <Inline space="space.100" alignBlock="center" shouldWrap>
        <Text>⬜ {r.text}</Text>
        {!editing && <Button appearance="subtle" spacing="compact" onClick={() => setEditing(true)}>Not applicable</Button>}
      </Inline>
      {editing && (
        <Stack space="space.075">
          <Textfield placeholder="Why doesn't it apply? Saved as a comment." value={reason} onChange={(e) => setReason(e.target.value)} />
          <ButtonGroup>
            <LoadingButton appearance="primary" spacing="compact" isLoading={busy} isDisabled={!reason.trim()} onClick={() => save(false)}>Save</LoadingButton>
            <Button appearance="subtle" spacing="compact" onClick={() => setEditing(false)}>Cancel</Button>
          </ButtonGroup>
        </Stack>
      )}
      {error && <Text>{error}</Text>}
    </Stack>
  );
}

const App = () => {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState([]);
  const [includeBugs, setIncludeBugs] = useState(false);

  const load = useCallback(() => {
    setError(null);
    invoke('check', { includeBugs }).then(setResult).catch((e) => setError(e.message || String(e)));
  }, [includeBugs]);
  useEffect(load, [load]);
  // Re-check by itself when someone edits the work item or comments on it.
  useEffect(() => {
    const sub = events.on('JIRA_ISSUE_CHANGED', () => load());
    return () => { sub.then((s) => s.unsubscribe()); };
  }, [load]);

  const addSubtasks = async () => {
    setAdding(true);
    try {
      const res = await invoke('addSubtasks');
      setCreated(res.created);
      load();
      router.reload();
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setAdding(false);
    }
  };

  if (error) return <SectionMessage appearance="error" title="Umpire could not check this item"><Text>{error}</Text></SectionMessage>;
  if (!result) return <Spinner label="Checking store rules" />;

  const status = STATUS[result.status];
  const gaps = result.findings.filter((f) => f.status === 'gap');
  const covered = result.findings.filter((f) => f.status === 'covered');
  const renderReq = (r) => <Requirement key={r.id} r={r} onChanged={load} />;

  return (
    <Stack space="space.150">
      <Inline space="space.100" alignBlock="center" shouldWrap>
        <Lozenge appearance={status.appearance} isBold>{status.label}</Lozenge>
        {result.subtasks.length > 0 && (
          <Text>{result.subtasks.length} thing{result.subtasks.length === 1 ? '' : 's'} to plan before submitting</Text>
        )}
        {result.status === 'planned' && (
          <Text>Finish {result.openSubtasks.map((o) => o.split(' ')[0]).join(', ')} and the store gate lets this through.</Text>
        )}
      </Inline>

      {result.status === 'bug' && (
        <Stack space="space.100">
          <Text>This looks like a bug report, so Umpire doesn't apply store rules to it. It checks new and changed features.</Text>
          <Inline><Button onClick={() => setIncludeBugs(true)}>Check anyway</Button></Inline>
        </Stack>
      )}

      {result.capabilities.length > 0 && (
        <Stack space="space.050">
          <Text>This item adds:</Text>
          <TagGroup>{result.capabilities.map((c) => <Tag key={c.id} text={c.label} />)}</TagGroup>
        </Stack>
      )}

      {result.status === 'no-rules' && (
        <Text>Nothing in this item touches a store review rule we track. Login, payments, AI, user content, location and tracking all do.</Text>
      )}
      {result.status === 'no-rules' && <Hints hints={result.hints} />}

      {created.length > 0 && (
        <SectionMessage appearance="success" title={`Added ${created.length} sub-task${created.length === 1 ? '' : 's'}`}>
          <Text>{created.join(', ')}</Text>
        </SectionMessage>
      )}

      {result.subtasks.length > 0 && (
        <Inline space="space.100" alignBlock="center">
          <LoadingButton appearance="primary" isLoading={adding} onClick={addSubtasks}>
            Add {result.subtasks.length} sub-task{result.subtasks.length === 1 ? '' : 's'}
          </LoadingButton>
          <Button appearance="subtle" onClick={load}>Re-check</Button>
        </Inline>
      )}

      {gaps.length > 0 && <Heading size="small">Gaps</Heading>}
      {gaps.map((f) => <Finding key={f.ruleId} f={f} renderRequirement={renderReq} />)}
      {covered.length > 0 && <Heading size="small">Already planned</Heading>}
      {covered.map((f) => <Finding key={f.ruleId} f={f} renderRequirement={renderReq} />)}

      <Text>
        Checking {(result.stores || ['apple', 'google']).map(storeName).join(' and ')}. Rules are our own summaries; the store's wording on the linked page is what counts.
      </Text>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
