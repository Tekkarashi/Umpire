// Umpire project page (UI Kit), shown on a Jira project.
// Three tabs: check a release, try a feature description, and see every rule Umpire tracks.

import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Button, ButtonGroup, DynamicTable, EmptyState, Heading, Inline, Link, LoadingButton, Lozenge,
  SectionMessage, Select, Spinner, Stack, Strong, Tab, TabList, TabPanel, Tabs, Tag, TagGroup, Text,
  TextArea, xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { Finding, Hints, storeName } from './shared.jsx';

const tileStyle = {
  borderColor: 'color.border', borderStyle: 'solid', borderWidth: 'border.width',
  borderRadius: 'border.radius', padding: 'space.200',
};
const tile = xcss({ ...tileStyle, minWidth: '150px' });
const formBox = xcss({ ...tileStyle, flexGrow: 1, minWidth: '300px', maxWidth: '560px' });
const narrow = xcss({ maxWidth: '320px' });
const panel = xcss({ paddingTop: 'space.200' });

const RESULT = {
  'at-risk': { appearance: 'moved', label: 'Review risk' },
  planned: { appearance: 'inprogress', label: 'Planned' },
  ready: { appearance: 'success', label: 'Review ready' },
  'no-rules': { appearance: 'default', label: 'No rules' },
  bug: { appearance: 'default', label: 'Bug, skipped' },
};

const STORE_OPTIONS = [
  { label: 'App Store and Google Play', value: 'apple,google' },
  { label: 'App Store only', value: 'apple' },
  { label: 'Google Play only', value: 'google' },
];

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

