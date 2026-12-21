// Builds eval/snapshot.json: which real GitHub issues the evaluation uses.
// Needs the GitHub CLI (gh) signed in. Issue text is not stored in the repo;
// run.mjs downloads it into eval/.cache the first time.
//   node eval/fetch.mjs   (only to rebuild the snapshot; the committed one is what RESULTS.md used)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const TUNE = ['mastodon/mastodon-android', 'element-hq/element-x-android', 'nextcloud/android', 'home-assistant/android',
  'organicmaps/organicmaps', 'AntennaPod/AntennaPod', 'bitwarden/android', 'Automattic/pocket-casts-android',
  'wordpress-mobile/WordPress-Android', 'immich-app/immich', 'duckduckgo/Android', 'mastodon/mastodon-ios'];
const HOLDOUT = ['thunderbird/thunderbird-android', 'tuskyapp/Tusky', 'owncloud/android', 'florisboard/florisboard',
  'streetcomplete/StreetComplete', 'osmandapp/OsmAnd', 'TeamNewPipe/NewPipe', 'openfoodfacts/smooth-app',
  'kiwix/kiwix-android', 'ankidroid/Anki-Android'];

const gh = (args) => JSON.parse(execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 << 20 }));
const list = (repo) => gh(['issue', 'list', '-R', repo, '--state', 'all', '--limit', '40', '--json', 'url,title,author,labels'])
  .map((i) => ({ url: i.url, title: i.title, bot: Boolean(i.author?.is_bot), labels: i.labels.map((l) => l.name) }));

const snapshot = { taken: new Date().toISOString().slice(0, 10), tune: {}, holdout: {} };
for (const r of TUNE) snapshot.tune[r] = list(r);
for (const r of HOLDOUT) snapshot.holdout[r] = list(r);
fs.writeFileSync(new URL('./snapshot.json', import.meta.url), JSON.stringify(snapshot, null, 1));
console.log('tune', Object.values(snapshot.tune).flat().length, 'holdout', Object.values(snapshot.holdout).flat().length);
