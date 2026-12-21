# Mission 012 — The Productivity Engine

## PROD-001 decision record

Base commit `18f426285578e8efc4ac2a256d4efc36a8eb2450` is the merge of PR #12.
PR #13 was open at `11655a4cfb43255789be4bb0a5d8dbd5445a9fa8` during review.
Keep its contracts and backend work separate. Check for overlap in the
changelog and frontend before integrating a newer main. If the base
changes, regenerate or review the patch and repeat the gates. The feature branch retained 0.1.1 until release preparation.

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

## Aurora V3 decision and PROD-002

The accepted design is Aurora V3. Start this increment from PR #14 head
`d17c1a053b350bafeeddb336a3117d465c95db31`. The prototype used sample
tasks and browser storage. The production dashboard continues to read
and write through the existing same-origin proxy. Do not copy sample
records, hard-code a user identity or cache task data in localStorage.

PROD-001 already separates the editor, filters, list and global statistics.
PROD-002 adds one navigation component, one local calendar hook and a
pure selector. No router, external icon request, dependency or migration
is necessary. The first increment adopts the mint palette, mark and a
static rendering of the prototype panorama. It keeps the existing heading,
form, task order and Overview statistics while later features are reviewed.

| Path under frontend | Responsibility |
| --- | --- |
| components/dashboard.tsx | Own one selected view, reset transient filters on navigation and preserve the draft |
| components/dashboard/workspace-nav.tsx | Desktop sidebar, mobile disclosure, six destinations and priority shortcuts |
| components/dashboard/use-local-day.ts | Reschedule at local midnight and resync on focus or tab visibility changes |
| lib/workspace.ts | Supply the exact same task groups for badges and rows |
| app/globals.css and public/aurora.webp | Local artwork, palette and responsive layout |
| components/dashboard/task-summary.tsx | Match the Overview progress accent to the new palette |
| tests/unit/workspace.test.ts | Calendar boundaries, nulls, completed tasks and order |
| tests/components/workspace.test.tsx | Keyboard, filter synchronization, draft retention and rollover |
| tests/e2e/workspace.spec.ts | Responsive navigation and status persistence via the test API |

View counts are global. Priority counts refer to the current view before
the search and filters. Choosing the same priority again clears it.
Changing destinations clears filters and moves focus to the heading.
Menu is an inline disclosure at 56rem and below. Escape closes it and
returns focus to its trigger. The existing New task action remains the
first keyboard stop. View selection is transient and reload opens Overview.
Navigation does not issue extra requests or imply access control.

## PROD-003 · Deterministic task sorting

Base commit `eb9e431190af88c1495a7901d7b87870d65291b2` on PR #14.
Previously the dashboard passed the filtered rows straight to TaskList.
The server lists tasks by descending creation time and descending ID.
A successful creation also prepends an item in the client.

The new pipeline selects the workspace view, applies the existing
search and filters, then sorts a copy. The source collection continues
to drive the counters and summary. Default order copies the current
collection order, including any local changes. Every explicit sort
breaks ties by ascending numeric ID, even in descending mode.
Reversing the entire array would invert ties and move null dates first.

| Key | Choices | Rule |
| --- | --- | --- |
| Creation | Newest / oldest | Compare instants with offsets, then fractions within equal milliseconds. The API emits ISO UTC seconds with optional microseconds. |
| Due date | Earliest / latest | Compare zero-padded calendar days without time-zone conversion. Nulls always follow dated tasks. |
| Priority | High / low first | Use the domain sequence low, medium, high. |
| Title | A to Z / Z to A | Fixed English collation, base sensitivity and numeric ordering. Build 2 precedes Build 10. Accents and case alone do not break ties. |
| Status | To do / done first | Use the domain sequence todo, in_progress, done. |

The native select supports keyboard navigation and a visible focus ring.
Its value stays in React state across changes of view, Refresh and CRUD.
Reloading the document resets it to Default order. Browser preferences
remain scheduled for PROD-009D. There are no new requests, URL parameters,
HTML sinks, dependencies, storage keys, permissions or API changes.
The selector assumes API-valid dates and unique IDs. Locale data can vary
across ICU releases, so title order is for display, not a storage key.

