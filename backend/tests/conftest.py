"""Shared fixtures: migrate only the selected disposable test database."""

import os
from collections.abc import Callable, Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.api import create_app


@pytest.fixture
def migrate_database(monkeypatch: pytest.MonkeyPatch) -> Callable[[str], None]:
    def migrate(url: str) -> None:
        monkeypatch.setenv("DATABASE_URL", url)
        config = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
        command.upgrade(config, "head")

    return migrate


@pytest.fixture
def migrated_database_url(tmp_path: Path, migrate_database: Callable[[str], None]) -> str:
    # Preserve the existing SQLite/MySQL test matrix. Never use a personal
    # DATABASE_URL or DB_PASSWORD; TEST_DATABASE_URL must be disposable.
    url = os.getenv("TEST_DATABASE_URL") or f"sqlite:///{tmp_path / 'test.db'}"
    migrate_database(url)
    return url


@pytest.fixture
def client(migrated_database_url: str) -> Iterator[TestClient]:
    with TestClient(create_app(migrated_database_url)) as test_client:
        yield test_client
