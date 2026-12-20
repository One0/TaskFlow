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
| PROD-003 | Sort the filtered list by five keys, in either direction | Verified on PR #14 at b6b8d5b |
| PROD-004 | See deadline badges, exact dates, days late and a consistent Overdue count | Verified on PR #14 at 947decb |
| PROD-004A | Due Now combines open overdue and due-today tasks | Verified on PR #14 at 716deba |
| PROD-004B | Reschedule one task with date shortcuts and load hints | Verified on PR #14 at 029a91f |
| PROD-004C | Review overdue tasks together and preview a draft | Verified on PR #14 at 323b893 |
| PROD-004D | Suggest dates deterministically and respect manual choices | Verified on PR #14 at be9ec27 |
| PROD-004E | Compare seven-day capacity, apply a plan and undo successful changes | Verified on PR #14 at 479a888 |
| PROD-005 | See daily progress, filter by status and create tasks due today | Verified on PR #14 at 336a1db |
| PROD-006 | Upcoming Timeline with open future dates and per-day creation | Verified on PR #14 at b016182 |
| PROD-006A | Weekly workload, daily limit and overload indicators | Implementation ready for review |
| PROD-006B | Interactive Week view and shared date navigation | Implementation ready for review |
| PROD-006C | Drag to reschedule with confirmation and a keyboard alternative | Implementation ready for review |
| PROD-006D | Smart Balance suggestions with deterministic capacity checks | Implementation ready for review |
| PROD-006E | Preview selected moves, apply, retry and undo | Implementation ready for review |
| PROD-006F | Accessibility and regression checks across both Upcoming views | Implementation ready for review |
| PROD-007 | Reopen completed tasks and improve empty states | Planned |
| PROD-008 / 008A | Extend global metrics and connect Overview and Today to the shared week planner | Planned |
| PROD-009 / 009A–009E | Responsive shell, grouped list, board, editor, commands, preferences and undo | Planned |
| PROD-010 | Verify the integrated experience and merged main | Planned |

### Aurora V3 · Upcoming

Accepted on 2026-12-19. The timeline is the first delivery. Six additional
reviews bring the total from 21 to 27. The eleven verified steps retain their
status. PROD-006A reuses the capacity projection from PROD-004E.
PROD-006B owns the week UI. PROD-008A reuses it for cross-view navigation,
jumping to today and creating tasks on a selected date. PROD-006C moves
dates while PROD-009A changes statuses. PROD-006E reuses the guarded
writes and recovery flow from PROD-004E.

The prototype's sample data and fixed date are excluded. Capacity counts
open tasks, not hours. A suggestion may move a deadline later and requires
explicit approval. The API and database contract remain unchanged.

### Deadlines V3

Accepted on 2026-12-19. PROD-001 through PROD-006 verified (11 of 27).
Each new step needs a signed commit
and its own checks on PR #14. The deadline preview uses sample data.
Production uses the existing task API and the browser's local day.

The first delivery adds read-only indicators. Keep Today inclusive of
completed tasks. Due Now excludes them. Reuse the week projection in
PROD-006A and the undo mechanism in PROD-009E. Keep simulation controls
and the prototype's hard-coded identity out of the application.

Keep tags on the backlog pending a storage decision. Frontend testing and
dependency locking are already part of the project. Every increment must
pass its own checks before the next starts. A working prototype does not
count as production acceptance.