| Frontend path | Responsibility |
| --- | --- |
| components/dashboard.tsx | Own the selected order and derive visible rows |
| components/dashboard/task-sort.tsx | Render the eleven labeled options |
| lib/task-sort.ts | Compare immutable task inputs and return a new array |
| tests/unit/task-sort.test.ts | Exercise permutations, equal values, missing deadlines and temporal precision |
| tests/components/task-sort.test.tsx | Verify interactions, global totals, refresh and confirmed status updates |
| tests/e2e/task-sort.spec.ts | Check mobile layout, read-only sorting, edits and reload through the real test API |

Run the full gates below. For focused cross-zone checks run these from frontend.

```sh
TZ=Europe/Warsaw npm run test -- tests/unit/task-sort.test.ts tests/components/task-sort.test.tsx
TZ=America/Los_Angeles npm run test -- tests/unit/task-sort.test.ts tests/components/task-sort.test.tsx
```

## PROD-004 — Deadline indicators

Deadlines V3 was accepted on 2026-12-19. This patch starts at
`b6b8d5b94d3aa2208c09b342d6fac17d72e1961f` on PR #14. The previous
list showed a raw date. Workspace navigation already had a global
Overdue count. Both now share a single classification rule.

| File under frontend | Responsibility |
| --- | --- |
| lib/deadline.ts | Classify tasks and derive relative labels from an injected local day |
| lib/workspace.ts | Use the same classifier for Upcoming and Overdue membership |
| components/dashboard.tsx | Pass the existing local day to the list |
| components/dashboard/task-list.tsx | Preserve actions, filtering and order while letting badges wrap |
| components/dashboard/deadline-indicator.tsx | Render text, decorative SVG, an overdue accent and a semantic time element |
| tests/unit/deadline.test.ts | Check calendar arithmetic, cutoffs and membership |
| tests/components/deadline.test.tsx | Check visible labels, status transitions and tab resume |
| tests/e2e/deadline.spec.ts | Check Warsaw midnight, API persistence, editing and a 320 px viewport |

| Situation | Row treatment |
| --- | --- |
| Missing date | No date, no time element |
| Completed with a date | Neutral due date, no urgency |
| Open and past due | 1 day late or N days late, warning icon and left accent |
| Open and due today | Today |
| Open and due tomorrow | Tomorrow |
| Open and due in 2–7 days | In N days |
| Open and due later | Upcoming |

The dashboard owns a single local-midnight timer. A focus or visibility
event refreshes it after suspension. Compare canonical API dates as
calendar values. To count days, encode year, month and day as integer
day numbers using a fixed UTC scale. This preserves the local date and
avoids rounding 23-hour or 25-hour intervals. All dated rows keep the
exact ISO date. A completed task due today stays in Today.

The classifier reads validated task data. Rendering adds no requests,
timers, local storage, raw HTML, writes, dependencies or permissions.
PROD-004B adds a reschedule button around each indicator. Check that
labels remain understandable in grayscale and wrap without hiding actions.

### Follow-up boundaries

Due Now is an additional open-only filter. Counting scheduled open tasks
measures task volume, not hours. A draft stays local until confirmation.
The prototype's three-task target is an adjustable starting point. Planning
should preserve manual choices, optionally skip weekends and leave overflow
unchanged. The current API supports individual PUT requests. A batch cannot
promise atomicity. Track successes, failures and conflicts separately.
Refresh before retrying or undoing an edit and avoid overwriting newer work.

## PROD-004A — Due Now

PR #14 base `947decbf12e9d667839c06bffab96fcde86a4ecd`. Due Now is a
temporary scope available from every destination. Today deliberately
includes completed items. Concatenating Today and Overdue would include
closed tasks and change default order. Instead, select once from the full
collection using the existing deadline classifier and local-day hook.

| Frontend module | Role |
| --- | --- |
| lib/workspace.ts | Select open tasks due on or before the local day in source order |
| components/dashboard.tsx | Remember the previous view, filter and sort the current scope, distinguish empty and failed states |
| components/dashboard/due-now-toggle.tsx | Expose a pressed button, session shortcut opt-out and scoped keyboard handling |
| components/dashboard/workspace-nav.tsx | Count priorities within the scope and keep destination counts global |

