"""Pydantic schemas for the alerts API."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal, Optional
from uuid import uuid4

from pydantic import BaseModel, Field

Severity = Literal["critical", "high", "medium", "low"]


class AlertCreate(BaseModel):
    """Inbound payload for ``POST /api/alerts``."""

    type: str = Field(
        ...,
        min_length=1,
        max_length=120,
        description="Alert category, e.g. 'Keyword Detection' or 'Unauthorized Access'.",
    )
    severity: Severity = Field(..., description="One of: critical, high, medium, low.")
    location: str = Field(..., min_length=1, max_length=200)
    source: str = Field(..., min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=2000)


class AlertResponse(BaseModel):
    """Response returned after creating an alert."""

    id: str
    type: str
    severity: Severity
    location: str
    source: str
    description: Optional[str] = None
    timestamp: datetime
    discord_notified: bool = False
    discord_skipped_reason: Optional[str] = None

    @classmethod
    def new_from_create(cls, payload: AlertCreate) -> "AlertResponse":
        """Build a fresh response (with id + timestamp) from a create payload."""
        return cls(
            id=f"ALR-{uuid4().hex[:8].upper()}",
            type=payload.type,
            severity=payload.severity,
            location=payload.location,
            source=payload.source,
            description=payload.description,
            timestamp=datetime.now(timezone.utc),
            discord_notified=False,
            discord_skipped_reason=None,
        )
