# Umpire

[![Tests](https://github.com/Tekkarashi/Umpire/actions/workflows/test.yml/badge.svg)](https://github.com/Tekkarashi/Umpire/actions/workflows/test.yml)

**Umpire checks Jira work items against App Store and Google Play review rules while the work is still being planned, so a release isn't rejected after it's built.**

Built for Codegeist 2026 (formerly "Review Ready"). Runs on Atlassian: no outside servers, no paid AI.

## Install

### [➜ Install Umpire in Jira](https://developer.atlassian.com/console/install/f2d2de10-1d03-441f-b5ce-0e4235ccd0dd?signature=AYABeCcBxUelL%2FCU2jZEOBGiYGYAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBGJlRJ3W0cuCGKEQ0f3%2FouwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDDyZrh7SNrKrrQ9rygIBEIA7MxIy2SmtTQ94QTULI3Fjke9ISW8s0sfPs5R8WH5ukEJMUMoapdtWLvT%2F7GcXCVQXYUNDQTYipY76guEAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFd3eKkr8%2FujOgIsX41A9cSAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMwhGdElWPcx916L4zAgEQgDuPHfY6ypIBZDWou6Jf8jhJ7bjeyFFDPB0ENXWbbhdLiyPUBAMaYV7e1J9AENsTIDUm%2BTcL3MkzPYK%2BDAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAQZQX0SRixhmuuXv5zGSD40AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAx0BK8YBVTwGvdtiTsCARCAO2VV6NLz7%2BSRb329sJgOFoOU1U2Q7zyZgRer01ctggWVsrQFxEyBLvCWuMeXhMUnaV0MJJFXKkThWGUlAgAAAAAMAAAQAAAAAAAAAAAAAAAAAORKl2HhYVMYpsB8bNiC9oT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIfGhO8AaODAEBmd7Qa4nVUqfJIhSSplh0M8AWj%2FGFSao5C1JmHqQn56aaa7JzWZQaqG%2F6LrotifY0jmt3RDT%2BRbUE%3D&product=jira)

Works on any Jira Cloud site where you can install apps. Atlassian asks you to log in first, then choose **Get app** and pick your site. Next: [try it in about five minutes](#try-it-for-judges).

## The problem

Mobile teams find out about store rules at the worst moment: after the build is submitted. Add "Sign in with Google" and Apple expects an equivalent private login option (4.8). Add accounts and both stores expect in-app account deletion and a demo login for the reviewer (5.1.1(v), 2.1). Add an AI feature and you need moderation, reporting and consent before sending data to a third party (1.2, 5.1.2(i)). Each rejection costs days of re-review. The rules are public, but nobody re-reads them while writing tickets.

Umpire reads the ticket as it's written, says which rules it triggers and what's still unplanned, and turns each gap into a sub-task.

## What it does

| Where | What you see |
|---|---|
| **Every work item, sidebar** | A "Store review" section from Umpire with a status: `3 to plan`, `2 to finish`, `Ready`, `No rules` or `Bug`, without clicking anything. Expand it for the full check. |
| **Work item panel** | The rules the item triggers, the words that triggered them, what's planned ✅ and what isn't ⬜, and a link to each official rule. **Add sub-tasks** creates one sub-task per gap. **Not applicable** records a reason (on the item and as a comment) when a rule doesn't apply; **Undo** reverses it. It re-checks when the item is edited. |
| **Project page "Umpire"** | *Release check*: every item in a release with its status, plus the App Store privacy label and Google Play Data safety entries the release likely adds. *This project ships to*: App Store, Google Play or both (project admins). *Try a feature*: type an idea and see its rules before a ticket exists. Too vague to call ("Make it AI native")? Umpire asks the one question that decides it and offers an example to check. *Rules we track*: all 21 rules with official links and the date each was re-checked. On an empty project, **Add sample stories** sets up five realistic stories to try it on. |
| **Workflow validator "Umpire store gate"** | Blocks a transition (for example to "Ready for store") while an item has unplanned gaps or open store sub-tasks. |
| **Rovo agent "Umpire"** | Ask in Rovo chat: "Is release 3.2 in MOBL ready for the App Store?", "Apple rejected us under 5.1.1(v). What do we do?" |
| **MCP tools + skill** | Five tools (Get store requirements, Check work item, Check release, Explain rejection, Get privacy changes) for Rovo and, through Atlassian's MCP server, for Claude, ChatGPT or Cursor. [`skills/store-review-check/SKILL.md`](skills/store-review-check/SKILL.md) tells any agent which tool to use when. |

Bug reports are skipped, because fixing a bug rarely changes what the store reviews. "Check anyway" runs them.

## Does it work on real tickets?

We measured it on real issues, not demo data: [eval/RESULTS.md](eval/RESULTS.md) lists every result with a verdict. Rerun it with `node eval/run.mjs`.

- **849 recent issues from 22 open-source mobile apps** (Mastodon, Bitwarden, Nextcloud, Thunderbird, OsmAnd, AnkiDroid and others), checked as if they were Jira work items. The first version raised a store rule on **49%** of them, mostly bug reports. Umpire now raises one on **2–3%**. On 10 repositories held out until the patterns were final, **6 of 12** flags were right.
- **34 real feature tickets** found on GitHub ("Add Google sign-in", "Add login with Facebook", "Add In-App-Purchases" and others): Umpire caught the expected rules on **33 of 34**.
- Every false alarm we fixed became a regression test in [test/realworld.test.js](test/realworld.test.js). Tests run on every push (badge above).

## Try it (for judges)

About five minutes on any Jira Cloud site. Nothing to configure except the optional store gate (step 6).

1. **Install** with the link in [Install](#install). Scopes: read and write Jira work (to read items, and to create sub-tasks, comments or sample stories only when you click) and app storage (one setting per project). The first time you open Umpire, Jira may show **Allow access**: that's Forge's one-time consent for Umpire to read Jira as you.
2. **Add sample stories.** Open any project, then its **Umpire** tab (in the top tabs, or under **More**). On a project without releases, click **Add sample stories**. That creates five stories labelled `umpire-sample` (Google login, an AI assistant, in-app purchases, a community feed, and dark mode, which triggers nothing). The Release check lists them as **Sample stories**, riskiest first, with the privacy label and Data safety entries they add. You can also write your own: any work item titled like `Sign in with Google` works.
3. **Open a story**, for example "Sign in with Google".
   - The details sidebar shows a **Store review** section with a status such as `5 to plan`. Expand it for the full check.
   - Or click the **apps** button ("View app actions") under the title and choose **Umpire** to open it as a panel.
4. Click **Not applicable** next to a requirement, give a reason, then **Save**. It moves to "Already planned" with ➖, and a comment records who decided and why. **Undo** puts it back.
5. Click **Add N sub-tasks**: one sub-task per gap, labelled `umpire`. The status turns `N to finish` (planned, sub-tasks still open), and `Ready` once those sub-tasks are done.
6. **Store gate** (optional, needs a Jira admin; company-managed projects): open the project's workflow in the workflow editor, select the transition into the status you use for "ready for the store", and under **Validate details** click **+**, choose **Umpire store gate**, **Add**, then **Update workflow**. Moving an item with gaps or open store sub-tasks through that transition then fails with a message naming what's missing.
7. **Try a feature** tab: type an idea, or try the examples. Type something vague like `Make it AI native` and Umpire asks the question that decides it.
8. **Rovo** (if Rovo is on for the site): open Rovo chat, switch to the **Umpire** agent and try a conversation starter. With a work item open, "Check this work item for store review risks" checks the item you're viewing.
9. **MCP for outside agents**: once a site admin allows the app's tools for Atlassian's MCP server, they're at `https://mcp.atlassian.com/forge/f2d2de10-1d03-441f-b5ce-0e4235ccd0dd`. Give the agent `skills/store-review-check/SKILL.md`.

## How it works

```
Jira work item ─► jira.js (reads as the user) ─► matcher.js ─► rulebook.js (21 rules, official links)
                                                      │
   sidebar status · panel · project page · store gate · Rovo agent · MCP tools
```

- [`src/rules/rulebook.js`](src/rules/rulebook.js): the capabilities (social login, accounts, AI, purchases, subscriptions, user content, location, tracking, camera, kids, health and more) with context-aware patterns, and the rules they trigger. Rule summaries are in our own words; `checked` is the date the official page was last re-read.
- [`src/rules/matcher.js`](src/rules/matcher.js): pure functions. It cleans the text (drops code, links, unticked template boxes, bot footers and AI-disclosure lines), ignores negated mentions ("no chat"), detects bug reports, then compares what the item triggers with what it already plans in sub-tasks, description and comments. The same ticket always gets the same answer, and every finding shows the words it matched.
- [`src/rules/privacy.js`](src/rules/privacy.js): maps capabilities to App Store privacy label and Data safety data types.
- [`src/resolvers/index.js`](src/resolvers/index.js), [`src/tools.js`](src/tools.js), [`src/validator.js`](src/validator.js), [`src/status.js`](src/status.js): the Forge entry points. [`src/samples.js`](src/samples.js): the sample stories.
- [`src/frontend/`](src/frontend): the UI Kit (`@forge/react`) panel and project page.

Data: reads happen as the signed-in user, writes only when someone clicks, and one non-personal setting per project is kept in Forge storage. See [PRIVACY.md](PRIVACY.md).

## Limitations

- Umpire matches words. It can miss a feature described in unusual terms, and it can raise a rule on text that only mentions a feature: on held-out repos about half the flags were right. "Not applicable" dismisses one in a click and records why. We chose explainable, repeatable matching over an LLM so the same ticket always gets the same answer and no ticket text leaves Atlassian.
- It covers 21 common rules, not the full guidelines. The rule summaries are ours; the store's own page, linked from every finding, is what counts. It gives guidance, not a promise of approval.
- It only reads what's written in Jira. If the plan lives somewhere else, Umpire won't see it.
- Outside agents can use the MCP tools only after a site admin allows them.

## Develop

```
npm install
npm test
forge deploy -e development
forge install --site <your-site>.atlassian.net --product jira
node eval/run.mjs   # the first run needs the GitHub CLI signed in, to download issue text
```

Not affiliated with Apple or Google. See [TERMS.md](TERMS.md).
