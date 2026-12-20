// Review Ready issue panel (UI Kit).
// Shows which App Store / Google Play rules this work item triggers and what it hasn't planned for.

import React, { useEffect, useState, useCallback } from 'react';
import ForgeReconciler, {
  Box, Button, Heading, Inline, Link, LoadingButton, Lozenge, SectionMessage,
  Spinner, Stack, Strong, Tag, TagGroup, Text, xcss,
} from '@forge/react';
import { invoke, router } from '@forge/bridge';

const storeName = (s) => (s === 'apple' ? 'App Store' : 'Google Play');

const card = xcss({
  borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width',
  borderRadius: 'border.radius', padding: 'space.150',
});

const STATUS = {
  'at-risk': { appearance: 'moved', label: 'Review risk' },
  ready: { appearance: 'success', label: 'Review ready' },
  'no-rules': { appearance: 'default', label: 'No store rules triggered' },
};

function Finding({ f }) {
  return (
    <Box xcss={card}>
      <Stack space="space.075">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Lozenge appearance={f.store === 'apple' ? 'new' : 'inprogress'}>{storeName(f.store)}</Lozenge>
          <Strong>{f.section}</Strong>
          {f.status === 'covered' ? <Lozenge appearance="success">Planned</Lozenge> : <Lozenge appearance="moved">Gap</Lozenge>}
        </Inline>
        <Text>
          Triggered by {f.triggeredBy.map((t) => `${t.label.toLowerCase()} ("${t.evidence}")`).join(', ')}.
        </Text>
        <Stack space="space.050">
          {f.requirements.map((r) => (
            <Text key={r.id}>{r.covered ? '✅' : '⬜'} {r.text}{r.covered ? ` (found "${r.evidence}")` : ''}</Text>
          ))}
        </Stack>
        <Inline space="space.100" alignBlock="center">
          <Link href={f.url} openNewTab>Read the official rule</Link>
          {!f.verified && <Lozenge>Wording not yet re-checked</Lozenge>}
        </Inline>
      </Stack>
    </Box>
  );
}

const App = () => {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState([]);

  const load = useCallback(() => {
    setError(null);
    invoke('check').then(setResult).catch((e) => setError(e.message || String(e)));
  }, []);
  useEffect(load, [load]);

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

  if (error) return <SectionMessage appearance="error" title="Review Ready could not check this item"><Text>{error}</Text></SectionMessage>;
  if (!result) return <Spinner label="Checking store rules" />;

  const status = STATUS[result.status];
  const gaps = result.findings.filter((f) => f.status === 'gap');
  const covered = result.findings.filter((f) => f.status === 'covered');

  return (
    <Stack space="space.150">
      <Inline space="space.100" alignBlock="center" shouldWrap>
        <Lozenge appearance={status.appearance} isBold>{status.label}</Lozenge>
        {result.subtasks.length > 0 && (
          <Text>{result.subtasks.length} thing{result.subtasks.length === 1 ? '' : 's'} to plan before submitting</Text>
        )}
      </Inline>

      {result.capabilities.length > 0 && (
        <Stack space="space.050">
          <Text>This item adds:</Text>
          <TagGroup>{result.capabilities.map((c) => <Tag key={c.id} text={c.label} />)}</TagGroup>
        </Stack>
      )}

      {result.status === 'no-rules' && (
        <Text>Nothing in this item touches a store review rule we track. Login, payments, AI, user content, location and tracking all do.</Text>
      )}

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
      {gaps.map((f) => <Finding key={f.ruleId} f={f} />)}
      {covered.length > 0 && <Heading size="small">Already planned</Heading>}
      {covered.map((f) => <Finding key={f.ruleId} f={f} />)}

      <Text>Rules are our own summaries. The store's wording on the linked page is what counts.</Text>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
