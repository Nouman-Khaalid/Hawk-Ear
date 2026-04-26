"""In-memory user store.

Stub implementation backing the user-management endpoints until the real
persistence layer (``app/db/postgres.py`` + SQLAlchemy models in
``app/db/models/``) is wired up. The public surface is intentionally narrow so
that swapping it for a SQL-backed repository later is straightforward.

Thread-safety: a single asyncio.Lock guards mutations because FastAPI runs the
event loop in a single thread, but we still want to serialize concurrent
mutating requests cleanly.
"""
from __future__ import annotations

import asyncio
import secrets
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from app.schemas.user import UserRole, UserStatus


def _now() -> datetime:
    return datetime.now(timezone.utc)


@dataclass
class User:
    id: str
    email: str
    full_name: str
    role: UserRole
    status: UserStatus
    created_at: datetime = field(default_factory=_now)
    invitation_token: Optional[str] = None
    invitation_sent_at: Optional[datetime] = None


class UserStore:
    """Process-local user store. Replace with a SQL repo when DB is online."""

    def __init__(self) -> None:
        self._users: dict[str, User] = {}
        self._lock = asyncio.Lock()
        self._seed()

    # ── seed ───────────────────────────────────────────────────────────────
    def _seed(self) -> None:
        admin = User(
            id="admin-001",
            email="admin@hawkear.io",
            full_name="System Administrator",
            role="admin",
            status="active",
        )
        self._users[admin.id] = admin

    def reset(self) -> None:
        """Wipe and re-seed. Used by tests."""
        self._users.clear()
        self._seed()

    # ── reads ──────────────────────────────────────────────────────────────
    def get(self, user_id: str) -> Optional[User]:
        return self._users.get(user_id)

    def get_by_email(self, email: str) -> Optional[User]:
        target = email.strip().lower()
        for u in self._users.values():
            if u.email.lower() == target:
                return u
        return None

    def all(self) -> list[User]:
        return list(self._users.values())

    # ── writes ─────────────────────────────────────────────────────────────
    async def create_invited(
        self,
        *,
        email: str,
        full_name: str,
        role: UserRole,
    ) -> User:
        async with self._lock:
            if self.get_by_email(email) is not None:
                raise ValueError("A user with this email already exists.")
            user = User(
                id=f"USR-{uuid4().hex[:8].upper()}",
                email=email.strip(),
                full_name=full_name.strip(),
                role=role,
                status="pending",
                invitation_token=secrets.token_urlsafe(32),
                invitation_sent_at=_now(),
            )
            self._users[user.id] = user
            return user

    async def refresh_invitation(self, user_id: str) -> Optional[User]:
        async with self._lock:
            user = self._users.get(user_id)
            if user is None:
                return None
            user.invitation_token = secrets.token_urlsafe(32)
            user.invitation_sent_at = _now()
            return user

    async def set_status(self, user_id: str, status: UserStatus) -> Optional[User]:
        async with self._lock:
            user = self._users.get(user_id)
            if user is None:
                return None
            user.status = status
            if status == "revoked":
                user.invitation_token = None
            return user

    async def delete(self, user_id: str) -> Optional[User]:
        async with self._lock:
            return self._users.pop(user_id, None)


# Module-level singleton consumed by the API layer.
USER_STORE = UserStore()
