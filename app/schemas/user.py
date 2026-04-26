"""Pydantic schemas for user management & invitation flows."""
from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field

UserRole = Literal["admin", "security_supervisor", "security_analyst", "viewer"]
UserStatus = Literal["pending", "active", "revoked", "deleted"]


class UserCreate(BaseModel):
    """Inbound payload for ``POST /api/users`` (invite a new user)."""

    email: EmailStr
    full_name: str = Field(..., min_length=1, max_length=120)
    role: UserRole


class UserResponse(BaseModel):
    """Public representation of a user."""

    id: str
    email: EmailStr
    full_name: str
    role: UserRole
    status: UserStatus
    created_at: datetime
    invitation_sent_at: Optional[datetime] = None


class InvitationActionResponse(BaseModel):
    """Response for resend / revoke invitation endpoints."""

    success: bool
    message: str
    user_id: str


class DeleteUserResponse(BaseModel):
    """Response for delete user endpoint."""

    success: bool
    message: str
    user_id: str


class PasswordResetRequest(BaseModel):
    """Inbound payload for ``POST /api/auth/password-reset/request``."""

    email: EmailStr


class PasswordResetResponse(BaseModel):
    """Generic response for password reset — never reveals account existence."""

    success: bool
    message: str
