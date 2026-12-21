// Review Ready release page (UI Kit), shown as a tab on a Jira project.
// Pick a release and see every work item's store-review risk in one view.

import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, DynamicTable, EmptyState, Heading, Inline, Link, Lozenge, SectionMessage,
  Select, Spinner, Stack, Strong, Text, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const tileStyle = {
  borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width',
  borderRadius: 'border.radius', padding: 'space.200',
};
const tile = xcss({ ...tileStyle, minWidth: '160px' });
const formBox = xcss({ ...tileStyle, flexGrow: 1, minWidth: '300px', maxWidth: '560px' });

const RESULT = {
  'at-risk': { appearance: 'moved', label: 'Review risk' },
  ready: { appearance: 'success', label: 'Review ready' },
  'no-rules': { appearance: 'default', label: 'No rules' },
};

function Tile({ value, label, appearance }) {
  return (
    <Box xcss={tile}>
      <Stack space="space.050">
        <Heading size="large">{String(value)}</Heading>
        {appearance ? <Lozenge appearance={appearance}>{label}</Lozenge> : <Text>{label}</Text>}
      </Stack>
    </Box>
  );
}

// Privacy declarations this release may change. Filled in by privacyChanges() in
// src/rules/privacy.js: { apple: [{ dataType, because: [], note, url? }], google: [...] }.
// The section only shows once the resolver returns report.privacy.
const PRIVACY_FORMS = [
  { key: 'apple', title: 'App Store privacy label', url: 'https://developer.apple.com/app-store/app-privacy-details/' },
  { key: 'google', title: 'Google Play Data safety form', url: 'https://support.google.com/googleplay/android-developer/answer/10787469' },
];

function PrivacyForm({ title, url, entries }) {
  return (
    <Box xcss={formBox}>
      <Stack space="space.150">
        <Inline space="space.100" alignBlock="center" spread="space-between">
          <Heading size="small">{title}</Heading>
          <Lozenge appearance={entries.length ? 'moved' : 'success'}>
            {entries.length ? `${entries.length} to check` : 'No changes'}
          </Lozenge>
        </Inline>
        {entries.length ? entries.map((e) => (
          <Stack key={e.dataType} space="space.025">
            <Text><Strong>{e.dataType}</Strong></Text>
            {e.because?.length ? <Text>Because of {e.because.join(' · ')}</Text> : null}
            {e.note ? <Text>{e.note}</Text> : null}
          </Stack>
        )) : <Text>Nothing in this release adds data this form asks about.</Text>}
        <Link href={url} openNewTab>Read the official guidance</Link>
      </Stack>
    </Box>
  );
}

function PrivacySection({ privacy }) {
  if (!privacy) return null;
  return (
    <Stack space="space.150">
      <Heading size="medium">Privacy declarations to update</Heading>
      <Text>Features in this release that likely collect or share data the stores ask you to declare. Check these entries against what the app really collects before you submit.</Text>
      <Inline space="space.200" shouldWrap>
        {PRIVACY_FORMS.map((f) => (
          <PrivacyForm key={f.key} title={f.title} url={f.url} entries={privacy[f.key] || []} />
        ))}
      </Inline>
    </Stack>
  );
}

const head = {
  cells: [
    { key: 'key', content: 'Work item', width: 12 },
    { key: 'summary', content: 'Summary', width: 30 },
    { key: 'result', content: 'Store review', width: 14 },
    { key: 'gaps', content: 'Still to plan or finish', width: 44 },
  ],
};

const App = () => {
  const [releases, setReleases] = useState(null);
  const [selected, setSelected] = useState(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    invoke('releases')
      .then((list) => {
        setReleases(list);
        const first = list.find((r) => !r.released) || list[0];
        if (first) setSelected({ label: first.name, value: first.id });
      })
      .catch((e) => setError(e.message || String(e)));
  }, []);

  useEffect(() => {
    if (!selected) return;
    setReport(null);
    invoke('checkRelease', { versionId: selected.value })
      .then(setReport)
      .catch((e) => setError(e.message || String(e)));
  }, [selected]);

  if (error) return <SectionMessage appearance="error" title="Review Ready could not load this release"><Text>{error}</Text></SectionMessage>;
  if (!releases) return <Spinner label="Loading releases" />;
  if (!releases.length) {
    return <EmptyState header="No releases yet" description="Create a release (fix version) in this project and add work items to it. Review Ready will check them against App Store and Google Play rules." />;
  }

  // Riskiest first.
  const order = { 'at-risk': 0, ready: 1, 'no-rules': 2 };
  const rows = (report?.items || [])
    .slice()
    .sort((a, b) => order[a.result] - order[b.result] || b.gaps.length - a.gaps.length)
    .map((it) => ({
      key: it.key,
      cells: [
        { key: 'key', content: <Link href={`/browse/${it.key}`}>{it.key}</Link> },
        { key: 'summary', content: <Text>{it.summary}</Text> },
        { key: 'result', content: <Lozenge appearance={RESULT[it.result].appearance}>{RESULT[it.result].label}</Lozenge> },
        { key: 'gaps', content: it.gaps.length
          ? <Text>{it.gaps.join(' · ')}</Text>
          : <Text>{it.result === 'ready' ? `Planned: ${it.capabilities.join(', ').toLowerCase()}` : '—'}</Text> },
      ],
    }));

  return (
    <Stack space="space.300">
      <Stack space="space.100">
        <Text>Every work item in a release, checked against App Store and Google Play review rules before you submit.</Text>
        <Box xcss={xcss({ maxWidth: '320px' })}>
          <Select
            inputId="release"
            options={releases.map((r) => ({ label: `${r.name}${r.released ? ' (released)' : ''}`, value: r.id }))}
            value={selected}
            onChange={setSelected}
          />
        </Box>
      </Stack>

      {!report ? <Spinner label="Checking the release" /> : (
        <Stack space="space.300">
          <Inline space="space.200" shouldWrap>
            <Tile value={report.atRisk} label="Review risk" appearance="moved" />
            <Tile value={report.ready} label="Review ready" appearance="success" />
            <Tile value={report.untouched} label="No store rules" appearance="default" />
            <Tile value={report.items.reduce((n, i) => n + i.gaps.length, 0)} label="things still to plan" />
          </Inline>
          {report.atRisk === 0 && report.items.length > 0 && (
            <SectionMessage appearance="success" title={`${selected.label} has no unplanned store review gaps`}>
              <Text>Every rule this release triggers is planned. Check that the store sub-tasks are done before you submit.</Text>
            </SectionMessage>
          )}
          <DynamicTable head={head} rows={rows} emptyView="No work items in this release yet." />
          <PrivacySection privacy={report.privacy} />
          <Text>Rules are our own summaries. The store's wording on the linked page is what counts.</Text>
        </Stack>
      )}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