Click Due Now or press F to enter or leave. Toggle off to return to the
previous view with the current filters and sort. Explicit navigation
leaves Due Now and follows the original filter reset behavior. The list
count is the number of visible results. Clear filters restores all
eligible rows. An empty scope offers a return action. A load error must
not imply the user has cleared all deadlines.

The F shortcut can be disabled while the scope is active. The preference
lasts until reload, including after leaving Due Now. Ignore modified or
repeated keys, IME composition, consumed events, typing and dialog controls.
Do not listen during loading, writes or an open editor. Remove the listener
on unmount. No task data, keystrokes or preferences are persisted by this
feature. Toggling issues no request. Existing API operations remain the
only source of confirmed task changes.

### Regression checks

- tests/unit/due-now.test.ts checks order, all statuses, missing dates,
  the leap-day boundary and consistency with Today and Overdue.
- tests/components/due-now.test.tsx covers shortcuts, opting out,
  navigation, filters, sorting, refresh, tab resume and write failures.
- tests/e2e/due-now.spec.ts exercises a 320 px viewport and Los Angeles
  midnight, then reschedules and completes tasks through the API.

## PROD-004B — Quick Rescheduling

Open the native dialog from a task's deadline, including No date.
Today, Tomorrow and In a week save immediately. Apply date confirms a
custom calendar date. Remove date clears it. Disable unchanged choices.
Day offsets use calendar fields from the workspace clock across local
midnight, daylight saving transitions and year boundaries. Load counts
other open tasks in the full loaded collection, including hidden rows.
This snapshot can change if someone edits the workspace.

Keep the editor and F shortcut inactive during the dialog. Escape and
Cancel discard the draft before submission. Lock dismissal and duplicate
submission while saving. After closing, focus the original button or the
view heading if the task has left the list. Retain the selection and
announce errors in the dialog. Update the list only on confirmation.

Use the existing same-origin proxy. GET the latest task before a PUT.
If the requested date already matches, reconcile without writing.
Otherwise reject changed timestamps or dates and ask the user to reload.
Project only TaskInput fields from the fresh record and replace due_date.
A write between GET and PUT can still win or be lost. Atomic protection
requires server-side conditional updates. No new endpoints, permissions,
storage, dependencies or schema changes are required.

Run the reschedule unit, component and Playwright suites. Verify keyboard
navigation at 320px, date persistence, preserved fields, a stale draft,
and focus after a task leaves Due Now.

## PROD-004C — Overdue Review

Open Review overdue beside Due Now when at least one open task is late.
The count and rows use the full Overdue group regardless of the current
view, filters and display order. Keep the existing selection on return.

| Location under frontend | Responsibility |
| --- | --- |
| components/dashboard.tsx | Reuse the workspace clock, groups, action lock and focus restoration |
| components/dashboard/overdue-review.tsx | Own a temporary map of task IDs to dates and switch between editing and preview |
| lib/overdue-review.ts | Order a copy by earliest original deadline and then ascending ID, project selected changes and detect expired dates |
| tests/fixtures/modal-clock.ts | Share the jsdom dialog setup and deterministic local clock with Quick Rescheduling |

Pick Today, Tomorrow or a calendar date for any number of rows. Reset
removes one selection without clearing the stored deadline. Preview
lists only selected changes with both dates. The local day updates at
midnight and on focus. Keep expired selections visible and require a
valid correction before opening a new preview.

Escape in preview goes back to editing. Escape while editing and the
discard button ask for confirmation when there are unsaved choices.
A clean draft closes immediately. Closing or reloading drops the draft.
The modal disables the F shortcut and returns focus to the launcher or
the view heading. Titles are rendered as text.

Review has no API client or persistent storage. The existing single-task
editor remains the way to save a new deadline. Automatic suggestions
belong to PROD-004D. Applying a batch, handling concurrent edits, partial
failure and undo belong to PROD-004E.

Run the overdue-review unit, component and browser tests. Verify ordering,
scope, midnight, per-row reset, preview navigation and focus. Assert both
zero write requests and identical API records before and after review.

