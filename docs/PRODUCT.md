# Product brief — v0.2.0

**Problem:** A developer needs a simple, fast personal task list without complex project administration.

**Goal:** A user can create a task, prioritize it and mark it complete in a few interactions. Changes survive reloads and restarts.

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| F01 | Create tasks | Valid title creates a persistent task with a unique ID. |
| F02 | Edit tasks | Title, description, priority, status and date can be changed. |
| F03 | Delete tasks | User confirms deletion; item is removed from API and database. |
| F04 | Track completion | Dashboard reflects all tasks; percentage equals done / total (zero for empty). |
| F05 | Find tasks | Search matches title/description ignoring case; filters combine. |
| F06 | Handle errors | Invalid input returns 422; missing tasks return 404; network failures show feedback. |
| F07 | Plan a week | Preview workload changes and undo successful moves. |
| F08 | Review completed work | Reopen a selection and check that Analytics updates. |
| F09 | Resolve stale writes | Reject an obsolete revision and retain the editor draft. |
| N01 | Local usability | Web UI is usable on narrow and wide screens with keyboard controls. |
| N02 | Persistence | MySQL data survives a normal application restart. |
| N03 | Maintainability | Typed schemas, migration history, test suite and CI are present. |
| N04 | Secret handling | No real credentials are checked into version control. |

Non-goals: accounts, collaborative projects, attachments, notifications, recurring tasks, public hosting and mobile apps. These may be future additions; no performance or accessibility certification is claimed.