// Privacy declarations this release may change, from privacyChanges() in src/rules/privacy.js.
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
  const forms = PRIVACY_FORMS.filter((f) => privacy[f.key]);
  if (!forms.length) return null;
  return (
    <Stack space="space.150">
      <Heading size="medium">Privacy declarations to update</Heading>
      <Text>Features in this release that likely collect or share data the stores ask you to declare. Check these entries against what the app really collects before you submit.</Text>
      <Inline space="space.200" shouldWrap>
        {forms.map((f) => <PrivacyForm key={f.key} title={f.title} url={f.url} entries={privacy[f.key]} />)}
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

// Which stores this project ships to. Saved on the project; only project admins can change it.
function StoreSetting({ stores, onSaved }) {
  const [error, setError] = useState(null);
  const current = STORE_OPTIONS.find((o) => o.value === stores.join(',')) || STORE_OPTIONS[0];
  const change = async (opt) => {
    setError(null);
    try {
      const res = await invoke('setStores', { stores: opt.value.split(',') });
      onSaved(res.stores);
    } catch (e) {
      setError(e.message || String(e));
    }
  };
  return (
    <Stack space="space.050">
      <Text>This project ships to</Text>
      <Box xcss={narrow}><Select inputId="stores" options={STORE_OPTIONS} value={current} onChange={change} /></Box>
      {error && <Text>{error}</Text>}
    </Stack>
  );
}

// What "Add sample stories" did, with links to the new work items.
function SampleMessage({ sample }) {
  if (!sample?.created?.length) return null;
  return (
    <SectionMessage appearance="success" title={`Added ${sample.created.length} sample stories`}>
      <Inline space="space.100" shouldWrap>
        {sample.created.map((k) => <Link key={k} href={`/browse/${k}`}>{k}</Link>)}
      </Inline>
      <Text>Open one to see its Umpire status in the details sidebar. They are listed below as "Sample stories", labelled umpire-sample.</Text>
    </SectionMessage>
  );
}

// Adds five sample stories (and a release) to an empty project.
function SampleButton({ onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const add = async () => {
    setBusy(true); setError(null);
    try { onDone(await invoke('addSamples')); } catch (e) { setError(e.message || String(e)); setBusy(false); }
  };
  return (
    <Stack space="space.100">
      <LoadingButton appearance="primary" isLoading={busy} onClick={add}>Add sample stories</LoadingButton>
      {error && <Text>{error}</Text>}
    </Stack>
  );
}

function ReleaseTab() {
  const [releases, setReleases] = useState(null);
  const [stores, setStores] = useState(['apple', 'google']);
  const [selected, setSelected] = useState(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);

  const [sample, setSample] = useState(null);
  const load = (preferSample = false) => invoke('releases')
    .then(({ versions, stores: s }) => {
      setReleases(versions);
      setStores(s);
      const first = (preferSample ? versions.find((r) => r.id === 'umpire-sample') : null) || versions.find((r) => !r.released) || versions[0];
      if (first) setSelected({ label: first.name, value: first.id });
    })
    .catch((e) => setError(e.message || String(e)));
  const reload = (res) => { setSample(res || null); setReleases(null); load(Boolean(res?.created?.length)); };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!selected) return;
    setReport(null);
    invoke('checkRelease', { versionId: selected.value })
      .then(setReport)
      .catch((e) => setError(e.message || String(e)));
  }, [selected, stores]);

  if (error) return <SectionMessage appearance="error" title="Umpire could not load this release"><Text>{error}</Text></SectionMessage>;
  if (!releases) return <Spinner label="Loading releases" />;
  if (!releases.length) {
    return (
      <Stack space="space.200">
        <EmptyState
          header="No releases yet"
          description="Create a release (fix version) in this project and add work items to it, and Umpire checks them against App Store and Google Play rules. Or add five sample stories to see how it works."
        />
        <Inline alignInline="center"><SampleButton onDone={reload} /></Inline>
        <SampleMessage sample={sample} />
      </Stack>
    );
  }

  // Riskiest first.
  const order = { 'at-risk': 0, planned: 1, ready: 2, 'no-rules': 3, bug: 4 };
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
          : it.result === 'planned' ? <Text>Finish {it.toFinish.join(', ')}</Text>
          : <Text>{it.result === 'ready' ? `Planned: ${it.capabilities.join(', ').toLowerCase()}${it.notApplicable?.length ? `. Not applicable: ${it.notApplicable.join(', ').toLowerCase()}` : ''}` : '—'}</Text> },
      ],
    }));

  return (
    <Stack space="space.300">
      <Inline space="space.400" shouldWrap>
        <Stack space="space.050">
          <Text>Release</Text>
          <Box xcss={narrow}>
            <Select
              inputId="release"
              options={releases.map((r) => ({ label: `${r.name}${r.released ? ' (released)' : ''}`, value: r.id }))}
              value={selected}
              onChange={setSelected}
            />
          </Box>
        </Stack>
        <StoreSetting stores={stores} onSaved={setStores} />
      </Inline>
      <SampleMessage sample={sample} />

      {!report ? <Spinner label="Checking the release" /> : (
        <Stack space="space.300">
          <Inline space="space.200" shouldWrap>
            <Tile value={report.atRisk} label="Review risk" appearance="moved" />
            {report.planned > 0 && <Tile value={report.planned} label="Planned" appearance="inprogress" />}
            <Tile value={report.ready} label="Review ready" appearance="success" />
            <Tile value={report.untouched} label="No store rules" appearance="default" />
            <Tile value={report.items.reduce((n, i) => n + i.gaps.length, 0)} label="things still to plan" />
            {report.bugs > 0 && <Tile value={report.bugs} label="bug reports skipped" />}
          </Inline>
          {report.atRisk === 0 && (report.planned || 0) + report.ready > 0 && (
            <SectionMessage appearance="success" title={`${selected.label} has no unplanned store review gaps`}>
              <Text>{report.planned ? 'Every rule this release triggers is planned. Finish the store sub-tasks before you submit.' : 'Every rule this release triggers is planned and its store sub-tasks are done.'}</Text>
            </SectionMessage>
          )}
          {report.atRisk + (report.planned || 0) + report.ready === 0 && !sample && (
            <SectionMessage appearance="information" title="Nothing in this release touches a store rule Umpire tracks">
              <Text>To see Umpire at work, add five sample stories to this project: login, AI, purchases, a community feed, and one that triggers no rules.</Text>
              <SampleButton onDone={reload} />
            </SectionMessage>
          )}
          <DynamicTable head={head} rows={rows} emptyView="No work items in this release yet." />
          <PrivacySection privacy={report.privacy} />
          <Text>Checking {stores.map(storeName).join(' and ')}. Rules are our own summaries; the store's wording on the linked page is what counts.</Text>
        </Stack>
      )}
    </Stack>
  );
}

const EXAMPLES = [
  ['Google login', 'Sign in with Google so users can sync their recipes'],
  ['AI assistant', 'AI recipe assistant: users take pantry photos and we send them to the OpenAI API'],
  ['Subscription', 'Premium recipe packs with a monthly subscription'],
  ['Community feed', 'Community feed where users post photos and comment on each other\'s dishes'],
];

