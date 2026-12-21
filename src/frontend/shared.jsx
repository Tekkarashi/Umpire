// Pieces shared by the issue panel and the project page.

import React from 'react';
import { Box, Button, Inline, Link, Lozenge, SectionMessage, Stack, Strong, Text, xcss } from '@forge/react';

// "Say more" hints for vague descriptions (see src/rules/hints.js).
// onTry: when given, each example is a button that checks the example.
export function Hints({ hints, onTry }) {
  if (!hints?.length) return null;
  return (
    <SectionMessage appearance="discovery" title="Say a bit more and Umpire can make the call">
      <Stack space="space.150">
        {hints.map((h) => (
          <Stack key={h.id} space="space.050">
            <Text><Strong>{h.topic}.</Strong> {h.ask}</Text>
            {onTry
              ? <Inline><Button appearance="link" spacing="compact" onClick={() => onTry(h.example)}>Try: {h.example}</Button></Inline>
              : <Text>For example: "{h.example}"</Text>}
          </Stack>
        ))}
      </Stack>
    </SectionMessage>
  );
}

export const storeName = (s) => (s === 'apple' ? 'App Store' : 'Google Play');

const card = xcss({
  borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width',
  borderRadius: 'border.radius', padding: 'space.150',
});

function PlainRequirement(r) {
  if (r.notApplicable) return <Text key={r.id}>➖ {r.text}: not applicable ({r.notApplicable})</Text>;
  return <Text key={r.id}>{r.covered ? '✅' : '⬜'} {r.text}{r.covered ? ` (found "${r.evidence}")` : ''}</Text>;
}

// One store rule the work item triggers, with its requirements.
// renderRequirement lets the issue panel add "Not applicable" buttons.
export function Finding({ f, renderRequirement = PlainRequirement }) {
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
        <Stack space="space.050">{f.requirements.map(renderRequirement)}</Stack>
        <Inline space="space.100" alignBlock="center">
          <Link href={f.url} openNewTab>Read the official rule</Link>
          {!f.verified && <Lozenge>Wording not yet re-checked</Lozenge>}
        </Inline>
      </Stack>
    </Box>
  );
}
