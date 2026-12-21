// Pieces shared by the issue panel and the project page.

import React from 'react';
import { Box, Inline, Link, Lozenge, Stack, Strong, Text, xcss } from '@forge/react';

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
