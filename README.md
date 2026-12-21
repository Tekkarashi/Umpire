# Review Ready

A Forge app for Jira that checks work items against App Store and Google Play review rules while the work is still being planned, not after the build is rejected.

Built for Codegeist 2026.

## What it does

- **Issue panel.** Spots features that trigger store rules (social login, user accounts, AI, purchases, user content, location, tracking) and shows what the item has not planned for yet, with a link to the official rule.
- **Add sub-tasks.** One click adds a sub-task for every gap, labelled `review-ready`.
- **Release page.** A Review Ready tab on the project lists every work item in a release with its store risk. It also lists the App Store privacy label and Google Play Data safety entries the release's features likely add.
- **Store gate.** A workflow validator blocks "Ready for store" while gaps are unplanned or store sub-tasks are open.
- **AI tools (MCP) and a Rovo agent.** Five tools: Get store requirements, Check work item, Check release, Explain rejection, Get privacy changes. Rovo uses them in Jira chat; Claude, ChatGPT or Cursor can use them through the Atlassian MCP server at `https://mcp.atlassian.com/forge/f2d2de10-1d03-441f-b5ce-0e4235ccd0dd` once a site admin turns the app's tools on.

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
