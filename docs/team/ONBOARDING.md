# Your first TaskFlow contribution

Start with [CONTRIBUTING](../../CONTRIBUTING.md). For a non-trivial change, agree on the problem in an issue before implementation. Keep the first PR small enough for a teammate to reproduce the result.

## Set up a fork

Fork One0/TaskFlow on GitHub. From a new directory with GitHub CLI authenticated, run the following in a POSIX shell. Skip cloning if you already have a checkout. Inspect existing remotes before adding upstream.

```bash
gh repo clone "$(gh api user --jq .login)/TaskFlow" TaskFlow
cd TaskFlow
git remote -v
```

If upstream is missing, run `git remote add upstream https://github.com/One0/TaskFlow.git`. Verify that origin is your fork and upstream is One0/TaskFlow.

```bash
git fetch upstream --tags
git switch -c docs/onboarding-notes upstream/main
```

Choose a branch name that describes your task. The maintainer can branch from origin/main in the canonical clone.

## Reproduce the release

For the v0.2.0 onboarding trial, use a separate checkout from the fork root.

```bash
git worktree add --detach ../TaskFlow-v020 refs/tags/v0.2.0
cd ../TaskFlow-v020
git rev-parse HEAD
```

Expected commit is 8b3a57c40aec57dbc558179a55c0b03865b7269e. Follow the Docker Compose section of the README in that checkout. Use a fresh project name, unused ports 3000 and 8000, synthetic tasks and two distinct local passwords. Record the first unclear instruction before trying a workaround. Keep credentials and full logs private.

Check container status, API health and the UI. Create a task, reload and verify its title and status. Run `docker compose down` from the trial directory when finished. Keep the database volume. Return to the feature branch checkout for edits.

## Review evidence

Record OS, tools, commit, time to first task, failed steps, expected and actual results, workaround and untested scenarios. Report sensitive findings privately according to [SECURITY](../../SECURITY.md).

Run the checks in the [README](../../README.md) and follow [manual verification](../VERIFICATION.md). Report skipped checks explicitly. Stage only intended paths, inspect `git diff --cached` and run `git diff --cached --check`. Use a focused Conventional Commit and verify your signature when signing. Push the topic branch to your fork and open a PR against One0/TaskFlow main using the template. Ask a teammate to repeat the key scenario.