## PROD-004D — Smart Suggestions

Select Suggest dates inside Overdue Review to fill the local draft.
The daily limit defaults to three open tasks and can be set from one
to nine. Weekends are included until Skip weekends is selected.
The seven-day window starts on the workspace's local day. Skipping a
weekend does not extend the window. The count measures tasks, not hours.

| Location under frontend | Responsibility |
| --- | --- |
| components/dashboard.tsx | Supply the entire loaded workspace alongside the overdue group |
| lib/suggestions.ts | Derive dates and overflow from tasks, manual entries, local day and settings |
| components/dashboard/suggestion-controls.tsx | Expose the limit, weekend option and activation button |
| components/dashboard/overdue-review.tsx | Keep overrides separate from generated dates and explain each row |
| tests/unit/suggestions.test.ts | Verify ordering, date boundaries, capacity, overflow and input safety |
| tests/components/overdue-review.test.tsx and tests/e2e/overdue-review.spec.ts | Cover live edits, keyboard access, preview and zero writes |

### Allocation rules

1. Count existing open work from every view and filter. Reserve manual
   destinations first, including dates on weekends and days already full.
   Ignore completed tasks and rows without a destination.
2. Sort remaining overdue tasks by descending priority, then ascending
   original date and numeric ID. Stable priority grouping preserves the
   existing deterministic earliest-date order. Keep the display oldest first.
3. Walk seven civil dates in order using calendar arithmetic. Read the
   weekday on the UTC scale of each ISO day to avoid local offset drift.
   Assign the next candidate only while the day has spare capacity.
4. Mark overflow unchanged. A manual date can exceed the target. Automatic
   suggestions never add to an already full day.

The draft map distinguishes a manual date, an explicit skip (empty string)
and an automatic candidate (absent key). Reset skips a row in automatic
mode. Use suggestion releases that override. Clear suggestions removes
generated dates and skips but retains manual dates. Changes to settings,
manual choices and local midnight recalculate the automatic entries.
An expired manual date must be corrected before opening another preview.

No network calls, external models, browser persistence or schema changes
are introduced. Discarding the review loses its settings and dates.
Use the existing single-task action for immediate writes.

## PROD-004E — Capacity Planning & Undo

Preview compares open task counts for today and the next six local calendar
days. It includes tasks hidden by filters and substitutes draft dates by ID.
The daily limit guides suggestions. Manual dates can exceed it. The preview
flags excess load and counts changes beyond the visible window separately.
After a day change, return to the draft to generate a fresh preview.

Only **Apply plan** starts writes. The workspace disables competing actions
and processes rows sequentially using the existing GET and PUT endpoints.
Each GET checks identity. An already matching date needs no write. Otherwise
the original date, timestamps and editable fields must still match. This
also catches changes within one timestamp tick. PUT carries the current
editable fields with the selected date. A confirmed result requires the
expected identity, fields, date and an update timestamp.

Each row succeeds independently. An observed conflict preserves the newer
record. A failed request or unexpected response remains unconfirmed.
Retry re-reads only unconfirmed rows, retaining earlier results. Expired
forward targets require a new review. A matching date after response loss
cannot establish who wrote it, so it remains outside Undo.

Undo asks for confirmation and restores only confirmed rows using their
post-write snapshots and original dates. It runs the same checks, can
restore overdue dates and supports retry after interruption. Undo replaces
the forward report. Results live in memory until dismissed, replaced by
another plan or lost on page reload. No background queue stores task data.

These operations are best effort. A concurrent change between GET and PUT
can still be overwritten. Atomic conflict prevention requires server-side
conditional writes. There is no batch transaction or automatic rollback.
Refresh after interruption to reconcile with the server.

## PROD-005 — Today View

Today uses the existing local day hook and the same group as the navigation
badge. It includes every task whose due date equals the browser's calendar
day, including completed tasks. Completion measures the share of that
group marked done, regardless of when the user completed the work.
Due Now remains a separate temporary scope for open work due by today.

