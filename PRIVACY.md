# Umpire privacy policy

Last updated: 21 December 2026

Umpire (formerly Review Ready) is a Forge app for Jira. It runs entirely on Atlassian's Forge platform ("Runs on Atlassian").

## What the app reads

When someone opens a work item, the Umpire panel or project page, asks the Umpire agent or tools, or moves a work item to a status that uses the Umpire store gate, the app reads these fields of the work items involved: summary, description, labels, sub-tasks, comments, status, work type, project and Umpire's own "not applicable" property. It also reads the project's releases (fix versions).

It reads them to compare the planned work with App Store and Google Play review rules. Reads happen as the person using the app, so it only sees what that person can already see. Two exceptions run as the app: the store gate, which Jira runs during a status change, and the short status shown in the work item's sidebar, which is only shown to someone already viewing that work item.

## What the app writes

Only when someone clicks a button, and always in that person's name:

- **Add sub-tasks** creates the sub-tasks shown on screen.
- **Not applicable** saves the person's reason on the work item (as a work item property) and adds a comment saying what was marked and why. **Undo** removes it and adds a comment.

## What the app stores

One setting per project: which stores the project ships to (App Store, Google Play or both), kept in Forge storage under the project key. Only project admins can change it. No personal data is stored. Every check is worked out again each time it runs.

## Where data goes

Nowhere outside Atlassian. The app makes no calls to outside servers, and it uses no paid AI service. The rule matching is plain code. Questions you ask the Umpire agent in Rovo are handled by Atlassian Rovo under Atlassian's own terms.

If a check fails, the work item key and the error may appear in the app's Forge logs. Only the app's developers can see those logs, and Atlassian keeps them for a limited time.

## Contact

Please open an issue at https://github.com/Tekkarashi/Review-Ready/issues.
