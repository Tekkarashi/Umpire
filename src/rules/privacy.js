// Privacy declarations a release may need to update.
// Apple asks for an App Privacy label, Google Play for a Data safety form. Each feature
// Review Ready detects usually adds data types to them. Data type names are copied word
// for word from the official pages (checked 2026-12-21); the notes are our own wording.

export const PRIVACY_FORMS = {
  apple: {
    title: 'App Store privacy label',
    url: 'https://developer.apple.com/app-store/app-privacy-details/',
    checked: '2026-12-21',
  },
  google: {
    title: 'Google Play Data safety form',
    url: 'https://support.google.com/googleplay/android-developer/answer/10787469',
    checked: '2026-12-21',
  },
};

// Apple's own data type list, for tests and for anyone extending the map.
export const APPLE_DATA_TYPES = [
  'Name', 'Email Address', 'Phone Number', 'Physical Address', 'Other User Contact Info',
  'Health', 'Fitness', 'Payment Info', 'Credit Info', 'Other Financial Info',
  'Precise Location', 'Coarse Location', 'Sensitive Info', 'Contacts',
  'Emails or Text Messages', 'Photos or Videos', 'Audio Data', 'Gameplay Content',
  'Customer Support', 'Other User Content', 'Browsing History', 'Search History',
  'User ID', 'Device ID', 'Purchase History', 'Product Interaction', 'Advertising Data',
  'Other Usage Data', 'Crash Data', 'Performance Data', 'Other Diagnostic Data',
  'Environment Scanning', 'Hands', 'Head', 'Other Data Types',
];

// Google's own data type list.
export const GOOGLE_DATA_TYPES = [
  'Approximate location', 'Precise location', 'Name', 'Email address', 'User IDs', 'Address',
  'Phone number', 'Race and ethnicity', 'Political or religious beliefs', 'Sexual orientation',
  'Other info', 'User payment info', 'Purchase history', 'Credit score', 'Other financial info',
  'Health info', 'Fitness info', 'Emails', 'SMS or MMS', 'Other in-app messages', 'Photos',
  'Videos', 'Voice or sound recordings', 'Music files', 'Other audio files', 'Files and docs',
  'Calendar events', 'Contacts', 'App interactions', 'In-app search history', 'Installed apps',
  'Other user-generated content', 'Other actions', 'Web browsing history', 'Crash logs',
  'Diagnostics', 'Other app performance data', 'Device or other IDs',
];

const LINKED = 'Usually linked to the user\'s identity.';

