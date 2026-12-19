# Roadmap

| Version | Scope | State |
| --- | --- | --- |
| 0.1.0 | Personal task management, API, migrations, CI configuration | Implemented; see verification |
| 0.2.0 | [Aurora V3 workspace](engineering/PRODUCTIVITY_ENGINE.md), date views, sorting, planner, board and keyboard navigation | In progress on PR #14 |
| 0.3.0 | Authentication, authorization, project separation, pagination | Planned |
| 1.0.0 | Secure deployment, backup/restore drills, accessibility and performance testing | Planned |

This is a proposal, not a delivery commitment. Prioritize fixes and security before adding features.

## Aurora V3 · Mission 012

The design was accepted on 2026-12-19. Version 0.1.1 remains the application
version until a separate release. The v0.2.0 target uses the existing API
and MySQL schema. PR #13 remains independent.

| Delivery | User outcome | State |
| --- | --- | --- |
| PROD-001 | Modular dashboard with independently tested views and controller | Verified on PR #14 at d17c1a0 |
| PROD-002 | Navigate six task views, check counts and filter by priority | Verified on PR #14 at eb9e431 |
| PROD-003 | Sort the filtered list by five keys, in either direction | Implementation ready for review |
| PROD-004 | Identify late work with text and icons | Planned |
| PROD-005–007 | Plan today and upcoming work, reopen completed tasks, improve empty states | Planned |
| PROD-008 / 008A | See overall progress and schedule work from a weekly planner | Planned |
| PROD-009 / 009A–009E | Responsive shell, grouped list, board, editor, commands, preferences and undo | Planned |
| PROD-010 | Verify the integrated experience and merged main | Planned |

Keep tags on the backlog pending a storage decision. Frontend testing and
dependency locking are already part of the project. Every increment must
pass its own checks before the next starts. A working prototype does not
count as production acceptance.
