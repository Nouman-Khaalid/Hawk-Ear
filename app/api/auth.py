"""Auth API.

Currently exposes the password-reset request endpoint. The login / token-refresh
endpoints will land here once :mod:`app.core.security` is implemented.

P3 FIX 1 — Account-existence-disclosure:
    The reset endpoint always returns the same generic success message,
    regardless of whether an account exists for the supplied email. This
    prevents attackers from harvesting valid email addresses by probing the
    endpoint. The actual reset email is only dispatched when an account
    exists, but the response is identical in either case.
"""
from __future__ import annotations

import logging
import secrets

from fastapi import APIRouter, status

from app.db.in_memory_users import USER_STORE
from app.schemas.user import PasswordResetRequest, PasswordResetResponse
from app.services.email_service import send_password_reset_email

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/auth", tags=["auth"])

GENERIC_RESET_MESSAGE = (
    "If an account exists for that email, a password reset link has been sent."
)


@router.post(
    "/password-reset/request",
    response_model=PasswordResetResponse,
    status_code=status.HTTP_200_OK,
    summary="Request a password reset email (does not reveal account existence).",
)
async def request_password_reset(payload: PasswordResetRequest) -> PasswordResetResponse:
    """Always returns the same generic success — never confirm or deny the email."""
    user = USER_STORE.get_by_email(str(payload.email))

    if user is not None and user.status == "active":
        # Real account: dispatch the actual reset email. We swallow any
        # transport failure so the response is identical regardless.
        token = secrets.token_urlsafe(32)
        try:
            await send_password_reset_email(to_email=user.email, reset_token=token)
        except Exception as exc:  # noqa: BLE001 — must not leak failure
            logger.exception("Password reset email dispatch failed: %s", exc)
    else:
        # No account, or non-active account. Log internally only.
        logger.info(
            "Password reset requested for unknown or inactive email: %s",
            payload.email,
        )

    return PasswordResetResponse(success=True, message=GENERIC_RESET_MESSAGE)
