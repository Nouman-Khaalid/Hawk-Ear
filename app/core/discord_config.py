"""Discord webhook configuration.

Loads the Discord webhook URL from the environment with strict validation so
misconfiguration is surfaced loudly instead of silently dropping notifications.
"""
from __future__ import annotations

import os
from typing import Optional

ENV_VAR = "DISCORD_WEBHOOK_URL"
PLACEHOLDER = "your_webhook_url_here"
_VALID_PREFIXES = (
    "https://discord.com/api/webhooks/",
    "https://discordapp.com/api/webhooks/",
    "https://canary.discord.com/api/webhooks/",
    "https://ptb.discord.com/api/webhooks/",
)


def get_discord_webhook_url(*, required: bool = True) -> Optional[str]:
    """Return the Discord webhook URL from the environment.

    Args:
        required: When True (default), raise ``RuntimeError`` if the variable
            is missing, blank, or still set to the placeholder value. When
            False, return ``None`` instead.

    Raises:
        RuntimeError: When ``required`` is True and the variable is unusable,
            or when the variable is set but does not look like a Discord
            webhook URL (regardless of ``required``).
    """
    raw = os.getenv(ENV_VAR, "").strip()

    if not raw or raw == PLACEHOLDER:
        if required:
            raise RuntimeError(
                f"{ENV_VAR} is not set. Add it to your .env file with a valid "
                "Discord webhook URL "
                "(https://discord.com/api/webhooks/<id>/<token>)."
            )
        return None

    if not raw.startswith(_VALID_PREFIXES):
        raise RuntimeError(
            f"{ENV_VAR} does not look like a Discord webhook URL. "
            f"Expected a value starting with one of {_VALID_PREFIXES}."
        )

    return raw