| Frontend path | Responsibility |
| --- | --- |
| components/dashboard.tsx | Pass the unfiltered day to the summary and filtered, sorted results to the shared task list |
| components/dashboard/today-view.tsx | Render the local date, daily progress, status buttons and empty states |
| components/dashboard/use-task-workspace.ts | Seed new drafts and retain list failure state independently of write errors |
| components/dashboard/task-editor.tsx | Focus the title when the shared form opens |
| tests/unit/workspace.test.ts | Verify calendar groups across DST dates and leap day |
| tests/components/today.test.tsx | Exercise draft preservation, filtering, write failures and recovery |
| tests/e2e/today.spec.ts | Check mobile persistence through FastAPI, local midnight and 23- and 25-hour Warsaw days |

Status buttons share the dropdown's state. Selecting an active status again
clears that status. Clear filters resets search, status and priority while
preserving sort order. The daily counts include hidden rows. A failed
list request suppresses progress and empty-day claims until a successful
refresh. Previously loaded rows remain available with a warning.

New task and Add task for today prefill the local day when opened in Today.
Clearing or changing the date is allowed. Navigation, midnight and tab
resume recalculate membership without changing open drafts. The shared
editor keeps existing dates when editing. A successful move out of Today
removes the row from the view. A failed write keeps the previous task.

No new API requests are needed for navigation, filters or day rollover.
Refresh fetches external changes. The feature adds no endpoint, dependency,
migration, browser persistence or HTML injection. It retains the shared
proxy, input validation and existing single-record write semantics.

## PROD-006 — Upcoming Timeline

The accepted Aurora V3 prototype splits planning into seven reviews.
The first delivery covers the chronological timeline. The following
six increments add week planning and regression checks.

| Path under frontend | Responsibility |
| --- | --- |
| components/dashboard.tsx | Select Upcoming, count unfiltered dates, preserve the current sorting preference and prefill tomorrow |
| lib/upcoming.ts | Group ordered rows by canonical day while preserving the order inside each group |
| components/dashboard/upcoming-timeline.tsx | Render dated sections, tomorrow, counts, creation and recovery actions |
| components/dashboard/task-list.tsx | Reuse task controls and deadline badges in compact lists with nested heading levels |
| components/dashboard/task-sort.tsx | Hide redundant date options while grouping by day |
| tests/unit/upcoming.test.ts | Interleaved groups, frozen input, exclusions and descending order |
| tests/components/upcoming.test.tsx and task-sort.test.tsx | Filter counts, order restoration, failed edits, creation and midnight |
| tests/e2e/upcoming.spec.ts | Mobile edits, persistence, shortcut focus and leap day through FastAPI |

The existing Upcoming predicate excludes completed, undated, overdue and
due-today tasks. The header counts all matching tasks and distinct days.
Timeline and section counts follow search, status and priority. A group
with no visible rows disappears. Unlike the seven-day capacity projection,
this timeline includes every future date.

Apply the user's selected order to a filtered copy. Grouping by ascending
YYYY-MM-DD keys preserves that order within each day. Default order follows
the API within each day. If a date sort is selected elsewhere, temporarily
display Default order here. Returning without selecting another sort restores
the prior preference. Use the existing local day hook for membership and
tomorrow. A fixed UTC noon and UTC formatter only format calendar labels.

The header and empty state seed tomorrow. A section button seeds that day.
An open draft keeps its date over midnight. Only a confirmed write moves a
row. Closing a reschedule dialog restores the original button or the heading
when the button has disappeared. Failed reads suppress empty-state claims.

All grouping and filtering are local. Use the existing same-origin proxy,
React text rendering, validation and confirmation flows. No additional
storage, network calls for grouping, schema changes or third-party scripts
are needed. Existing single-record write concurrency limits still apply.

## PROD-006A–F — Upcoming week planner

- A. WeekLoad projects seven calendar days from local tomorrow. The
  in-memory limit starts at four and ranges from one to eight tasks.
  The chart counts all open work even when filters hide cards.
- B. Timeline keeps all future dates. Week shows seven consecutive days
  including empty days. Navigation uses calendar dates and stops at
  tomorrow when moving backwards. New task uses the range start in Week.
  A day button uses that exact date. Sorting applies within each day.
