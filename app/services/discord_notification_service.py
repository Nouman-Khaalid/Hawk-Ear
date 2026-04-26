"""Discord notification service.

Sends rich embed alerts to a configured Discord webhook. Only HIGH and
CRITICAL severities are forwarded; everything else is treated as a no-op so
the caller can invoke this for every alert without filtering up-stream.

The service NEVER raises on transport errors — it returns a structured result
so the alert-creation flow can record the outcome and move on.
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any, Mapping, Optional

import httpx

from app.core.discord_config import get_discord_webhook_url

logger = logging.getLogger(__name__)

# Severity → Discord embed color (decimal RGB)
SEVERITY_COLORS: dict[str, int] = {
    "critical": 0xE74C3C,  # red
    "high": 0xE67E22,      # orange
    "medium": 0xF1C40F,    # yellow
    "low": 0x3498DB,       # blue
}
DEFAULT_COLOR = 0x95A5A6  # neutral gray for unknown severities

# Severities that should fire a Discord notification.
NOTIFY_SEVERITIES = frozenset({"critical", "high"})

DEFAULT_TIMEOUT_SECONDS = 10.0
FOOTER_TEXT = "Hawk-Ear Security System"
WEBHOOK_USERNAME = "Hawk-Ear"


def _normalize_severity(severity: Any) -> str:
    return str(severity or "").strip().lower()


def _normalize_timestamp(value: Any) -> str:
    """Return an ISO-8601 UTC timestamp string."""
    if isinstance(value, datetime):
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc).isoformat()
    if isinstance(value, str) and value.strip():
        return value.strip()
    return datetime.now(timezone.utc).isoformat()


def _truncate(text: str, limit: int) -> str:
    if len(text) <= limit:
        return text
    return text[: max(0, limit - 1)] + "…"


def build_embed(alert: Mapping[str, Any]) -> dict:
    """Construct the Discord embed payload for a single alert.

    Pure function — exposed for unit testing.
    """
    severity = _normalize_severity(alert.get("severity"))
    alert_type = str(alert.get("type") or alert.get("alert_type") or "Alert")
    color = SEVERITY_COLORS.get(severity, DEFAULT_COLOR)
    timestamp_iso = _normalize_timestamp(alert.get("timestamp"))

    severity_label = severity.upper() if severity else "UNKNOWN"
    title = _truncate(f"[{severity_label}] {alert_type}", 256)

    fields: list[dict[str, Any]] = [
        {
            "name": "Location",
            "value": _truncate(str(alert.get("location") or "—"), 1024),
            "inline": True,
        },
        {
            "name": "Source",
            "value": _truncate(str(alert.get("source") or "—"), 1024),
            "inline": True,
        },
        {
            "name": "Timestamp",
            "value": _truncate(timestamp_iso, 1024),
            "inline": False,
        },
    ]

    description = alert.get("description")
    if description:
        fields.append(
            {
                "name": "Description",
                "value": _truncate(str(description), 1024),
                "inline": False,
            }
        )

    embed: dict[str, Any] = {
        "title": title,
        "color": color,
        "fields": fields,
        "footer": {"text": FOOTER_TEXT},
        "timestamp": timestamp_iso,
    }

    alert_id = alert.get("id")
    if alert_id:
        embed["footer"] = {"text": f"{FOOTER_TEXT} · {alert_id}"}

    return embed


async def send_discord_alert(
    alert_data: Mapping[str, Any],
    *,
    webhook_url: Optional[str] = None,
    timeout: float = DEFAULT_TIMEOUT_SECONDS,
) -> dict:
    """Send a single alert to Discord.

    Args:
        alert_data: Mapping with keys ``type``, ``severity``, ``location``,
            ``source``, optional ``description``, optional ``timestamp``,
            optional ``id``.
        webhook_url: Override for the configured webhook (mainly for tests).
        timeout: HTTP timeout in seconds.

    Returns:
        Dict with keys:
          - ``sent`` (bool): True if Discord accepted the request.
          - ``skipped`` (bool): True if the severity didn't qualify.
          - ``status_code`` (int | None): HTTP status, or None on transport error.
          - ``reason`` (str | None): Human-readable explanation when not sent.
          - ``payload`` (dict): The exact JSON body that was (or would be) sent.

    Never raises on transport / Discord-side errors; raises only if the
    webhook URL is required but cannot be loaded.
    """
    severity = _normalize_severity(alert_data.get("severity"))
    embed = build_embed(alert_data)
    payload: dict[str, Any] = {"username": WEBHOOK_USERNAME, "embeds": [embed]}

    if severity not in NOTIFY_SEVERITIES:
        return {
            "sent": False,
            "skipped": True,
            "status_code": None,
            "reason": (
                f"Severity '{severity or 'unknown'}' does not qualify for "
                f"Discord notification (only {sorted(NOTIFY_SEVERITIES)})."
            ),
            "payload": payload,
        }

    url = webhook_url or get_discord_webhook_url(required=True)

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.post(url, json=payload)
    except httpx.HTTPError as exc:
        logger.exception("Discord webhook transport error: %s", exc)
        return {
            "sent": False,
            "skipped": False,
            "status_code": None,
            "reason": f"HTTP error: {exc}",
            "payload": payload,
        }

    ok = 200 <= response.status_code < 300
    if not ok:
        logger.warning(
            "Discord webhook returned %s: %s",
            response.status_code,
            response.text[:300],
        )

    return {
        "sent": ok,
        "skipped": False,
        "status_code": response.status_code,
        "reason": None if ok else f"Discord responded with HTTP {response.status_code}",
        "payload": payload,
    }
