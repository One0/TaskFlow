# Roadmap

| Version | Scope | State |
| --- | --- | --- |
| 0.1.0 | Personal task management, API, migrations, CI configuration | Implemented; see verification |
| 0.2.0 | [Aurora V3 workspace](engineering/PRODUCTIVITY_ENGINE.md), date views, sorting, weekly planning and keyboard navigation | Implemented in PR #14, see [verification](VERIFICATION.md) |
| 0.3.0 | Authentication, authorization, project separation, pagination | Planned |
| 1.0.0 | Secure deployment, backup/restore drills, accessibility and performance testing | Planned |

This is a proposal, not a delivery commitment. Prioritize fixes and security before adding features.

## Aurora V3 · Mission 012

The design was accepted on 2026-12-19. Version metadata is maintained in a separate release PR. Aurora adds a response field and an optional [write precondition](API.md#conditional-writes). The MySQL schema is unchanged. PR #13 remains independent.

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
| PROD-006A | Weekly workload, daily limit and overload indicators | Verified on PR #14 at 4870bf7 |
| PROD-006B | Interactive Week view and shared date navigation | Verified on PR #14 at 89152a3 |
| PROD-006C | Drag to reschedule with confirmation and a keyboard alternative | Verified on PR #14 at f978215 |
| PROD-006D | Smart Balance suggestions with deterministic capacity checks | Verified on PR #14 at cf7ad5e |
| PROD-006E | Preview selected moves, apply, retry and undo | Verified on PR #14 at dfe9407 |
| PROD-006F | Accessibility and regression checks across both Upcoming views | Verified on PR #14 at c6fb583 |
| PROD-007 | Completed history, filters, individual reopen and empty states | Verified at bdd4410 |
| PROD-007A | Workspace progress ring using all tasks | Verified at bdd4410 |
| PROD-007B | Interactive seven-day chart of last updates to done tasks | Verified at bdd4410 |
| PROD-007C | Completed priority distribution across all dates | Verified at bdd4410 |
| PROD-007D | Visible selection and confirmed batch reopen | Verified at bdd4410 |
| PROD-007E | Undo confirmed changes and recover partial failures | Verified at bdd4410 |
| PROD-007F | Keyboard, mobile, accessibility and regression checks | Verified at bdd4410 |
| PROD-008 | Analytics dashboard, global metrics and read-only charts | Verified at 17826fb |
| PROD-008A | Connect Overview and Today to the shared weekly planner and date-specific creation | Verified at 17826fb |
| PROD-008B | Open the matching task list from KPI cards | Verified at 17826fb |
| PROD-008C | Navigate weeks, adjust capacity and inspect individual days | Verified at 17826fb |
| PROD-008D | Interactive status breakdown, priority distribution and undated tasks | Verified at 17826fb |
| PROD-008E | Smart Balance preview, apply and undo from Analytics | Verified at 17826fb |
| PROD-008F | Accessibility, mobile and cross-view regression checks | Verified at 17826fb |
| PROD-009 | Aurora V4 contrast and focus visibility | Verified on PR #14 at dfe7ebd |
| PROD-009A | Editor focus return and draft protection | Verified on PR #14 at dfe7ebd |
| PROD-009B | Responsive navigation and tablet rail | Verified on PR #14 at dfe7ebd |
| PROD-009C | Skip link and searchable command palette | Verified on PR #14 at dfe7ebd |
| PROD-009D | Mobile navigation and touch targets | Verified on PR #14 at dfe7ebd |
| PROD-009E | Status undo, feedback and reduced motion | Verified on PR #14 at dfe7ebd |
| PROD-009F | Keyboard and responsive regression suite | Verified on PR #14 at dfe7ebd |
| PROD-010 | Guard updates and deletion against stale revisions | Verified on PR #14 at 4cfdcf6 |
| PROD-010A | Exercise conflicts across clients | Verified on PR #14 at 4cfdcf6 |
| PROD-010B | Check accessible command names and keyboard focus | Verified on PR #14 at 4cfdcf6 |
| PROD-010C | Smoke test Firefox, mobile WebKit and Chromium touch | Verified on PR #14 at 4cfdcf6 |
| PROD-010D | Run HTTP and browser checks on standalone builds | Verified on PR #14 at 4cfdcf6 |
| PROD-010E | Check mutation evidence and revision propagation | Verified on PR #14 at 4cfdcf6 |
| PROD-010F | Verify PR and merged main | Merged at bd52821, see release verification |

## Design history

The entries below capture earlier reviews and plans. For current delivery status, use the table above and the [release record](VERIFICATION.md).

### Aurora V4 · Adaptive Workspace

Accepted 2026-12-20. All seven adaptive commits passed joint review at dfe7ebd.
The expanded plan has 45 steps, with 44 verified through PROD-010E.
PR #14 includes keyboard and Smart Balance follow-ups. See VERIFICATION.md for acceptance evidence.
See [the integration gate](engineering/PROD-010.md) for the final seven.
Keep the existing date-only API, local day, status model and planner.
Use the system motion preference and a guarded single-status undo.

### Aurora V3 · Analytics

Accepted on 2026-12-20. PROD-008 and 008A were already planned.
Adding B through F gives 38 reviews, with 24 verified through PROD-007F.
PR #14 passed all ten checks at bdd4410 after CI-FIX-007 extended
the mutation job limit. Keep the 98% mutation threshold.

The first delivery reads real workspace data. The prototype's sample
tasks, fixed dates and reset control stay outside the application.
PROD-008A through F reuse the existing planner and API. Review the six
signed commits together at the final PR head after a single push.

### Aurora V3 · Completed

Accepted 2026-12-20. The six follow-ups bring the plan to 33 reviews.
17 steps through PROD-006F were verified. The maintainer confirmed the
reruns for PROD-006C through F. PROD-007A–F share one signed delivery and a joint review on PR #14 after implementation. PROD-007 is the base at 570bc1f. Other deliveries retain their own checks.

History groups current Done records by the local day of their last update.
The API has no completion timestamp. Edits can move records between days.
Keep progress and priority totals independent of history filters. For
batch operations, limit writes to visible selections, confirm the scope
and only undo confirmed changes after rechecking current records.

### Aurora V3 · Upcoming

Accepted on 2026-12-19. The timeline is the first delivery. Six additional
reviews brought the total from 21 to 27. PROD-006A reuses the capacity projection from PROD-004E.
PROD-006B owns the week UI. PROD-008A reuses it for cross-view navigation,
jumping to today and creating tasks on a selected date. PROD-006C moves
dates while PROD-009E handles status undo. PROD-006E reuses the guarded
writes and recovery flow from PROD-004E.

The prototype's sample data and fixed date are excluded. Capacity counts
open tasks, not hours. A suggestion may move a deadline later and requires
explicit approval. Weekly planning uses the existing task endpoints and database schema.

### Deadlines V3

Accepted on 2026-12-19. PROD-001 through PROD-006 were the first eleven verified steps.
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
