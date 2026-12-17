# Release checklist

Before publishing a tagged release:

- [ ] Review the MIT copyright notice and decide the GitHub repository visibility.
- [ ] Install frontend dependencies, review the npm lockfile and commit it.
- [ ] Generate a reviewed Python dependency lock for reproducible release environments.
- [ ] Run backend SQLite and MySQL tests, lint, frontend typecheck and build.
- [ ] Complete the manual browser checklist in VERIFICATION.md.
- [ ] Review dependency audit findings and confirm no secrets are staged.
- [ ] Push to GitHub and confirm all CI jobs pass; configure branch protection and security alerts.
- [ ] Update CHANGELOG.md and ensure package/API/UI version strings agree.
- [ ] Tag and publish the release only after checks pass.

Example after all checks pass:

```bash
git tag -a v0.1.0 -m "TaskFlow initial release"
git push origin v0.1.0
```

Use a signed tag (`git tag -s`) if signing is configured. Create the GitHub Release from the verified tag.