- C. Drag a card's Move button to a different day. Clicking or pressing
  Enter on Move opens the same editable date dialog. External drops are
  ignored. Dropping preselects a date and never writes by itself. A manual
  move may exceed the suggested limit. It uses single-task rescheduling.
- D. balanceWeek scans overloaded days chronologically. Only unstarted
  low and medium tasks are eligible, in that order, then by ascending ID.
  Each proposal reserves one free slot in the displayed week. Rank targets
  by absolute calendar distance, projected count and earlier date.
  Weekend exclusion applies only to destinations. The default skips them.
  This greedy strategy may leave overload when tasks are protected or
  capacity is insufficient. It makes no claim of global optimality.
- E. Smart Balance includes filtered tasks. Review each old and proposed
  date. Exclude rows or change destinations before applying. Changing
  weekend policy rebuilds the choices. A day change invalidates the plan.
  Reject empty plans and any increase above the greater of the original
  load and the limit. Other days may remain over the limit.
  Use the PROD-004E report with per-task read checks, sequential writes,
  retry of unconfirmed work and undo of confirmed writes only. A new
  applied plan or page reload ends the previous undo opportunity.
  Capacity reflects the loaded snapshot. Each write checks its task revision.
  Other tasks can still change while a plan is being applied. Review suggestions
  opens a seven-day comparison. Destination counts show the original load
  and limit. The chart recalculates the projected load for selected moves.
- F. Activate a workload bar to focus its day, including an empty one.
  Escape closes a modal and restores focus. A removed trigger falls back
  to the heading. The report receives focus on completion. The dashboard
  and week tests cover filtered load, stale plans, opt-outs, collisions,
  partial failure and recovery. Playwright exercises Chromium with FastAPI
  and SQLite, including 320 px, drag confirmation, keyboard focus, undo
  and the Warsaw spring DST boundary. Check VoiceOver and touch gestures
  on a physical device before release.

## Delivery sequence and acceptance checks

Review each step before beginning the next one. Include tests with each
change. The final regression step verifies combinations across features.

| Step | Scope | Evidence required |
| --- | --- | --- |
| PROD-001 | Split dashboard responsibilities | Existing CRUD, retry, draft, filter and global progress tests pass alongside both new regressions. |
| PROD-002 | Add Overview, All Tasks, Today, Upcoming, Overdue and Completed navigation | One active destination, keyboard access and counts from the full collection. Use the same view predicate for counts and rows. |
| PROD-003 | Sort a copy after view selection and filtering | Verify every key, ties, missing dates and frozen input. Preserve the existing order until a key is chosen. |
| PROD-004 | Mark unfinished tasks before today | Show a text label and count. Verify done, today and undated exclusions. |
| PROD-004A | Due Now | Include open tasks due today or earlier. Preserve search and sort. Test empty and rollover cases. |
| PROD-004B | Quick rescheduling | Offer today, tomorrow, a week, a custom date or no date. Show open load. Retain prior data on failure. |
| PROD-004C | Overdue review | Draft multiple changes oldest first. Preview before applying. Cancel without writes. |
| PROD-004D | Deterministic suggestions | Fill available days by priority, original deadline and ID. Verify weekend skipping, manual overrides and overflow. |
| PROD-004E | Capacity and undo | Compare seven days before and after. Test partial failure, conflicts and undo of confirmed writes. |
| PROD-005 | Show tasks due today | Verify local midnight, edit, create, filter and empty states, including completed tasks. |
| PROD-006 | Show future open tasks | Group by ascending day with sorting inside each group. Editing a date must move the row. |
| PROD-006A | Weekly workload | Reuse capacityWeek for seven days starting tomorrow. Count open tasks across filters. Verify limits and textual overload warnings. |
| PROD-006B | Week view | Share the date range, support adjacent weeks, empty days and creation per day. Keep the timeline unbounded. |
| PROD-006C | Rescheduling | Confirm drops, provide equivalent keyboard and touch actions, handle cancellation and failed saves. |
| PROD-006D | Smart Balance | Prefer low priority, then medium, then stable ID. Protect started and high-priority work. Choose nearby free dates by distance, load and day, with optional weekend exclusion. |
| PROD-006E | Plan review | Compare before and after, allow opt-outs and overrides, prevent new overload, flag later deadlines and reuse conflict checks, retry and undo. |
| PROD-006F | Integrated verification | Exercise both modes with keyboard, mobile, screen reader labels, rollover, empty filters and partial failure. |
| PROD-007 | Show completed tasks | Reopen a task and verify removal from this view, updated counts and persistence after reload. |
| PROD-008 | Extend the global summary | Verify total, todo, in progress, completed, due today, upcoming, overdue and rounded completion percentage with zero and nonzero totals. |
| PROD-008A | Reuse the PROD-006B planner from Overview and Today | Move between weeks, jump to today, select a day and prefill creation. Preserve calendar days across month, year and DST boundaries. |
| PROD-009 | Refine layout and focus | Check phone, tablet, desktop, tab order, visible focus, editor close and focus fallback when a row disappears. |
| PROD-009A | Collapsible status groups and Kanban | List and board share filters and tasks. Drag between statuses or choose an equivalent keyboard action. Verify failed writes preserve the old status. |
| PROD-009B | Editor drawer and quick actions | Change date, priority or status through the existing client. Preserve drafts on error and return focus to the originating control. |
| PROD-009C | Command palette and shortcuts | Search tasks and actions with Cmd/Ctrl+K, navigate with arrows, Enter and Escape. Ignore shortcut letters inside input fields. |
| PROD-009D | Light and dark themes, sidebar and view preferences | Check contrast and reduced motion. Persist only validated UI preferences. Handle blocked storage and hydration. |
| PROD-009E | Undo | Restore a previous status or edit through the API. Delay irreversible deletion until undo expires. Test conflicts, retry and stale responses. |
| PROD-010 | Exercise combined scenarios | Run unit, interaction, proxy, calendar, E2E and mutation suites. Check all required jobs and repeat on merged main. |