// capability id (see CAPABILITIES in rulebook.js) -> data types it usually adds.
// Capabilities with nothing to declare (kids, push marketing) are left out on purpose.
export const PRIVACY_MAP = {
  thirdPartyLogin: {
    apple: [
      { dataType: 'Name', note: 'Login providers usually share the user\'s name. ' + LINKED },
      { dataType: 'Email Address', note: 'Login providers usually share the email address. ' + LINKED },
      { dataType: 'User ID', note: LINKED },
    ],
    google: [
      { dataType: 'Name', note: 'Login providers usually share the user\'s name.' },
      { dataType: 'Email address', note: 'Login providers usually share the email address.' },
      { dataType: 'User IDs', note: 'An account ID or account name.' },
    ],
  },
  accounts: {
    apple: [
      { dataType: 'Email Address', note: 'If sign-up asks for an email. ' + LINKED },
      { dataType: 'User ID', note: 'An account ID or user name. ' + LINKED },
    ],
    google: [
      { dataType: 'Email address', note: 'If sign-up asks for an email.' },
      { dataType: 'User IDs', note: 'An account ID or account name.' },
    ],
  },
  ugc: {
    apple: [{ dataType: 'Other User Content', note: 'Posts, comments or uploads users create.' }],
    google: [{ dataType: 'Other user-generated content', note: 'Posts, comments or uploads users create.' }],
  },
  generativeAi: {
    apple: [{ dataType: 'Other User Content', note: 'Prompts and messages users type to the AI feature.' }],
    google: [{ dataType: 'Other user-generated content', note: 'Prompts and messages users type to the AI feature.' }],
  },
  thirdPartyAiData: {
    apple: [{ dataType: 'Other User Content', note: 'Sent to a third-party AI provider. Declare every data type you send, and that it is shared with that provider.' }],
    google: [{ dataType: 'Other user-generated content', note: 'Sent to a third-party AI provider. Mark every data type you send as shared.' }],
  },
  digitalPurchase: {
    apple: [{ dataType: 'Purchase History', note: 'Apple says payment details entered outside your app (as with In-App Purchase) are not collected by you.' }],
    google: [{ dataType: 'Purchase history', note: 'Purchases or transactions the user makes.' }],
  },
  subscription: {
    apple: [{ dataType: 'Purchase History', note: 'Subscription purchases count as purchase history.' }],
    google: [{ dataType: 'Purchase history', note: 'Subscription purchases count as purchase history.' }],
  },
  lootBox: {
    apple: [{ dataType: 'Purchase History', note: 'Paid random rewards are purchases.' }],
    google: [{ dataType: 'Purchase history', note: 'Paid random rewards are purchases.' }],
  },
  location: {
    apple: [{ dataType: 'Precise Location', note: 'Use Coarse Location instead if the app only needs approximate location.' }],
    google: [{ dataType: 'Precise location', note: 'Use Approximate location instead if the app only needs approximate location.' }],
  },
  backgroundLocation: {
    apple: [{ dataType: 'Precise Location', note: 'Collected in the background too.' }],
    google: [{ dataType: 'Precise location', note: 'Collected in the background too.' }],
  },
  camera: {
    apple: [{ dataType: 'Photos or Videos', note: 'If photos or videos leave the device.' }],
    google: [{ dataType: 'Photos', note: 'If photos leave the device. Add Videos if the app records video.' }],
  },
  tracking: {
    apple: [{ dataType: 'Device ID', note: 'Such as the advertising identifier. Also mark each data type used for tracking.' }],
    google: [{ dataType: 'Device or other IDs', note: 'Such as the advertising identifier.' }],
  },
  health: {
    apple: [{ dataType: 'Health', note: 'Only if the app collects health or medical data.' }],
    google: [{ dataType: 'Health info', note: 'Only if the app collects health or medical data.' }],
  },
};

// report: the result of checkRelease(items) from matcher.js.
// Returns { apple: [{ dataType, because: ['KEY (feature, feature)'], note }], google: [...] },
// one entry per data type, listing every work item behind it.
// "AI-generated content" stays as is; "User accounts" becomes "user accounts".
const lowerFirst = (label) => (/^[A-Z]{2}/.test(label) ? label : label.charAt(0).toLowerCase() + label.slice(1));

export function privacyChanges(report) {
  const out = {};
  for (const store of Object.keys(PRIVACY_FORMS)) {
    const byType = new Map();
    for (const item of report?.items || []) {
      for (const cap of item.capabilities || []) {
        for (const entry of PRIVACY_MAP[cap.id]?.[store] || []) {
          if (!byType.has(entry.dataType)) {
            byType.set(entry.dataType, { dataType: entry.dataType, items: new Map(), notes: [] });
          }
          const row = byType.get(entry.dataType);
          if (!row.items.has(item.key)) row.items.set(item.key, []);
          const features = row.items.get(item.key);
          if (!features.includes(lowerFirst(cap.label))) features.push(lowerFirst(cap.label));
          // Keep each sentence once when several features add the same data type.
          for (const sentence of (entry.note || '').split(/(?<=\.)\s+/).filter(Boolean)) {
            if (!row.notes.includes(sentence)) row.notes.push(sentence);
          }
        }
      }
    }
    out[store] = [...byType.values()].map(({ dataType, items, notes }) => ({
      dataType,
      because: [...items].map(([key, features]) => `${key} (${features.join(', ')})`),
      note: notes.join(' '),
    }));
  }
  return out;
}
