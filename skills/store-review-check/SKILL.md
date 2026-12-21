---
name: store-review-check
description: Check planned mobile app features, Jira work items and Jira releases against App Store and Google Play review rules, explain store rejections, and list privacy label and Data safety changes. Use when someone plans a feature that adds login, payments, subscriptions, AI, user content, location, camera, tracking, health or kids features, asks whether a release is ready for the store, or pastes a rejection.
allowed-tools: get-store-requirements check-work-item check-release explain-rejection get-privacy-changes
license: MIT
---

# Store review check

Umpire knows which App Store Review Guidelines and Google Play policies a feature triggers, and what the team must plan so review passes. Use its tools; never state a rule, guideline number or link that a tool did not return.

## Pick the tool

| The person... | Call | Inputs |
|---|---|---|
| describes a feature in words ("Sign in with Google", "AI chat that reads photos") | `get-store-requirements` | `feature`, optional `details`, optional `stores` ("App Store", "Google Play" or "both") |
| names a Jira work item (MOBL-58) | `check-work-item` | `issueKey` (in Jira, leave empty for the item being viewed) |
| asks if a release is ready for the store | `check-release` | `projectKey` (in Jira, leave empty for the project being viewed), optional `release` (defaults to the next unreleased version) |
| pastes a rejection message or a guideline number ("Guideline 5.1.1(v)") | `explain-rejection` | `rejection` |
| asks what changes on the App Store privacy label or Google Play Data safety form | `get-privacy-changes` | `projectKey`, optional `release` |

## Read the result

- `status` / `verdict`: lead your answer with it in one line: at risk (gaps not planned), planned (gaps planned, store sub-tasks not done), ready, or no store rules triggered. `plannedNotDone` lists the work items still finishing their store sub-tasks.
- `rules[].missing`: what the team has not planned yet. Give each with its store and rule, for example "App Store 4.8: offer an equivalent login such as Sign in with Apple".
- `rules[].url`: the only link to give for that rule. Copy it exactly.
- `readyForStoreGate`: "blocked" means moving the item to the "Ready for store" status will fail until the gaps are planned and their sub-tasks are done.
- Bug reports are skipped on purpose: Umpire checks new and changed features. Say so if a bug comes back with no rules.
- Requirements a person marked "Not applicable" in Jira count as planned; mention the reason if the tool returns it.

## Next step to suggest

Open the Umpire panel on the work item in Jira and click "Add sub-tasks", or mark a requirement "Not applicable" with a reason if it truly doesn't apply.

## Limits

The rule summaries are Umpire's wording; the store's own page is what counts. Umpire tracks the rules listed in its README, not every guideline. It gives guidance, not legal advice.
