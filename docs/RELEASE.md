# Release Process

TaskFlow follows Semantic Versioning and uses signed Git tags.

## Release prerequisites

- [ ] Select an unused release version.
- [ ] Verify package, API, UI and lockfile version consistency.
- [ ] Update CHANGELOG.md.
- [ ] Verify backend and frontend dependency lockfiles.
- [ ] Run all automated quality checks.
- [ ] Complete manual browser smoke tests.
- [ ] Review dependency vulnerabilities.
- [ ] Complete the Gitleaks history scan.
- [ ] Review repository security settings.
- [ ] Merge the signed release preparation pull request.
- [ ] Verify post-merge CI on main.

## Tag policy

Release tags are annotated and cryptographically signed.

Published tags must not be silently moved, overwritten or reused. A corrected release normally receives a new version.

Verify the release commit and ensure the selected tag does not already exist before creating it.

## Publication

1. Synchronize the local main branch.
2. Select the verified release commit.
3. Create a signed annotated tag.
4. Verify the tag signature locally.
5. Push only the intended release tag.
6. Verify the remote tag object and target commit.
7. Create a GitHub Release from the existing tag.
8. Publish accurate release notes and known limitations.
9. Verify the published release and source archives.

## Release scope

TaskFlow is a local, single-user task management application.

It does not currently implement authentication, authorization, multi-user isolation or complete production operational security.

GitHub automatically generated source archives are not standalone application binaries.

## Post-release verification

Confirm the release URL, tag signature, commit identity, CI results and downloadable source archives.

Document any outstanding technical debt in the project roadmap.