// Check a feature description without creating a work item.
function TryTab() {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const run = async (value) => {
    const t = value ?? text;
    if (!t.trim()) return;
    setBusy(true); setError(null);
    try {
      setResult(await invoke('tryFeature', { text: t }));
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stack space="space.200">
      <Text>Describe a feature the way you would in a work item. Umpire shows the store rules it triggers before anyone writes the ticket.</Text>
      <TextArea placeholder="For example: Sign in with Google, and users can delete their account in settings" value={text} onChange={(e) => setText(e.target.value)} />
      <Inline space="space.100" alignBlock="center" shouldWrap>
        <LoadingButton appearance="primary" isLoading={busy} isDisabled={!text.trim()} onClick={() => run()}>Check</LoadingButton>
        <Text>or try:</Text>
        <ButtonGroup>
          {EXAMPLES.map(([label, ex]) => (
            <Button key={label} appearance="subtle" spacing="compact" onClick={() => { setText(ex); run(ex); }}>{label}</Button>
          ))}
        </ButtonGroup>
      </Inline>
      {error && <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>}
      {result && (
        <Stack space="space.150">
          <Inline space="space.100" alignBlock="center" shouldWrap>
            <Lozenge appearance={result.status === 'no-rules' && result.hints?.length ? 'new' : RESULT[result.status].appearance} isBold>{result.status !== 'no-rules' ? RESULT[result.status].label : result.hints?.length ? 'Need more detail' : 'No store rules triggered'}</Lozenge>
            {result.subtasks.length > 0 && <Text>{result.subtasks.length} thing{result.subtasks.length === 1 ? '' : 's'} to plan</Text>}
          </Inline>
          {result.capabilities.length > 0 && (
            <TagGroup>{result.capabilities.map((c) => <Tag key={c.id} text={c.label} />)}</TagGroup>
          )}
          {result.findings.map((f) => <Finding key={f.ruleId} f={f} />)}
          {result.status === 'no-rules' && !result.hints?.length && <Text>Nothing here touches a store review rule we track. See the rules tab for what Umpire looks for.</Text>}
          <Hints hints={result.hints} onTry={(ex) => { setText(ex); run(ex); }} />
        </Stack>
      )}
    </Stack>
  );
}

const rulesHead = {
  cells: [
    { key: 'rule', content: 'Rule', width: 26 },
    { key: 'when', content: 'Applies when the work adds', width: 22 },
    { key: 'plan', content: 'What to plan', width: 40 },
    { key: 'checked', content: 'Wording checked', width: 12 },
  ],
};

// Every rule Umpire tracks, with links to the official pages.
function RulesTab() {
  const [rules, setRules] = useState(null);
  useEffect(() => { invoke('rules').then(setRules); }, []);
  if (!rules) return <Spinner label="Loading rules" />;
  const rows = rules.map((r) => ({
    key: r.id,
    cells: [
      { key: 'rule', content: <Stack space="space.025"><Lozenge appearance={r.store === 'apple' ? 'new' : 'inprogress'}>{storeName(r.store)}</Lozenge><Link href={r.url} openNewTab>{r.section}</Link></Stack> },
      { key: 'when', content: <Text>{r.triggers.join(', ')}</Text> },
      { key: 'plan', content: <Text>{r.requirements.join(' · ')}</Text> },
      { key: 'checked', content: <Text>{r.checked || '—'}</Text> },
    ],
  }));
  return (
    <Stack space="space.200">
      <Text>{rules.length} App Store and Google Play rules, each linked to the official page and re-checked on the date shown. Summaries are Umpire's wording; the store's page is what counts.</Text>
      <DynamicTable head={rulesHead} rows={rows} />
    </Stack>
  );
}

const App = () => (
  <Tabs id="umpire-tabs">
    <TabList>
      <Tab>Release check</Tab>
      <Tab>Try a feature</Tab>
      <Tab>Rules we track</Tab>
    </TabList>
    <TabPanel><Box xcss={panel}><ReleaseTab /></Box></TabPanel>
    <TabPanel><Box xcss={panel}><TryTab /></Box></TabPanel>
    <TabPanel><Box xcss={panel}><RulesTab /></Box></TabPanel>
  </Tabs>
);

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
