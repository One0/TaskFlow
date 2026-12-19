# Mission 012 — The Productivity Engine

## PROD-001 decision record

Base commit `18f426285578e8efc4ac2a256d4efc36a8eb2450` is the merge of PR #12.
PR #13 was open at `11655a4cfb43255789be4bb0a5d8dbd5445a9fa8` during review.
Keep its contracts and backend work separate. Check for overlap in the
changelog and frontend before integrating a newer main. If the base
changes, regenerate or review the patch and repeat the gates. The version
stays at 0.1.1 until release.

The planned ARC-005 UI split and ARC-006 controller extraction overlap this
work. Use one implementation after review. Reconcile any remaining typed
API separation independently. Do not mark those steps complete here.

The old Dashboard managed ten state values, request lifecycles, form
submission, filtering, metrics and rendering in one client component.
Filtering and statistics already had independent pure functions. Reuse
them to avoid computing different totals for the list and the summary.
Keep one React client entry point and local state for this single page.

```text
frontend/
  components/
    dashboard.tsx                    Page layout, filters and derived values
    dashboard/
      use-task-workspace.ts          Initial fetch, refresh, draft and writes
      task-summary.tsx               Global counts and progress
      task-editor.tsx                Controlled form and validation controls
      task-filters.tsx               Search, priority and status inputs
      task-list.tsx                  Loading, empty states and item actions
  lib/
    tasks.ts                         Existing types, conversion and HTTP client
    task-selectors.ts                Existing immutable filter
    task-statistics.ts               Existing single-pass summary
  tests/components/
    dashboard.modules.test.tsx       Submission and rendering regressions
  vitest.config.mts                  Per-file thresholds for the whole feature
```

All writes still use the same-origin task client. State changes follow a
successful response. A failed save keeps the draft. A failed refresh
keeps the previous tasks. The initial fetch ignores responses after unmount.
The editor lock reduces duplicate submissions during a pending request.
It does not provide server-side idempotency or cross-tab concurrency control.
Task strings stay in React text nodes. The new tests exercise a forced
second submit and literal markup with a calendar date. No credentials,
new origin, raw HTML, API changes, migrations or storage changes are needed.
The OpenAPI snapshot on PR #13 is outside this base.

## Delivery sequence and acceptance checks

Review each step before beginning the next one. Include tests with each
change. The final regression step verifies combinations across features.

| Step | Scope | Evidence required |
| --- | --- | --- |
| PROD-001 | Split dashboard responsibilities | Existing CRUD, retry, draft, filter and global progress tests pass alongside both new regressions. |
| PROD-002 | Add Overview, All Tasks, Today, Upcoming, Overdue and Completed navigation | One active destination, keyboard access and counts from the full collection. Use the same view predicate for counts and rows. |
| PROD-003 | Sort a copy after view selection and filtering | Verify every key, ties, missing dates and frozen input. Preserve the existing order until a key is chosen. |
| PROD-004 | Mark unfinished tasks before today | Show a text label and count. Verify done, today and undated exclusions. |
| PROD-005 | Show tasks due today | Verify local midnight, edit, create, filter and empty states, including completed tasks. |
| PROD-006 | Show future open tasks | Group by ascending day with sorting inside each group. Editing a date must move the row. |
| PROD-007 | Show completed tasks | Reopen a task and verify removal from this view, updated counts and persistence after reload. |
| PROD-008 | Extend the global summary | Verify total, todo, in progress, completed, due today, upcoming, overdue and rounded completion percentage with zero and nonzero totals. |
| PROD-009 | Refine layout and focus | Check phone, tablet, desktop, tab order, visible focus, editor close and focus fallback when a row disappears. |
| PROD-010 | Exercise combined scenarios | Run unit, interaction, proxy, calendar, E2E and mutation suites. Check all required jobs and repeat on merged main. |

## Proposed rules for later steps

- Today includes all tasks due today, including done tasks. Due Today
  follows the same predicate. Counts overlap with Completed. Never add
  view counts to derive Total. Completed means status equals `done`.
- Compare validated, zero-padded YYYY-MM-DD values with an injected
  reference day. Derive it from local year, month and day in the browser.
  Avoid UTC string slicing and parsing date-only strings as instants.
  Refresh the reference at local midnight and on tab resume. Test Warsaw
  daylight saving changes, a negative UTC offset, leap day and New Year.
  A null date belongs to none of the date views.
- Default key directions once selected are newest creation first, earliest
  due day first, high to low priority, title ascending and todo through
  in_progress to done. Compare creation instants chronologically. Use a
  fixed English collator for titles. Put missing due dates last in either
  direction and break ties by ascending numeric ID.
- Overview shows global metrics and the task list. All Tasks emphasizes
  the list. Keep search and filters local to the page. Display a distinct
  empty state when filters hide all matching rows.

## Verification from the repository root

Use a clean checkout, Node 24 compatible with package.json, Python 3.13
and uv. Stage new files before the tracked-file check. Playwright starts
its own disposable backend. Keep application database credentials unset.

```sh
git diff --cached --check
python3 scripts/check_tracked_files.py
python3 -m unittest discover -s scripts/tests -v
(cd backend && uv run --locked --extra dev --python 3.13 pytest -q --cov=app --cov-branch --cov-fail-under=80)
(cd frontend && npm ci && npm run lint && npm run typecheck && npm run test:coverage && npm run build && npx playwright install chromium && npm run test:e2e && npm run test:mutation)
git status --short
```

Keep global frontend and each dashboard file at 95% or higher for all
four coverage measures. Library files require 90% each and the proxy
requires 100%. The existing Stryker scope is library TypeScript and the
task proxy with a 98% floor. It does not measure React components or the
workspace hook. Keep new domain rules in the covered library. Review the
staged paths explicitly. Next.js may generate an unrelated AGENTS.md.

After local signing, verify the signature, compare the remote PR head
with the local SHA and inspect the Actions jobs including MySQL integration.
Recheck main after merge before awarding mission credit.
