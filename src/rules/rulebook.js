// Umpire rule book.
// Each rule is triggered by a capability found in a Jira work item, then lists what the
// work item must also plan for. Wording is our own paraphrase. Always link to the source.
// `verified` = wording and link checked against the live official page (date in `checked`).
// All rules were re-checked against the live official pages on 2026-12-20.

const APPLE = 'https://developer.apple.com/app-store/review/guidelines/';

export const CAPABILITIES = {
  // Patterns need context, not single words: "subscribe to a podcast" is not a paid
  // subscription and "health check" is not a medical claim. Tested against real
  // issues from open-source apps, see eval/.
  // implies: other capabilities this one always brings (a Google login creates an account).
  thirdPartyLogin: {
    label: 'Third-party or social login',
    implies: ['accounts'],
    patterns: [/\b(sign|log)[\s-]?(in|on|up) (with|via|using) (google|facebook|twitter|x|linkedin|amazon|wechat|github|microsoft|gmail)\b/i,
      /\bcontinue with (google|facebook|github|microsoft)\b/i,
      /\b(google|facebook|gmail|social|third[\s-]party|oauth) (log[\s-]?in|sign[\s-]?(in|on|up)|auth(entication)?)\b/i],
  },
  accounts: {
    label: 'User accounts',
    patterns: [/\b(sign[\s-]?up|signup|create (an |their |a new )?accounts?|account creation|user (accounts?|registration|profiles?)|(user|account|new user) sign[\s-]?up|register (an |a new )?(account|user)s?|registration (flow|form|screen|page))\b/i,
      /\b(add|build|implement|introduce|support|new|enable)\b.{0,25}\b(log[\s-]?in|sign[\s-]?in|accounts?)\b/i,
      /\b(users?|i|they|people) can (sign|log)[\s-]?(in|up)\b/i,
      /\b((email|password|phone|passwordless|magic[\s-]link) (log[\s-]?in|sign[\s-]?(in|up))|(sign|log)[\s-]?in with (an |their |your )?(email|password|phone))\b/i],
  },
  ugc: {
    label: 'User-generated content',
    patterns: [/\b(user[\s-]generated|ugc|community (feed|posts?|forum)|forum|(direct|private|group|in[\s-]app) (messages?|messaging|chat)|chat (between|with other) users|chat(ting)? between users|comments? (section|on (posts?|stories|recipes|photos))|user (comments?|reviews?|posts?)|reviews? from users|profile photos?|share (their |your )?(recipes|photos|posts|stories)|post (photos|stories)|posting (photos|content))\b/i,
      /\busers? can (post|comment|chat|message|upload|share)\b/i],
  },
  generativeAi: {
    label: 'AI-generated content',
    patterns: [/\b(generative ai|gen[\s-]?ai|llm|large language model|chatgpt|gpt-?\d|openai|chatbot|machine learning model)\b/i,
      /\bai[\s-](generated|assistant|chat|chatbot|feature|model|powered|suggest\w*|summar\w*|recipes?|images?|writing|answers?|replies|coach|companion|tutor)\b/i,
      /\b(gemini|claude|anthropic|openai|mistral|llama) (api|model|sdk)\b/i,
      /\b(generate[sd]?|suggest(s|ed)?|write|writes|answer(s|ed)?)\b.{0,40}\b(with|using|by|via) (ai|an llm|a model)\b/i],
  },
  thirdPartyAiData: {
    label: 'Personal data sent to a third-party AI',
    patterns: [/\b(send|upload|pass|share)s?\b.{0,60}\b(to|with)\b.{0,30}\b(openai|gemini|claude|anthropic|third[\s-]party (ai|model)|external (ai|model)|llm api)\b/i,
      /\b(openai|gemini|anthropic|claude) api\b/i],
  },
  digitalPurchase: {
    label: 'Selling digital goods or subscriptions',
    patterns: [/\b(in[\s-]app[\s-]purchases?|iap|paywall|pro plan|one[\s-]time purchase|consumables?|paid (packs?|content|features?|tier|plan|version)|buy (packs?|coins|credits|gems|tokens)|purchase (packs?|coins|credits|premium)|unlock (premium|pro|all|full|paid|extra)\b|storekit|play billing|revenuecat)\b/i,
      /\bpremium\b(\s+\w+){0,2}\s+(packs?|content|features?|tier|plan|version|subscriptions?|membership|recipes?|upgrade)\b/i],
  },
  subscription: {
    label: 'Auto-renewing subscription',
    implies: ['digitalPurchase'],
    patterns: [/\b(auto[\s-]?renew\w*|(monthly|annual|yearly|weekly) (plan|subscription|billing)|(premium|paid|pro|plus) (subscriptions?|membership)|subscription (plans?|tiers?|price|pricing|paywall|purchase|billing)|subscribe to (premium|pro|plus|a plan))\b/i],
  },
  location: {
    label: 'Location access',
    patterns: [/\b((user'?s?|current|device|precise|approximate|real[\s-]time|live|gps) location|location (permission|access|services|tracking|sharing|data|updates)|(share|sharing|track|tracks|tracking) (my |their |your |the user'?s )?(live )?location|gps|geolocation|near me|nearby (users|people|stores|restaurants|places|shops|drivers))\b/i],
  },
  backgroundLocation: {
    label: 'Background location',
    patterns: [/\b(background location|track(ing)? .{0,20}in the background|always[\s-]on location|geofenc)/i],
  },
  camera: {
    label: 'Camera or photo library',
    patterns: [/\b(camera|photo library|photo picker|take (a )?(photo|picture)s?|scan(ning)? (a |the )?(qr|barcode|document|receipt|card|face|photo)|(upload|attach|pick|choose) (a |their |your )?(photo|picture|image)s?|photo upload|pantry photos?|(photo|image) gallery)\b/i],
  },
  tracking: {
    label: 'Cross-app tracking or ad attribution',
    patterns: [/\b(idfa|ad(vertising)? id|attribution sdk|appsflyer|adjust sdk|facebook sdk|meta sdk|retarget|track users across)\b/i],
  },
  pushMarketing: {
    label: 'Marketing push notifications',
    patterns: [/\bpush\b.{0,40}\b(promo|promotion|marketing|offers?|deals?|campaign)/i, /\b(promo|marketing) (push|notifications?)\b/i],
  },
  lootBox: {
    label: 'Randomised paid rewards',
    patterns: [/\b(loot ?box(es)?|gacha|mystery (box|pack)|random (rewards?|drops?))\b/i],
  },
  kids: {
    label: 'Aimed at children',
    patterns: [/\b((for|aimed at|designed for|targeting|targeted at) (kids|children|toddlers)|kids?'? (mode|category|section|profiles?|app|version)|children'?s (app|mode|content|section)|under 13|coppa|preschool(ers)?|family friendly)\b/i],
  },
  health: {
    label: 'Health or medical claims',
    patterns: [/\b(health (data|records?|conditions?|advice|claims?|metrics|app)|healthkit|health connect|medical|diagnos(e|is|es|tic)|symptom (checker|tracker|tracking)|blood (pressure|sugar|glucose)|heart rate|calories?|calorie (count|tracking)|dosage|medications?)\b/i],
  },
};

