"""API request and response schemas."""

from datetime import UTC, date, datetime
from hashlib import sha256
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints, computed_field, field_serializer

from app.models import Priority, Status

Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Description = Annotated[str, StringConstraints(max_length=4000)]


class TaskInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Title
    description: Description = ""
    status: Status = Status.TODO
    priority: Priority = Priority.MEDIUM
    due_date: date | None = None


class TaskOutput(TaskInput):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime

    @field_serializer("created_at", "updated_at")
    def serialize_utc(self, value: datetime) -> str:
        return value.replace(tzinfo=UTC).isoformat()

    @computed_field
    @property
    def revision(self) -> str:
        # Include content because MySQL DATETIME may truncate fractions.
        data = self.model_dump_json(exclude={"revision"})
        return sha256(data.encode()).hexdigest()
