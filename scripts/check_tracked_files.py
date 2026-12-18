"""Reject accidentally tracked private files and missing dependency lockfiles.

This is a filename policy, not a content scanner or proof of no secrets.
"""

import subprocess
import sys
from pathlib import PurePosixPath

REQUIRED = {"backend/uv.lock", "frontend/package-lock.json"}
BLOCKED_DIRS = {".venv", "node_modules", ".next", "__pycache__"}
GENERATED_DIRECTORIES = {
    PurePosixPath("backend/htmlcov"),
    PurePosixPath("backend/test-results"),
    PurePosixPath("frontend/coverage"),
    PurePosixPath("frontend/playwright-report"),
    PurePosixPath("frontend/test-results"),
    PurePosixPath("frontend/.stryker-tmp"),
    PurePosixPath("frontend/reports/mutation"),
}
GENERATED_FILES = {
    PurePosixPath("backend/.coverage"),
    PurePosixPath("backend/coverage.xml"),
}
PRIVATE_SUFFIXES = {".pem", ".key", ".p12", ".pfx", ".db", ".sqlite", ".sqlite3", ".dump"}


def blocked(path: str) -> bool:
    item = PurePosixPath(path)
    name = item.name.lower()
    if item in GENERATED_FILES or any(
        item == directory or directory in item.parents for directory in GENERATED_DIRECTORIES
    ):
        return True
    if BLOCKED_DIRS.intersection(item.parts):
        return True
    if name == ".env" or name.startswith(".env."):
        return not name.endswith(".example")
    if name.startswith(("id_rsa", "id_ed25519", "id_ecdsa", "id_dsa")):
        return not name.endswith(".pub")
    return item.suffix.lower() in PRIVATE_SUFFIXES or name.endswith(".sql.gz")


def main() -> int:
    raw = subprocess.check_output(["git", "ls-files", "-z"])
    paths = {part.decode("utf-8", errors="surrogateescape") for part in raw.split(b"\0") if part}
    forbidden = sorted(path for path in paths if blocked(path))
    missing = sorted(REQUIRED - paths)
    for path in forbidden:
        print(f"Forbidden tracked path: {path!r}", file=sys.stderr)
    for path in missing:
        print(f"Missing tracked lockfile: {path!r}", file=sys.stderr)
    if forbidden or missing:
        return 1
    print("Tracked-file policy passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
