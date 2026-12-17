"""Tests for database configuration and credential handling."""

import pytest
from sqlalchemy import URL

from app.config import database_url


@pytest.fixture(autouse=True)
def clean_database_environment(monkeypatch):
    variables = (
        "DATABASE_URL",
        "DB_HOST",
        "DB_PORT",
        "DB_NAME",
        "DB_USER",
        "DB_PASSWORD",
    )

    for variable in variables:
        monkeypatch.delenv(variable, raising=False)


def test_database_url_override(monkeypatch):
    monkeypatch.setenv(
        "DATABASE_URL",
        "sqlite:///:memory:",
    )

    assert database_url() == "sqlite:///:memory:"


def test_database_url_override_has_priority(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "sqlite:///:memory:")
    monkeypatch.setenv("DB_PASSWORD", "test-password")

    assert database_url() == "sqlite:///:memory:"


def test_missing_database_password():
    with pytest.raises(RuntimeError, match="Set DB_PASSWORD"):
        database_url()


def test_empty_database_password(monkeypatch):
    monkeypatch.setenv("DB_PASSWORD", "")

    with pytest.raises(RuntimeError, match="Set DB_PASSWORD"):
        database_url()


def test_default_database_configuration(monkeypatch):
    monkeypatch.setenv("DB_PASSWORD", "test-password")

    url = database_url()

    assert isinstance(url, URL)
    assert url.drivername == "mysql+pymysql"
    assert url.host == "127.0.0.1"
    assert url.port == 3306
    assert url.database == "taskflow"
    assert url.username == "taskflow"
    assert url.query["charset"] == "utf8mb4"


def test_custom_database_configuration(monkeypatch):
    monkeypatch.setenv("DB_HOST", "localhost")
    monkeypatch.setenv("DB_PORT", "3308")
    monkeypatch.setenv("DB_NAME", "taskflow_test")
    monkeypatch.setenv("DB_USER", "taskflow_test")
    monkeypatch.setenv("DB_PASSWORD", "test-password")

    url = database_url()

    assert isinstance(url, URL)
    assert url.host == "localhost"
    assert url.port == 3308
    assert url.database == "taskflow_test"
    assert url.username == "taskflow_test"


def test_password_with_special_characters(monkeypatch):
    password = "test@password:/?#%"

    monkeypatch.setenv("DB_PASSWORD", password)

    url = database_url()

    assert isinstance(url, URL)
    assert url.password == password
    assert password not in str(url)


def test_invalid_database_port(monkeypatch):
    monkeypatch.setenv("DB_PASSWORD", "test-password")
    monkeypatch.setenv("DB_PORT", "invalid")

    with pytest.raises(ValueError):
        database_url()
