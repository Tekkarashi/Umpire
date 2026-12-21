// "Say more" hints for vague descriptions such as "Make it AI native".
// Umpire's rules need context to fire (see rulebook.js), so a short idea often
// triggers nothing. When the text touches a topic but not enough to name a rule,
// a hint asks the one question that decides it and gives an example that does.
// Hints are shown in the panel and in "Try a feature" only. They never change a
// status, the sidebar or the store gate.

export const HINTS = [
  {
    id: 'ai',
    topic: 'AI',
    when: /\b(ai|a\.i\.|artificial intelligence|machine learning|ml|neural|copilot|agents?|agentic|smart (assistant|replies|suggestions|search))\b/i,
    unless: ['generativeAi', 'thirdPartyAiData'],
    ask: 'What does the AI make, and does user data go to an outside AI provider? Apple and Google both have rules for AI output and for sending personal data to a third-party AI.',
    example: 'AI assistant answers cooking questions; we send the user\'s messages to the OpenAI API',
  },
  {
    id: 'data',
    topic: 'User data',
    when: /\b((user|personal|customer)'?s? data|data (storage|collection|sync)|(store|save|sync|back ?up|upload)s? (the )?(user'?s? )?(data|notes|files|history|progress)|cloud (sync|storage|backup)|analytics)\b/i,
    unless: ['accounts', 'thirdPartyAiData', 'tracking'],
    ask: 'Storing data on the phone has no review rule. It matters once data leaves the phone: then the App Store privacy label and Google Play\'s Data safety form must list it, and accounts must be deletable. Say what is stored and where.',
    example: 'Users create an account so their notes sync to our server',
  },
  {
    id: 'money',
    topic: 'Payments',
    when: /\b(monetiz\w*|monetis\w*|make money|charge (users|for)|premium|paid|pricing|payments?|checkout|sell|tips?|donat\w*)\b/i,
    unless: ['digitalPurchase', 'subscription', 'lootBox'],
    ask: 'What are people paying for? Digital content or features used in the app must go through Apple In-App Purchase and Google Play Billing; physical goods and real-world services don\'t.',
    example: 'Pro plan unlocks all recipes with a monthly subscription',
  },
  {
    id: 'ads',
    topic: 'Ads',
    when: /\b(ads|adverts?|advertising|admob|ad network|personali[sz]ed ads)\b/i,
    unless: ['tracking'],
    ask: 'Will ads be personalised using data from other apps? Tracking across apps needs Apple\'s App Tracking Transparency prompt.',
    example: 'Show personalised ads using the advertising ID',
  },
  {
    id: 'social',
    topic: 'Sharing between users',
    when: /\b(social|community|friends|followers|chat|comments?|feed|share with (others|friends))\b/i,
    unless: ['ugc'],
    ask: 'Can users see what other users post or send? Then Apple wants filtering, reporting, blocking and contact details.',
    example: 'Community feed where users post photos and comment on them',
  },
  {
    id: 'location',
    topic: 'Location',
    when: /\b(maps?|location|nearby|directions|where (i am|they are|you are))\b/i,
    unless: ['location', 'backgroundLocation'],
    ask: 'Does the app read where the user is? Location needs a clear permission prompt, and tracking in the background has stricter rules.',
    example: 'Show restaurants near the user\'s current location',
  },
  {
    id: 'push',
    topic: 'Notifications',
    when: /\b(notifications?|push|reminders?|alerts?)\b/i,
    unless: ['pushMarketing'],
    ask: 'Are any notifications promotional, like offers or deals? Those need opt-in. Ordinary reminders don\'t trigger a rule.',
    example: 'Push notifications with weekly deals and promotions',
  },
  {
    id: 'photos',
    topic: 'Camera or photos',
    when: /\b(photos?|pictures?|images?|scan\w*|video)\b/i,
    unless: ['camera'],
    ask: 'Does it use the camera or the photo library? Each permission needs a clear purpose and must work if the user says no.',
    example: 'Users take a photo of their receipt',
  },
  {
    id: 'kids',
    topic: 'Children',
    when: /\b(kids?|children|child|students?|school|family)\b/i,
    unless: ['kids'],
    ask: 'Is it aimed at children? Then the Kids category and children\'s privacy rules apply.',
    example: 'A kids mode designed for children under 13',
  },
  {
    id: 'health',
    topic: 'Health',
    when: /\b(health|fitness|workouts?|steps|sleep|diet|nutrition|wellness)\b/i,
    unless: ['health'],
    ask: 'Does it show health readings or give health advice? Those need a disclaimer and an explanation of how figures are calculated.',
    example: 'Track calories and heart rate after each workout',
  },
];

// text: the description that was checked. found: capability ids it already triggered.
export function hintsFor(text, found = []) {
  const have = new Set(found);
  return HINTS
    .filter((h) => h.when.test(text) && !h.unless.some((id) => have.has(id)))
    .map(({ id, topic, ask, example }) => ({ id, topic, ask, example }));
}