// requirement.cover = patterns that, when found in the item (summary, description,
// acceptance criteria, sub-tasks), show the requirement is already planned.
export const RULES = [
  {
    id: 'apple-4.8', store: 'apple', section: '4.8 Login Services', url: APPLE + '#login-services',
    triggers: ['thirdPartyLogin'], verified: true, checked: '2026-12-20',
    summary: 'If the app offers a third-party or social login as the main way to sign in, it must also offer an equivalent login option that limits data collection to name and email, lets users keep their email private, and does not track them for ads without consent. Sign in with Apple meets this.',
    requirements: [
      { id: 'equiv-login', text: 'Offer an equivalent privacy-focused login option (for example Sign in with Apple)',
        cover: [/sign[\s-]?in with apple/i, /apple (id|login|sign[\s-]?in)/i, /equivalent login/i] },
    ],
  },
  {
    id: 'apple-5.1.1v', store: 'apple', section: '5.1.1(v) Account Sign-In', url: APPLE + '#data-collection-and-storage',
    triggers: ['accounts'], verified: true, checked: '2026-12-20',
    summary: 'Apps that let people create an account must also let them start deleting that account from inside the app.',
    requirements: [
      { id: 'in-app-delete', text: 'Add in-app account deletion',
        cover: [/delete (my |the |your |user )?account/i, /account deletion/i, /remove (my |the )?account/i] },
    ],
  },
  {
    id: 'apple-2.1-demo', store: 'apple', section: '2.1 App Completeness (demo account)', url: APPLE + '#app-completeness',
    triggers: ['accounts'], verified: true, checked: '2026-12-20',
    summary: 'If features sit behind a login, reviewers need a working demo account (or a built-in demo mode) supplied in App Review notes.',
    requirements: [
      { id: 'demo-account', text: 'Provide a demo account or demo mode for App Review',
        cover: [/demo (account|mode|login|user)/i, /review(er)? (account|credentials)/i, /test account for (app )?review/i] },
    ],
  },
  {
    id: 'apple-1.2', store: 'apple', section: '1.2 User-Generated Content', url: APPLE + '#user-generated-content',
    triggers: ['ugc'], verified: true, checked: '2026-12-20',
    summary: 'Apps with user-generated content need a way to filter objectionable material, a way to report it with timely responses, a way to block abusive users, and published contact information. The guideline now names AI content creation apps too.',
    requirements: [
      { id: 'filter', text: 'Filter objectionable content', cover: [/\bfilter(ing)?\b/i, /moderat(e|ion)/i] },
      { id: 'report', text: 'Let users report offensive content', cover: [/\breport(ing)? (content|post|abuse|user|button)/i, /flag (content|post)/i] },
      { id: 'block', text: 'Let users block abusive users', cover: [/\bblock(ing)? (users?|accounts?)\b/i] },
      { id: 'contact', text: 'Publish contact information', cover: [/contact (info|information|email|us|details)/i, /support email/i] },
    ],
  },
  {
    id: 'apple-1.2-ai', store: 'apple', section: '1.2 User-Generated Content (AI content creation)', url: APPLE + '#user-generated-content',
    triggers: ['generativeAi'], verified: true, checked: '2026-12-20',
    summary: 'Apps that generate content with AI are named in the user-generated content guideline, so the same safeguards apply: filtering, reporting and contact information.',
    requirements: [
      { id: 'ai-filter', text: 'Filter or moderate AI output', cover: [/\bfilter(ing)?\b/i, /moderat(e|ion)/i, /safety (check|filter)/i] },
      { id: 'ai-report', text: 'Let users report AI output', cover: [/report(ing)? (ai|output|response|result|content)/i, /flag (output|response)/i] },
    ],
  },
  {
    id: 'apple-5.1.2i-ai', store: 'apple', section: '5.1.2(i) Data Use and Sharing (third-party AI)', url: APPLE + '#data-use-and-sharing',
    triggers: ['thirdPartyAiData'], verified: true, checked: '2026-12-20',
    summary: 'Before sharing personal data with third parties, including third-party AI, the app must clearly disclose where the data goes and get explicit permission. Added to the guidelines in November 2025.',
    requirements: [
      { id: 'ai-disclose', text: 'Disclose which AI provider receives the data',
        cover: [/disclos(e|ure)/i, /tell (the )?users? (that|where)/i] },
      { id: 'ai-consent', text: 'Ask for explicit permission before sending data',
        cover: [/consent/i, /opt[\s-]?in/i, /ask (for )?permission/i, /explicit permission/i] },
    ],
  },
  {
    id: 'apple-3.1.1', store: 'apple', section: '3.1.1 In-App Purchase', url: APPLE + '#in-app-purchase',
    triggers: ['digitalPurchase'], verified: true, checked: '2026-12-20',
    summary: 'Unlocking digital features or content must use In-App Purchase, and restorable purchases need a restore mechanism. US storefront has link-out exceptions, see 3.1.1(a).',
    requirements: [
      { id: 'iap', text: 'Sell digital content through In-App Purchase',
        cover: [/in[\s-]app purchase/i, /\biap\b/i, /storekit/i, /revenuecat/i] },
      { id: 'restore', text: 'Add a Restore Purchases option',
        cover: [/restore (purchases?|button)/i] },
    ],
  },
  {
    id: 'apple-3.1.2', store: 'apple', section: '3.1.2 Subscriptions', url: APPLE + '#subscriptions',
    triggers: ['subscription'], verified: true, checked: '2026-12-20',
    summary: 'Auto-renewing subscriptions must give ongoing value and clearly explain what users get, the price and the renewal terms before they pay.',
    requirements: [
      { id: 'sub-terms', text: 'Show price, period and renewal terms on the paywall',
        cover: [/renewal terms/i, /(price|pricing) (and|&) (period|terms)/i, /auto[\s-]?renew(al)? (terms|disclosure)/i] },
    ],
  },
  {
    id: 'apple-3.1.1-loot', store: 'apple', section: '3.1.1 In-App Purchase (loot boxes)', url: APPLE + '#in-app-purchase',
    triggers: ['lootBox'], verified: true, checked: '2026-12-20',
    summary: 'Apps offering randomised paid items must disclose the odds of receiving each type of item before purchase.',
    requirements: [
      { id: 'odds', text: 'Show the odds for each item before purchase', cover: [/\bodds\b/i, /drop rates?/i, /probabilit/i] },
    ],
  },
  {
    id: 'apple-5.1.1-purpose', store: 'apple', section: '5.1.1 Data Collection and Storage (permission requests)', url: APPLE + '#data-collection-and-storage',
    triggers: ['location', 'camera'], verified: true, checked: '2026-12-20',
    summary: 'Requests for access to sensitive data such as location or photos need a clear purpose string, and the app should keep working sensibly when the user says no.',
    requirements: [
      { id: 'purpose', text: 'Write a clear purpose string for the permission prompt',
        cover: [/purpose string/i, /usage description/i, /permission (prompt|copy|text)/i] },
      { id: 'denied', text: 'Handle the user denying permission',
        cover: [/(deny|denied|declin)/i, /without (the )?permission/i] },
    ],
  },
  {
    id: 'apple-5.1.2-att', store: 'apple', section: '5.1.2 Data Use and Sharing (tracking)', url: APPLE + '#data-use-and-sharing',
    triggers: ['tracking'], verified: true, checked: '2026-12-20',
    summary: 'Tracking users across other companies\' apps and websites needs permission through the App Tracking Transparency prompt.',
    requirements: [
      { id: 'att', text: 'Request tracking permission with App Tracking Transparency',
        cover: [/app tracking transparency/i, /\batt (prompt|permission)/i, /tracking permission/i] },
    ],
  },
  {
    id: 'apple-4.5.4', store: 'apple', section: '4.5.4 Push Notifications', url: APPLE + '#4.5.4',
    triggers: ['pushMarketing'], verified: true, checked: '2026-12-20',
    summary: 'Push notifications must not be required to use the app, and promotional pushes need the user to opt in, with a way to opt out inside the app.',
    requirements: [
      { id: 'push-optin', text: 'Ask users to opt in to promotional notifications, with an in-app opt-out',
        cover: [/opt[\s-]?(in|out)/i, /notification (settings|preferences)/i] },
    ],
  },
  {
    id: 'apple-1.4.1', store: 'apple', section: '1.4.1 Physical Harm (medical)', url: APPLE + '#1.4.1',
    triggers: ['health'], verified: true, checked: '2026-12-20',
    summary: 'Medical or health apps get extra scrutiny: data and methods behind measurements must be disclosed, and apps should remind users to check with a doctor.',
    requirements: [
      { id: 'med-disclaimer', text: 'Add a disclaimer and explain how figures are calculated',
        cover: [/disclaimer/i, /consult (a |your )?(doctor|physician)/i, /methodology/i] },
    ],
  },
  {
    id: 'apple-1.3-kids', store: 'apple', section: '1.3 Kids Category / 5.1.4 Kids', url: APPLE + '#kids-category',
    triggers: ['kids'], verified: true, checked: '2026-12-20',
    summary: 'Apps for children have strict limits on third-party analytics and advertising, and links or purchases must sit behind a parental gate.',
    requirements: [
      { id: 'parental-gate', text: 'Put links and purchases behind a parental gate', cover: [/parental gate/i, /parent(al)? (check|approval)/i] },
      { id: 'no-3p-ads', text: 'Remove third-party ads and analytics from kids flows', cover: [/no (third[\s-]party )?(ads|analytics)/i, /kids?[\s-]safe sdk/i] },
    ],
  },

  // Google Play
  {
    id: 'play-account-deletion', store: 'google', section: 'Account deletion requirements',
    url: 'https://support.google.com/googleplay/android-developer/answer/13327111',
    triggers: ['accounts'], verified: true, checked: '2026-12-20',
    summary: 'Apps that let users create accounts must let them request account deletion inside the app and from a web link, and declare that link in the Data safety form.',
    requirements: [
      { id: 'play-in-app-delete', text: 'Add in-app account deletion',
        cover: [/delete (my |the |your |user )?account/i, /account deletion/i] },
      { id: 'play-web-delete', text: 'Publish a web page where users can request deletion',
        cover: [/(web|website|online) (link|page|form) .{0,30}delet/i, /delet.{0,30}(web|website) (link|page|form)/i] },
    ],
  },
  {
    id: 'play-ai-content', store: 'google', section: 'AI-Generated Content policy',
    url: 'https://support.google.com/googleplay/android-developer/answer/13985936',
    triggers: ['generativeAi'], verified: true, checked: '2026-12-20',
    summary: 'Apps that generate content with AI must let users report or flag offensive output from inside the app, and must not generate restricted content.',
    requirements: [
      { id: 'play-ai-report', text: 'Add in-app reporting for AI output',
        cover: [/report(ing)? (ai|output|response|result|content)/i, /flag (output|response|content)/i] },
    ],
  },
  {
    id: 'play-data-safety', store: 'google', section: 'Data safety section',
    url: 'https://support.google.com/googleplay/android-developer/answer/10787469',
    triggers: ['accounts', 'location', 'camera', 'thirdPartyAiData', 'tracking'], verified: true, checked: '2026-12-20',
    summary: 'Every data type the app collects or shares must be declared accurately in the Data safety form. New collection means the form needs updating before release.',
    requirements: [
      { id: 'data-safety', text: 'Update the Data safety form for the new data collected',
        cover: [/data safety/i, /privacy label/i, /privacy nutrition/i] },
    ],
  },
  {
    id: 'play-billing', store: 'google', section: 'Payments policy (Google Play Billing)',
    url: 'https://support.google.com/googleplay/android-developer/answer/9858738',
    triggers: ['digitalPurchase'], verified: true, checked: '2026-12-20',
    summary: 'Digital goods and subscriptions in apps on Google Play generally have to be sold through Google Play Billing, with regional exceptions.',
    requirements: [
      { id: 'play-billing-use', text: 'Sell digital content through Google Play Billing',
        cover: [/play billing/i, /billing library/i, /revenuecat/i] },
    ],
  },
  {
    id: 'play-ugc', store: 'google', section: 'User Generated Content policy',
    url: 'https://support.google.com/googleplay/android-developer/answer/9876937',
    triggers: ['ugc'], verified: true, checked: '2026-12-20',
    summary: 'Apps with user-generated content need terms users accept, moderation, an in-app way to report content and users, and a way to block users.',
    requirements: [
      { id: 'play-ugc-report', text: 'Let users report content and users inside the app',
        cover: [/\breport(ing)? (content|post|abuse|user|button)/i] },
      { id: 'play-ugc-block', text: 'Let users block other users', cover: [/\bblock(ing)? (users?|accounts?)\b/i] },
    ],
  },
  {
    id: 'play-bg-location', store: 'google', section: 'Location permissions (background location)',
    url: 'https://support.google.com/googleplay/android-developer/answer/9799150',
    triggers: ['backgroundLocation'], verified: true, checked: '2026-12-20',
    summary: 'Background location needs a prominent in-app disclosure before the permission prompt and a declaration in Play Console, and is only allowed for features users clearly benefit from.',
    requirements: [
      { id: 'prominent-disclosure', text: 'Show a prominent disclosure before asking for background location',
        cover: [/prominent disclosure/i, /disclos(e|ure) .{0,30}background/i] },
      { id: 'bg-declaration', text: 'Complete the background location declaration in Play Console',
        cover: [/declaration/i, /play console/i] },
    ],
  },
  {
    id: 'play-families', store: 'google', section: 'Families policy',
    url: 'https://support.google.com/googleplay/android-developer/answer/9893335',
    triggers: ['kids'], verified: true, checked: '2026-12-20',
    summary: 'Apps aimed at children must meet the Families policy, including limits on ads and SDKs and accurate target-audience settings.',
    requirements: [
      { id: 'families-sdk', text: 'Use only Families-approved ad SDKs and set the target audience',
        cover: [/families (policy|self[\s-]certified|approved)/i, /target audience/i] },
    ],
  },
];

export function ruleById(id) {
  return RULES.find((r) => r.id === id);
}
