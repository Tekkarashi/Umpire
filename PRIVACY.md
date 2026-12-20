# Review Ready privacy policy

Last updated: 21 December 2026

Review Ready is a Forge app for Jira. It runs entirely on Atlassian's Forge platform ("Runs on Atlassian").

## What the app reads

When someone opens the Review Ready panel or project page, asks the Review Ready agent or tools, or moves a work item to a status that uses the Review Ready store gate, the app reads these fields of the work items involved: summary, description, labels, sub-tasks, comments, status, work type and project. It also reads the project's releases (fix versions).

It reads them to compare the planned work with App Store and Google Play review rules. Reads happen as the person using the app, so it only sees what that person can already see. The store gate is the exception: Jira runs it as the app during a status change.

## What the app writes

The app only writes when someone clicks "Add sub-tasks". Then it creates the sub-tasks shown on screen in that person's name.

## What the app stores

Nothing. Review Ready has no database and does not use Forge storage. Every check is worked out again each time it runs.

## Where data goes

Nowhere outside Atlassian. The app makes no calls to outside servers, and it uses no paid AI service. The rule matching is plain code. Questions you ask the Review Ready agent in Rovo are handled by Atlassian Rovo under Atlassian's own terms.

If a check fails, the work item key and the error may appear in the app's Forge logs. Only the app's developers can see those logs, and Atlassian keeps them for a limited time.

## Contact

Please open an issue at https://github.com/Tekkarashi/Review-Ready/issues.
