"""Alerts API.

Minimal alert-creation endpoint that automatically forwards HIGH and
CRITICAL severity alerts to Discord via the notification service.

Notification failures NEVER abort the alert flow — they are recorded on the
response so callers can observe (and the server logs the cause).
"""
from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, status

from app.schemas.alert import AlertCreate, AlertResponse
from app.services.discord_notification_service import send_discord_alert

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/alerts", tags=["alerts"])


@router.post(
    "",
    response_model=AlertResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new alert (auto-notifies Discord on HIGH/CRITICAL).",
)
async def create_alert(payload: AlertCreate) -> AlertResponse:
    """Create an alert and dispatch a Discord notification when severity is HIGH or CRITICAL."""
    alert = AlertResponse.new_from_create(payload)

    notification: dict[str, Any]
    try:
        notification = await send_discord_alert(alert.model_dump(mode="json"))
    except Exception as exc:  # defensive — service already swallows transport errors
        logger.exception("Discord notification dispatch raised unexpectedly: %s", exc)
        notification = {"sent": False, "skipped": False, "reason": str(exc)}

    sent = bool(notification.get("sent"))
    return alert.model_copy(
        update={
            "discord_notified": sent,
            "discord_skipped_reason": None if sent else notification.get("reason"),
        }
    )
