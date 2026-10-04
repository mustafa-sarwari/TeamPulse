# TeamPulse — teams, tasks and relationship-safe updates

A task board for organizing work by team. Create a team, add tasks, and move work from To do through In progress to Done.

**Demo status:** Local full-stack app; no cloud deployment required.

![Main application interface](docs/screenshots/main.png)

![Saved result of the workflow](docs/screenshots/saved.png)

[Watch the short local demo](docs/demos/walkthrough.mp4) · [Repeat the demo](docs/DEMO.md)

## Main workflow

Create a team → add a task → change its status → reopen the board to see the saved change.

## Architecture and decisions

HTML, CSS and browser JavaScript → same-origin Node.js 24 HTTP API → SQLite records and account sessions.

- Tasks must reference a team belonging to the signed-in account.
- Renaming a team updates its related tasks in the same transaction. Deleting a team with tasks is rejected to prevent orphaned records.
- The board offers status changes; the account workspace adds priority, due dates, search and activity.

Accounts use salted scrypt password hashes and expiring HttpOnly sessions. The shared account/API foundation is reused across these portfolio applications; the domain behavior above is specific to this project.

## Run locally

Use Node.js 24. From this repository in PowerShell:

```powershell
npm run start:api
```

Open http://localhost:4000. Choose **Sign in · Account**, then **Create an account**. Use a password of 12–128 characters. The first account receives owner access; later accounts receive member access. Saved local data lives in the ignored `.data/` directory.

## Verification

```powershell
npm run test:api
```

The backend suite exercises account security and the application’s domain workflow. See [GitHub Actions](.github/workflows/fullstack.yml) and [backend reference](docs/backend.md). Capture details and their limits are recorded in [the demo guide](docs/DEMO.md).

## Limits

This is a local task application. It does not implement live multi-user collaboration, WebSockets, Firestore or AI insights.

Built and maintained by [Mustafa Sarwari](https://github.com/mustafa-sarwari). Existing source credits and licenses are preserved.