## Calendar and sorting rules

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
(cd frontend && npm ci)
(cd frontend && TZ=Europe/Warsaw npm run test -- tests/unit/workspace.test.ts tests/components/workspace.test.tsx)
(cd frontend && TZ=America/Los_Angeles npm run test -- tests/unit/workspace.test.ts tests/components/workspace.test.tsx)
python3 scripts/check_tracked_files.py
python3 -m unittest discover -s scripts/tests -v
(cd backend && uv run --locked --extra dev --python 3.13 pytest -q --cov=app --cov-branch --cov-fail-under=80)
(cd frontend && npm run lint && npm run typecheck && npm run test:coverage && npm run build && npx playwright install chromium firefox webkit && npm run test:e2e && npm run test:mutation)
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

### PROD-007 · Completed history

The accepted Aurora V3 design starts with a dedicated Completed view.
Use the existing workspace collection and its Done scope. Keep the hero
counts global while search and priority affect the history count.
Recent and oldest orders use the instant, fractional seconds and ascending
ID for ties. Offset-free API timestamps use UTC. Local day labels describe
updates, including later edits. Title and priority reuse the shared sorter.

Reopen uses the existing status toggle and PUT contract, retains editable
fields and moves focus to History. The row leaves Done only after a successful
response. On failure it remains available for retry. A failed list request
must not look like a confirmed empty history. Clearing filters restores
search focus. Refresh and reload read server state. No browser demo state,
schema change or new endpoint is required. Dashboard PUT operations use
revision checks for each task.

Review with a past deadline and a filtered list. Reopen using Enter,
check the global and filtered counts, reload and verify the deadline,
priority, description and To do status. Also test a failed request and
the no-results reset. See the integrated follow-up below.


### PROD-007A–F · Integrated review

- A. Progress is the rounded Done share of all tasks, zero for an empty workspace.
- B. Count one latest update per currently Done task over today and the six preceding local dates. The seven buttons intersect search and priority. Activate again to clear. This is not a completion event log.
- C. Priority totals include every Done record, even those outside the seven days.
- D. Selection uses visible snapshots. Review the selected count in the native confirmation before sequential writes. Cancelling leaves the selection intact.
- E. Keep one in-memory receipt across navigation. Retry only unconfirmed rows. Undo uses confirmed server snapshots and restores Done, which changes updated_at. Starting another operation replaces the receipt. Reload discards it. After ambiguous responses refresh to reconcile. The read before each PUT checks identity, timestamps and editable fields. Revision checks catch intervening changes on guarded writes. Batches are not atomic.
- F. Exercise dates, selection, cancellation, partial failure, stale data and retry in Vitest. Playwright checks mobile confirmation, persistence, keyboard access and preserved deadlines against a disposable database.

