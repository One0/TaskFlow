"""Regression cases for the repository's tracked-file policy."""

from contextlib import redirect_stderr, redirect_stdout
from io import StringIO
import unittest
from unittest.mock import patch

from scripts.check_tracked_files import blocked, main


class TrackedFilePolicyTests(unittest.TestCase):
    def test_generated_test_reports_are_blocked(self):
        for path in (
            "backend/.coverage",
            "backend/coverage.xml",
            "backend/htmlcov/index.html",
            "backend/test-results/junit.xml",
            "frontend/coverage/coverage-summary.json",
            "frontend/playwright-report/index.html",
            "frontend/test-results/trace.zip",
            "frontend/.stryker-tmp/sandbox/source.ts",
            "frontend/reports/mutation/mutation.json",
        ):
            with self.subTest(path=path):
                self.assertTrue(blocked(path))

    def test_private_files_remain_blocked(self):
        for path in (
            "backend/.env",
            "frontend/.env.local",
            "backend/private.key",
            "frontend/node_modules/package/index.js",
            "backend/tasks.sqlite3",
        ):
            with self.subTest(path=path):
                self.assertTrue(blocked(path))

    def test_source_examples_and_documentation_are_allowed(self):
        for path in (
            "backend/.env.example",
            "frontend/.env.development.example",
            "frontend/tests/e2e/security.spec.ts",
            "docs/engineering/MUTATION_TESTING.md",
            "frontend/reports/mutation-guide.md",
            "scripts/tests/test_check_tracked_files.py",
        ):
            with self.subTest(path=path):
                self.assertFalse(blocked(path))

    @patch("scripts.check_tracked_files.subprocess.check_output")
    def test_policy_passes_with_both_lockfiles(self, git_ls_files):
        git_ls_files.return_value = b"backend/uv.lock\0frontend/package-lock.json\0README.md\0"
        with redirect_stdout(StringIO()) as output:
            self.assertEqual(main(), 0)
        self.assertIn("Tracked-file policy passed.", output.getvalue())
        git_ls_files.assert_called_once_with(["git", "ls-files", "-z"])

    @patch("scripts.check_tracked_files.subprocess.check_output")
    def test_policy_fails_for_missing_lockfile_and_forced_report(self, git_ls_files):
        for tracked, expected in (
            (b"backend/uv.lock\0", "Missing tracked lockfile"),
            (
                b"backend/uv.lock\0frontend/package-lock.json\0frontend/coverage/index.html\0",
                "Forbidden tracked path",
            ),
        ):
            with self.subTest(tracked=tracked):
                git_ls_files.return_value = tracked
                with redirect_stderr(StringIO()) as error:
                    self.assertEqual(main(), 1)
                self.assertIn(expected, error.getvalue())


if __name__ == "__main__":
    unittest.main()
