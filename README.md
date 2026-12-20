# Review Ready

A Forge app for Jira that checks work items against App Store and Google Play review rules while the work is still being planned, not after the build is rejected.

Built for Codegeist 2026.

## What it does

- **Issue panel.** Spots features that trigger store rules (social login, user accounts, AI, purchases, user content, location, tracking) and shows what the item has not planned for yet, with a link to the official rule.
- **Add sub-tasks.** One click adds a sub-task for every gap, labelled `review-ready`.

## How it works

- `src/rules/rulebook.js`: the rules, written in our own words and linked to the official pages. `verified: true` means the wording and link were checked on the live page on the date in `checked`.
- `src/rules/matcher.js`: pure functions that read a work item (summary, description, labels, sub-tasks, comments) and return findings. No paid AI calls.
- `src/resolvers/index.js`: reads the work item and creates sub-tasks, always as the signed-in user.
- `src/frontend/index.jsx`: the UI Kit panel.

## Develop

```
npm install
npm test
forge deploy -e development
forge install --site <your-site>.atlassian.net --product jira
```

Rule summaries are ours. The store's own wording on the linked page is what counts.