Review the six steps together on PR #14. No schema, endpoint or dependency changes.


### PROD-008 · Aurora Analytics

Analytics reads the shared workspace collection and resets list filters
on entry. Priority shortcuts open All Tasks with the selected priority.
Refresh uses the workspace loader. Hide metrics while loading or after
a failed fetch. A confirmed empty workspace has zero completion.

Completion is the rounded Done share of all tasks. Status counts include
undated tasks. Overdue uses the existing deadline classification.
The rolling interval covers local today through day six inclusive.
Count open dated tasks once each. Weekly usage divides that sum by
seven times the shared daily limit and can exceed 100%. Daily overflow
sums the excess on each day independently. Spare slots on another date
cannot cancel an overload. The chart is a snapshot, not an event log.

Check an overloaded day with spare weekly capacity, a year boundary,
a completed task due today, undated work, a failed refresh and a narrow
mobile viewport. No endpoint, migration or package changes are needed.

### PROD-008A–F · Interactive Analytics

Overview and Today open the Upcoming board at tomorrow or Analytics
at the local current day. Overview also prefills a task for today.
Analytics has its own rolling seven-day anchor. Previous clamps to today.
Day selection prefills a task date without changing the existing dashboard
draft. Upcoming and Analytics share the daily limit during the session.

KPI cards and status, open-priority and undated controls inspect live
subsets in a native dialog. Capacity uses the displayed week. Other
metrics remain global. Selecting a chart day changes only the agenda.
Smart Balance uses all workspace tasks and the displayed start date.
The existing preview handles weekend exclusions and expiry at midnight.
Existing plan results, retry, guarded writes and confirmed undo apply.

Verify the six commits together. Check keyboard focus after Escape, the
320px layout and mobile plan persistence after undo and reload. Test New
Year boundaries, empty filters and the shared limit across destinations.

## PROD-009 through PROD-009F · Aurora V4

Use the existing task API, browser calendar, task ordering and planner.
Today shows seven future days starting tomorrow, like Upcoming. The chart
and the three earliest open tasks ignore local search and priority filters.
A day opens its Week lane. The editor remains inline so switching views
preserves the draft. There is no account badge, demo data or time-of-day field.

### Navigation and input

- The first Tab reveals Skip to main content. It targets the workspace heading.
- Up to 42rem, use Menu or the safe-area dock. Above 42rem through 69rem
  use the icon rail. Full labels and counts remain in the accessibility tree.
- Ctrl+K, Command+K and Alt+K open the command palette. Alt+N creates a task.
  Alt shortcuts defer to editable fields and AltGraph. Shortcuts defer to dialogs and disabled triggers. Search across titles,
  actions and views. Arrow keys wrap, Enter runs one action and Escape closes.
  Suppress native Enter submission when a command mounts the editor.
- Escape in the editor and Cancel confirm changed drafts. Save errors keep
  the draft. Restore the invoking control, falling back to the heading when
  navigation or filtering removed it. Keep the existing opt-out for F.
- Respect prefers-reduced-motion. Preserve status messages without animation.

### Undo and concurrency

The latest successful single-task toggle retains its previous status and
the returned task in memory. Replacing the row invalidates this affordance.
Undo reads the current task and compares identifiers, timestamps and all
editable fields before sending the previous status. A mismatch stops the
write. A failed request permits a fresh check. The PUT includes the revision from the read.
The server compares it inside the write transaction. Batch reopen and planning keep
their independent recovery mechanisms.

### Joint verification

Run frontend lint, typecheck, coverage, production build, Playwright and
Stryker at the seventh commit. Mutation scope remains lib and the API proxy.
Exercise keyboard-only navigation, VoiceOver in Safari, device safe areas
and zoom at 200% and 400% manually before accessibility sign-off.
