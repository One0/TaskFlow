"""Start the real API against an isolated, migrated SQLite database for E2E tests."""

import os
import signal
from pathlib import Path
from tempfile import TemporaryDirectory

import uvicorn
from alembic import command
from alembic.config import Config

from app.api import create_app

HOST = "127.0.0.1"
PORT = 8037


def _exit_on_signal(_signum, _frame) -> None:
    # Uvicorn re-emits SIGTERM after shutdown. Unwind Python's context
    # managers instead of letting the default handler terminate the process.
    raise SystemExit(0)


def main() -> None:
    signal.signal(signal.SIGTERM, _exit_on_signal)
    backend = Path(__file__).resolve().parents[1]
    with TemporaryDirectory(prefix="taskflow-e2e-") as directory:
        # Never use the developer's DATABASE_URL, DB_PASSWORD or MySQL schema.
        url = f"sqlite:///{Path(directory) / 'tasks.sqlite3'}"
        os.environ["DATABASE_URL"] = url
        command.upgrade(Config(str(backend / "alembic.ini")), "head")
        uvicorn.run(create_app(url), host=HOST, port=PORT)


if __name__ == "__main__":
    main()
