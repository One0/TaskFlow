# Integrated release checks

The task representation now includes a content revision. Send the revision
from the snapshot used to construct PUT or DELETE as X-Task-Revision.
The API locks the row on MySQL or starts an immediate transaction on SQLite,
compares the revision, and returns 409 on mismatch or 404 for a missing row.
Full PUT semantics are unchanged. Identical state may have the same token.
The token provides no authorization. Deploy the backend before the UI.
Legacy writes without the header remain unconditional. No migration is needed.

After a conflict, preserve draft text before refreshing and reconcile it with
the latest task. Batch writes are independent. Recheck unconfirmed rows
before retrying. Undo can only restore confirmed writes.

## Before merge

- Verify all seven signed commits and trees against the delivery manifest.
- Require green CI including both databases, lint, type checks, coverage,
  production Playwright, mutation and the aggregate gate. Check CodeQL separately.
- The production job copies public and static assets into the standalone build.
  Browser projects share one disposable SQLite database and run serially.
  Run npm run test:e2e for local development after installing the three engines.
- Inspect the Playwright axe attachments including incomplete checks. Check
  keyboard focus in both directions, screen reader announcements, visible focus
  at 200% and 400% zoom, forced colors and a physical phone with the keyboard open.
  Include Safari with VoiceOver. Emulated touch and WebKit cover only part of this.
- Keep the Stryker floor at 98%. Review surviving mutants and timeouts in
  the job log and JSON. On dfe7ebd the unused empty date bucket in suggestions
  and null versus undefined in the error fallback had equivalent observable
  outcomes for valid inputs. Reassess after edits. No exclusions are added.
  Reproduce timeouts individually before attributing them to performance.

## After approved merge

Check the merge signature, compare the resulting tree with the reviewed
integration result, verify main CI and code scanning on the exact new SHA,
and repeat create, edit, complete, undo and reload on disposable data.
Record the SHA and results before marking the roadmap verified or tagging.
