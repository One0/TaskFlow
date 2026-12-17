"""Tests for database model utilities."""

from datetime import UTC, datetime

from app.models import Priority, Status, enum_values, utc_now


def test_utc_now_returns_naive_datetime():
    result = utc_now()

    assert isinstance(result, datetime)
    assert result.tzinfo is None


def test_utc_now_represents_current_utc_time():
    before = datetime.now(UTC).replace(tzinfo=None)

    result = utc_now()

    after = datetime.now(UTC).replace(tzinfo=None)

    assert before <= result <= after


def test_status_enum_values():
    assert enum_values(Status) == [
        "todo",
        "in_progress",
        "done",
    ]


def test_priority_enum_values():
    assert enum_values(Priority) == [
        "low",
        "medium",
        "high",
    ]
