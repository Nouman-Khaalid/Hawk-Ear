"""Users API.

Implements GAP-05 invitation lifecycle plus the hardened delete path.

Endpoints:
    POST   /api/users                              (admin) invite a new user
    GET    /api/users                              (admin) list all users
    POST   /api/users/{user_id}/resend-invitation  (admin) resend pending invite
    DELETE /api/users/{user_id}/revoke-invitation  (admin) revoke pending invite
    DELETE /api/users/{user_id}                    (admin) delete user (self-delete blocked)
"""
from __future__ import annotations

import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.auth_dependency import require_admin
from app.db.in_memory_users import USER_STORE, User
from app.schemas.user import (
    DeleteUserResponse,
    InvitationActionResponse,
    UserCreate,
    UserResponse,
)
from app.services.email_service import send_invitation_email

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/users", tags=["users"])


def _to_response(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        status=user.status,
        created_at=user.created_at,
        invitation_sent_at=user.invitation_sent_at,
    )


# ── Invite ────────────────────────────────────────────────────────────────────
@router.post(
    "",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Invite a new user (admin only).",
)
async def invite_user(
    payload: UserCreate,
    current: Annotated[User, Depends(require_admin)],
) -> UserResponse:
    try:
        user = await USER_STORE.create_invited(
            email=payload.email,
            full_name=payload.full_name,
            role=payload.role,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))

    try:
        await send_invitation_email(
            to_email=user.email,
            full_name=user.full_name,
            role=user.role,
            invitation_token=user.invitation_token or "",
            inviter_name=current.full_name,
        )
    except Exception as exc:  # never fail the create on email failure
        logger.exception("Invitation email failed: %s", exc)

    return _to_response(user)


# ── List ──────────────────────────────────────────────────────────────────────
@router.get(
    "",
    response_model=list[UserResponse],
    summary="List all users (admin only).",
)
async def list_users(
    _current: Annotated[User, Depends(require_admin)],
) -> list[UserResponse]:
    return [_to_response(u) for u in USER_STORE.all()]


# ── Resend invitation (GAP-05) ────────────────────────────────────────────────
@router.post(
    "/{user_id}/resend-invitation",
    response_model=InvitationActionResponse,
    summary="Resend a pending invitation email (admin only).",
)
async def resend_invitation(
    user_id: str,
    current: Annotated[User, Depends(require_admin)],
) -> InvitationActionResponse:
    user = USER_STORE.get(user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User '{user_id}' not found.",
        )
    if user.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Cannot resend invitation: user status is '{user.status}', "
                f"not 'pending'."
            ),
        )

    refreshed = await USER_STORE.refresh_invitation(user_id)
    assert refreshed is not None  # we just verified it exists

    try:
        await send_invitation_email(
            to_email=refreshed.email,
            full_name=refreshed.full_name,
            role=refreshed.role,
            invitation_token=refreshed.invitation_token or "",
            inviter_name=current.full_name,
        )
    except Exception as exc:
        logger.exception("Resend invitation email failed: %s", exc)
        # We still report success to the caller because the *invitation token*
        # was rotated and the mail can be re-attempted; the failure is logged.

    return InvitationActionResponse(
        success=True,
        message="Invitation resent",
        user_id=refreshed.id,
    )


# ── Revoke invitation (GAP-05) ────────────────────────────────────────────────
@router.delete(
    "/{user_id}/revoke-invitation",
    response_model=InvitationActionResponse,
    summary="Revoke a pending invitation (admin only).",
)
async def revoke_invitation(
    user_id: str,
    _current: Annotated[User, Depends(require_admin)],
) -> InvitationActionResponse:
    user = USER_STORE.get(user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User '{user_id}' not found.",
        )
    if user.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Cannot revoke invitation: user status is '{user.status}', "
                f"not 'pending'."
            ),
        )

    updated = await USER_STORE.set_status(user_id, "revoked")
    assert updated is not None

    return InvitationActionResponse(
        success=True,
        message="Invitation revoked",
        user_id=updated.id,
    )


# ── Delete (P3 FIX 2 — admin self-delete guard) ───────────────────────────────
@router.delete(
    "/{user_id}",
    response_model=DeleteUserResponse,
    summary="Delete a user (admin only). Admins cannot delete their own account.",
)
async def delete_user(
    user_id: str,
    current: Annotated[User, Depends(require_admin)],
) -> DeleteUserResponse:
    # P3 FIX 2: an admin must not be able to delete themselves.
    if current.id == user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin cannot delete their own account",
        )

    removed = await USER_STORE.delete(user_id)
    if removed is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User '{user_id}' not found.",
        )

    return DeleteUserResponse(
        success=True,
        message="User deleted",
        user_id=removed.id,
    )
