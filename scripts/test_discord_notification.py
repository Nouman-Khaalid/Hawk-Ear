"""Smoke test for the Discord notification service.

Sends a single CRITICAL alert to the configured webhook and prints the
outcome. Intended to be run from the repo root:

    python scripts/test_discord_notification.py

Exit codes:
    0 — sent successfully
    1 — sent failed (HTTP error, webhook rejected, etc.)
    2 — configuration error (DISCORD_WEBHOOK_URL not set or invalid)
"""
from __future__ import annotations

import asyncio
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

# Make the repo root importable so `app.*` resolves when running this file directly.
ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

# Optional: load a local .env if python-dotenv is available.
try:
    from dotenv import load_dotenv

    load_dotenv(ROOT / ".env")
except Exception:
    pass

from app.core.discord_config import get_discord_webhook_url  # noqa: E402
from app.services.discord_notification_service import (  # noqa: E402
    build_embed,
    send_discord_alert,
)


SAMPLE_ALERT: dict = {
    "id": "ALR-TEST001",
    "type": "Keyword Detection",
    "severity": "critical",
    "location": "Zone B · East Perimeter",
    "source": "Audio Stream STR-04",
    "description": (
        'Critical keyword "evacuation" detected with 94% confidence. '
        "Forwarded to on-call supervisor."
    ),
    "timestamp": datetime.now(timezone.utc).isoformat(),
}


async def main() -> int:
    print("Hawk-Ear · Discord notification smoke test")
    print("-" * 50)

    # 1. Validate config
    try:
        url = get_discord_webhook_url(required=True)
    except RuntimeError as exc:
        print(f"[!] Configuration error: {exc}")
        print("    Set DISCORD_WEBHOOK_URL in .env (or shell env) and retry.")
        print("    Embed payload that WOULD have been sent:")
        print(json.dumps(build_embed(SAMPLE_ALERT), indent=2))
        return 2

    host = url.split("/")[2] if "://" in url else "?"
    print(f"[i] Webhook host : {host}")
    print(f"[i] Severity     : {SAMPLE_ALERT['severity'].upper()}")
    print(f"[i] Alert type   : {SAMPLE_ALERT['type']}")
    print(f"[i] Location     : {SAMPLE_ALERT['location']}")
    print()

    # 2. Send
    result = await send_discord_alert(SAMPLE_ALERT)

    # 3. Report
    if result.get("sent"):
        print(f"[OK] Sent successfully (HTTP {result.get('status_code')})")
        return 0

    if result.get("skipped"):
        print(f"[--] Skipped: {result.get('reason')}")
        return 1

    print(f"[X] Send failed : {result.get('reason')}")
    print(f"    HTTP status : {result.get('status_code')}")
    return 1


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
