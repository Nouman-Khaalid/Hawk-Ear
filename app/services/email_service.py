"""Email service.

Two transports:

  1. **SMTP** via :mod:`aiosmtplib` when ``SMTP_HOST`` is configured.
  2. **Console fallback** otherwise — the message is logged + printed and the
     call returns ``sent=True`` so the calling flow can proceed in dev
     environments without an SMTP server.

The console fallback is loud on purpose so a misconfigured production deploy
is obvious in the logs.

Environment variables (all optional in console mode):
  SMTP_HOST       hostname of the SMTP server
  SMTP_PORT       integer port (default 587)
  SMTP_USERNAME   username for AUTH (optional)
  SMTP_PASSWORD   password for AUTH (optional)
  SMTP_USE_TLS    "1"/"true" to use STARTTLS (default "1")
  SMTP_FROM       From: header (default "Hawk-Ear <no-reply@hawkear.local>")
  APP_PUBLIC_URL  base URL used to build invitation accept links
"""
from __future__ import annotations

import logging
import os
from email.message import EmailMessage
from typing import Optional

logger = logging.getLogger(__name__)

DEFAULT_FROM = "Hawk-Ear <no-reply@hawkear.local>"
DEFAULT_APP_URL = "http://localhost:5173"


def _smtp_configured() -> bool:
    return bool(os.getenv("SMTP_HOST", "").strip())


def build_invitation_link(invitation_token: str) -> str:
    base = os.getenv("APP_PUBLIC_URL", DEFAULT_APP_URL).rstrip("/")
    return f"{base}/accept-invitation?token={invitation_token}"


def _render_invitation(
    *,
    to_email: str,
    full_name: str,
    role: str,
    invite_link: str,
    inviter_name: str,
) -> tuple[str, str, str]:
    """Return (subject, text_body, html_body)."""
    subject = f"You're invited to Hawk-Ear ({role})"
    text = (
        f"Hi {full_name},\n\n"
        f"{inviter_name} has invited you to join the Hawk-Ear Security platform "
        f"as a {role}.\n\n"
        f"Accept your invitation:\n  {invite_link}\n\n"
        f"This link will expire in 7 days. If you weren't expecting this email "
        f"you can safely ignore it.\n\n"
        f"— Hawk-Ear Security System\n"
    )
    html = (
        f"<p>Hi {full_name},</p>"
        f"<p><strong>{inviter_name}</strong> has invited you to join the "
        f"Hawk-Ear Security platform as a <strong>{role}</strong>.</p>"
        f'<p><a href="{invite_link}" style="display:inline-block;'
        f"padding:10px 18px;background:#3b82f6;color:#fff;text-decoration:none;"
        f'border-radius:6px">Accept invitation</a></p>'
        f"<p style='color:#64748b;font-size:12px'>This link expires in 7 days. "
        f"If you weren't expecting this email you can safely ignore it.</p>"
        f"<p style='color:#64748b;font-size:12px'>— Hawk-Ear Security System</p>"
    )
    return subject, text, html


async def _send_via_smtp(
    *,
    to_email: str,
    subject: str,
    text_body: str,
    html_body: Optional[str],
) -> dict:
    try:
        import aiosmtplib  # type: ignore[import-not-found]
    except ImportError as exc:
        return {
            "sent": False,
            "transport": "smtp",
            "reason": f"aiosmtplib not installed: {exc}",
        }

    host = os.getenv("SMTP_HOST", "").strip()
    port = int(os.getenv("SMTP_PORT", "587"))
    username = os.getenv("SMTP_USERNAME") or None
    password = os.getenv("SMTP_PASSWORD") or None
    use_tls = os.getenv("SMTP_USE_TLS", "1").strip().lower() in ("1", "true", "yes")
    sender = os.getenv("SMTP_FROM", DEFAULT_FROM)

    msg = EmailMessage()
    msg["From"] = sender
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.set_content(text_body)
    if html_body:
        msg.add_alternative(html_body, subtype="html")

    try:
        await aiosmtplib.send(
            msg,
            hostname=host,
            port=port,
            username=username,
            password=password,
            start_tls=use_tls,
        )
    except Exception as exc:
        logger.exception("SMTP send failed: %s", exc)
        return {
            "sent": False,
            "transport": "smtp",
            "reason": f"SMTP error: {exc}",
        }

    return {"sent": True, "transport": "smtp", "reason": None}


def _send_via_console(
    *,
    to_email: str,
    subject: str,
    text_body: str,
) -> dict:
    banner = "=" * 60
    rendered = (
        f"\n{banner}\n"
        f"  EMAIL (console transport — SMTP_HOST not configured)\n"
        f"  To:      {to_email}\n"
        f"  Subject: {subject}\n"
        f"{banner}\n"
        f"{text_body}\n"
        f"{banner}\n"
    )
    logger.info("Email dispatched via console transport to %s", to_email)
    print(rendered, flush=True)
    return {"sent": True, "transport": "console", "reason": None}


async def send_email(
    *,
    to_email: str,
    subject: str,
    text_body: str,
    html_body: Optional[str] = None,
) -> dict:
    """Send a single email via SMTP if configured, otherwise console fallback.

    Returns ``{sent: bool, transport: str, reason: Optional[str]}``.
    """
    if _smtp_configured():
        return await _send_via_smtp(
            to_email=to_email,
            subject=subject,
            text_body=text_body,
            html_body=html_body,
        )
    return _send_via_console(to_email=to_email, subject=subject, text_body=text_body)


async def send_invitation_email(
    *,
    to_email: str,
    full_name: str,
    role: str,
    invitation_token: str,
    inviter_name: str = "Your Hawk-Ear administrator",
) -> dict:
    """High-level helper: build invite link + render + send."""
    invite_link = build_invitation_link(invitation_token)
    subject, text_body, html_body = _render_invitation(
        to_email=to_email,
        full_name=full_name,
        role=role,
        invite_link=invite_link,
        inviter_name=inviter_name,
    )
    result = await send_email(
        to_email=to_email,
        subject=subject,
        text_body=text_body,
        html_body=html_body,
    )
    result["invite_link"] = invite_link
    return result


async def send_password_reset_email(
    *,
    to_email: str,
    reset_token: str,
) -> dict:
    """Send the password-reset link. Caller controls whether to invoke this."""
    base = os.getenv("APP_PUBLIC_URL", DEFAULT_APP_URL).rstrip("/")
    reset_link = f"{base}/reset-password?token={reset_token}"
    subject = "Reset your Hawk-Ear password"
    text_body = (
        f"A password reset was requested for this address.\n\n"
        f"Reset your password:\n  {reset_link}\n\n"
        f"This link will expire in 1 hour. If you didn't request a reset, "
        f"you can safely ignore this email.\n\n"
        f"— Hawk-Ear Security System\n"
    )
    return await send_email(to_email=to_email, subject=subject, text_body=text_body)
