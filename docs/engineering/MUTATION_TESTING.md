# Mutation Testing — TEST-008

## Objective

Coverage measures which code was executed. Mutation testing changes production
expressions temporarily and asks whether the existing assertions detect the
changed behavior. It complements Vitest coverage, Playwright E2E and backend
tests; it is not a security audit or proof that all faults are detected.

## Scope and reproducibility

- Base: PR #12, `fc63d6b6d6d3d2fc4fbb81151e5be962b6db7fee` (TEST-007).
- StrykerJS core and Vitest runner: exact version 10.2.0; Vitest remains 5.1.2.
- Stryker targets the three TypeScript library modules and
  `app/api/tasks/**/route.ts`, currently four source files.
- Related Vitest unit and component tests are selected with per-test coverage.
  Tests unrelated to the scope (e.g. static root layout) need not be executed
  by the mutation runner. All Vitest cases still run in the normal test gate.
- No production source, API contract, database schema or existing workflow is
  modified. Dashboard JSX is measured by normal V8 coverage and its new
  regression tests, but NOT included in the mutation scope yet.
- Playwright, Python, test fixtures and generated files are not mutated.
- Stryker runs with four workers in a temporary sandbox. Existing tests
  mock fetch and do not access production network services or MySQL.
  Run from a clean working tree using synthetic test data only.
- Reports and sandbox files are excluded from Git, Docker build context,
  ESLint and TypeScript. Never commit generated artifacts.

## Dependencies and security review

The npm peer requirement of Stryker's runner (Vitest >=2.0.0, matching
Stryker core) and Node >=22 are compatible with the project's pinned Vitest
5.1.2 and supported Node 22/24 ranges.

Initial installation introduced five moderate dependency-tree audit entries,
with no high/critical or production dependency findings. Review:

| Package | Initial version | Reviewed override |
|---|---:|---:|
| minimatch, used by Stryker core | 10.2.6 | 11.0.18 |
| qs, used by Stryker core's typed-rest-client | 6.15.1 | 6.17.2 |

The audit identified minimatch advisory GHSA-g3hv-75wg-m249 and
GHSA-c859-jr93-m5j4, plus qs advisories. The core dependency constrains
minimatch to ~10.2.4; typed-rest-client 2.3.1 pins qs 6.15.1. No compatible
patched minimatch release in that range was available. Narrow npm overrides
under `@stryker-mutator/core` resolve both affected paths without upgrading
existing TaskFlow production packages or unrelated minimatch versions. The
lockfile also resolves the existing development-only
`@isaacs/nonrecursive-glob-match` from 1.1.0 to 1.1.9; all other existing
package paths retain their versions.
The minimatch override crosses a major dependency version and the qs override
changes an exact transitive pin; these are project-tested mitigations, not
upstream support guarantees. Reassess and remove overrides once compatible
upstream releases resolve the issues. Do not use blanket force upgrades or
silence npm audit. The final strict installation, audits and mutation run
are the acceptance evidence for these overrides.

## Running tests

From `frontend/`:

```bash
npm ci --strict-peer-deps --engine-strict
npm audit --audit-level=high
npm audit --omit=dev
npm run test:coverage
npm run test:mutation
```

Open `reports/mutation/index.html` in your browser. The machine-readable
report is `reports/mutation/mutation.json`. Read the terminal summary first,
then inspect the surviving and uncovered mutants in HTML. Ordinary test
coverage remains in `coverage/`. These outputs are not source files.

### Status interpretation

- **Killed:** at least one test failed after the mutation.
- **Survived:** associated tests ran without detecting the change.
- **NoCoverage:** no relevant test executed the mutated code.
- **Timeout:** mutant caused the configured mutation test timeout; Stryker
  counts it as detected, but timeout must not be used to inflate the score.
- **Errors / compile errors:** inspect separately rather than assume that
  assertions detected the change.
- Mutation score is Stryker's detected / valid-mutants metric. The baseline
  had no timeouts, errors or uncovered mutants, so it was simply 156 / 163.

## Baseline measurement

Baseline: Stryker 10.2.0 with the original 87 Vitest cases (85 related cases
during dry run). The first install had the moderate audit findings described
above; the final run uses the scoped security overrides.

| Module | Total | Killed | Survived | Score |
|---|---:|---:|---:|---:|
| API proxy route.ts | 75 | 75 | 0 | 100% |
| task-selectors.ts | 26 | 26 | 0 | 100% |
| task-statistics.ts | 17 | 17 | 0 | 100% |
| tasks.ts | 45 | 38 | 7 | 84.44% |
| Total | 163 | 156 | 7 | 95.71% |

### Survivor analysis

Six mutants removed or emptied user-facing status and priority labels:
one status map replacement, three individual status strings and two
priority strings. The old tests measured these paths but did not require all
the actual displayed labels.

A seventh mutant changed the network-error JSON parse fallback from
`null` to `undefined`. Both values produce the same observed result through
optional chaining on `error?.detail`, so it is equivalent under the existing
public contract. Do not modify production semantics or inspect local variables
merely to force it to be killed. Keep it visible in the report.

### Added regression cases

| ID | Scenario |
|---|---|
| UT-032 | Exact independent display labels for every supported status |
| UT-033 | Exact independent display labels for every supported priority |
| CT-028 | Edit selected row without affecting unrelated tasks or ordering |
| CT-029 | Toggle selected row only, including global counts |
| CT-030 | Delete selected row only and recompute global progress |
| CT-031 | Prepend created row while retaining existing tasks |
| CT-032 | Correct status and priority labels rendered in each task row |

The five UI cases also improve the normal behavioral regression suite.
Current V8 coverage after adding them: 152/153 statements (99.34%),
119/120 branches (99.16%), 51/51 functions (100%), 119/119 lines (100%).
The last uncovered dashboard branch is the defensive save guard at line 56;
do not add implementation-coupled tests just to manipulate the percentage.

## Final mutation result and acceptance

Final run: **99.39%** (162 / 163 killed, one survived) in 1 minute
26 seconds. No timeouts, uncovered mutants, errors or ignored mutants.
Baseline and final JSON reports contain identical sources and mutation
identities; all six label mutants are now killed. Mutant 143 is the
equivalent null/undefined fallback described above.

| Module | Total | Killed | Survived | Score |
|---|---:|---:|---:|---:|
| API proxy route.ts | 75 | 75 | 0 | 100% |
| task-selectors.ts | 26 | 26 | 0 | 100% |
| task-statistics.ts | 17 | 17 | 0 | 100% |
| tasks.ts | 45 | 44 | 1 | 97.78% |
| Total | 163 | 162 | 1 | 99.39% |

Both final npm audit reports (full tree and production only) report
zero known vulnerabilities at the time of the check. The normal Vitest
suite contains 94 tests in 11 files.

The local gate requires a score of at least **98%** in the explicitly chosen
scope (high: 99%, low: 98%, break: 98%). It deliberately permits equivalent
mutants without disabling them, but exceeds the previous measured baseline.
Investigate regressions, uncovered mutants, errors, or timeouts rather than
lowering the threshold to make the build pass. New material functionality
should include corresponding regression cases.

The maintainer's TEST-008 macOS run confirmed 162/163 killed, 99.39% in 48 s.
The eighth signed commit and all seven existing checks were independently
verified. TEST-009 adds an isolated `mutation` CI job with the same 98% gate,
HTML/JSON report verification and artifact upload. No mutant is excluded.
The first GitHub mutation run remains pending until the ninth signed commit
is pushed. See [CI Testing Integration](CI_TESTING_INTEGRATION.md).
