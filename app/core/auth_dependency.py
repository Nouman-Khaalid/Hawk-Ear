"""Auth dependency — header-based stub.

Identifies the caller via the ``X-User-Id`` request header and looks the user
up in :mod:`app.db.in_memory_users`. Replace with a JWT-based dependency
once ``app/core/security.py`` (token issuance/verification) is implemented.

Usage::

    from app.core.auth_dependency import get_current_user, require_admin

    @router.delete("/api/users/{user_id}")
    async def delete_user(
        user_id: str,
        current: User = Depends(require_admin),
    ): ...
"""
from __future__ import annotations

from typing import Annotated, Optional

from fastapi import Depends, Header, HTTPException, status

from app.db.in_memory_users import USER_STORE, User


async def get_current_user(
    x_user_id: Annotated[Optional[str], Header(alias="X-User-Id")] = None,
) -> User:
    """Resolve the calling user from ``X-User-Id``.

    Raises 401 if the header is missing or no matching active user exists.
    """
    if not x_user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing X-User-Id header.",
        )
    user = USER_STORE.get(x_user_id.strip())
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unknown user.",
        )
    if user.status not in ("active", "pending"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User is not active.",
        )
    return user


async def require_admin(
    current: Annotated[User, Depends(get_current_user)],
) -> User:
    """Like :func:`get_current_user` but additionally requires admin role."""
    if current.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator privileges required.",
        )
    return current
