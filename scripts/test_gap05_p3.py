"""In-process integration tests for GAP-05 (resend/revoke) and the P3 fixes.

Runs the FastAPI app via :class:`httpx.ASGITransport` — no live server needed.

Run from the repo root::

    python scripts/test_gap05_p3.py

Exit code is the number of failed assertions; 0 means all green.
"""
from __future__ import annotations

import asyncio
import sys
import traceback
from pathlib import Path

# Windows console defaults to cp1252 — force UTF-8 so emoji / arrows / em-dashes
# in test names + console-transport emails don't crash the process.
for stream in (sys.stdout, sys.stderr):
    if hasattr(stream, "reconfigure"):
        try:
            stream.reconfigure(encoding="utf-8")
        except Exception:
            pass

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

# Optional: load .env if present (consistent with other scripts).
try:
    from dotenv import load_dotenv

    load_dotenv(ROOT / ".env")
except Exception:
    pass

import httpx  # noqa: E402

from app.db.in_memory_users import USER_STORE  # noqa: E402
from main import app  # noqa: E402


ADMIN_HEADERS = {"X-User-Id": "admin-001"}


# ── Tiny test harness ─────────────────────────────────────────────────────────
class TestResult:
    def __init__(self) -> None:
        self.passed: list[str] = []
        self.failed: list[tuple[str, str]] = []

    def ok(self, name: str) -> None:
        self.passed.append(name)
        print(f"  [PASS] {name}")

    def fail(self, name: str, reason: str) -> None:
        self.failed.append((name, reason))
        print(f"  [FAIL] {name}\n         {reason}")


def section(title: str) -> None:
    print(f"\n-- {title} ".ljust(70, "-"))


# ── Fixtures ──────────────────────────────────────────────────────────────────
async def make_client() -> httpx.AsyncClient:
    transport = httpx.ASGITransport(app=app)
    return httpx.AsyncClient(transport=transport, base_url="http://test")


async def seed_pending_user(
    client: httpx.AsyncClient, *, email: str, name: str, role: str = "viewer"
) -> str:
    """Create a pending user via the invite endpoint and return its id."""
    r = await client.post(
        "/api/users",
        json={"email": email, "full_name": name, "role": role},
        headers=ADMIN_HEADERS,
    )
    if r.status_code != 201:
        raise RuntimeError(
            f"Could not seed pending user: HTTP {r.status_code} body={r.text}"
        )
    return r.json()["id"]


# ── Tests ─────────────────────────────────────────────────────────────────────
async def test_resend_invitation(client: httpx.AsyncClient, results: TestResult) -> None:
    section("GAP-05 - Resend Invitation")

    # Success case
    user_id = await seed_pending_user(
        client, email="resend.target@example.com", name="Resend Target"
    )
    r = await client.post(
        f"/api/users/{user_id}/resend-invitation", headers=ADMIN_HEADERS
    )
    if r.status_code == 200 and r.json() == {
        "success": True,
        "message": "Invitation resent",
        "user_id": user_id,
    }:
        results.ok("resend pending user → 200 + correct payload")
    else:
        results.fail(
            "resend pending user",
            f"status={r.status_code} body={r.text}",
        )

    # 404 for unknown user
    r = await client.post(
        "/api/users/USR-DOESNOTEXIST/resend-invitation", headers=ADMIN_HEADERS
    )
    if r.status_code == 404:
        results.ok("resend unknown user → 404")
    else:
        results.fail(
            "resend unknown user",
            f"expected 404, got {r.status_code} body={r.text}",
        )

    # 400 for non-pending user (admin is active)
    r = await client.post(
        "/api/users/admin-001/resend-invitation", headers=ADMIN_HEADERS
    )
    if r.status_code == 400:
        results.ok("resend non-pending user → 400")
    else:
        results.fail(
            "resend non-pending user",
            f"expected 400, got {r.status_code} body={r.text}",
        )


async def test_revoke_invitation(client: httpx.AsyncClient, results: TestResult) -> None:
    section("GAP-05 - Revoke Invitation")

    user_id = await seed_pending_user(
        client, email="revoke.target@example.com", name="Revoke Target"
    )

    # Success case
    r = await client.delete(
        f"/api/users/{user_id}/revoke-invitation", headers=ADMIN_HEADERS
    )
    if r.status_code == 200 and r.json() == {
        "success": True,
        "message": "Invitation revoked",
        "user_id": user_id,
    }:
        results.ok("revoke pending user → 200 + correct payload")
    else:
        results.fail(
            "revoke pending user",
            f"status={r.status_code} body={r.text}",
        )

    # Status was actually flipped
    refetched = USER_STORE.get(user_id)
    if refetched is not None and refetched.status == "revoked":
        results.ok("revoked user is in 'revoked' status")
    else:
        results.fail(
            "revoked user status",
            f"expected status='revoked', got {refetched.status if refetched else 'None'}",
        )

    # 404 for unknown user
    r = await client.delete(
        "/api/users/USR-MISSING/revoke-invitation", headers=ADMIN_HEADERS
    )
    if r.status_code == 404:
        results.ok("revoke unknown user → 404")
    else:
        results.fail(
            "revoke unknown user",
            f"expected 404, got {r.status_code} body={r.text}",
        )

    # 400 for already-revoked user (status is 'revoked', not 'pending')
    r = await client.delete(
        f"/api/users/{user_id}/revoke-invitation", headers=ADMIN_HEADERS
    )
    if r.status_code == 400:
        results.ok("revoke already-revoked user → 400")
    else:
        results.fail(
            "revoke already-revoked user",
            f"expected 400, got {r.status_code} body={r.text}",
        )


async def test_admin_self_delete_guard(
    client: httpx.AsyncClient, results: TestResult
) -> None:
    section("P3 FIX 2 - Admin self-delete guard")

    r = await client.delete("/api/users/admin-001", headers=ADMIN_HEADERS)
    if r.status_code == 403:
        body = r.json()
        if "Admin cannot delete their own account" in str(body):
            results.ok("admin self-delete → 403 with correct message")
        else:
            results.fail(
                "admin self-delete message",
                f"expected message about self-delete, got {body}",
            )
    else:
        results.fail(
            "admin self-delete",
            f"expected 403, got {r.status_code} body={r.text}",
        )

    # And confirm admin can still delete OTHERS
    other_id = await seed_pending_user(
        client, email="kickme@example.com", name="Other User"
    )
    r = await client.delete(f"/api/users/{other_id}", headers=ADMIN_HEADERS)
    if r.status_code == 200 and r.json().get("success") is True:
        results.ok("admin can delete a different user → 200")
    else:
        results.fail(
            "admin can delete other user",
            f"status={r.status_code} body={r.text}",
        )


async def test_password_reset_generic_response(
    client: httpx.AsyncClient, results: TestResult
) -> None:
    section("P3 FIX 1 - Password reset generic response")

    expected_message = (
        "If an account exists for that email, a password reset link has been sent."
    )

    # Existing account
    r1 = await client.post(
        "/api/auth/password-reset/request",
        json={"email": "admin@hawkear.io"},
    )
    # Unknown account
    r2 = await client.post(
        "/api/auth/password-reset/request",
        json={"email": "nope.never.heard@example.com"},
    )

    if r1.status_code == 200 and r2.status_code == 200:
        results.ok("password reset returns 200 for both known and unknown emails")
    else:
        results.fail(
            "password reset status codes",
            f"r1={r1.status_code} r2={r2.status_code}",
        )

    if r1.json() == r2.json() == {"success": True, "message": expected_message}:
        results.ok("password reset bodies are identical (no account-existence leak)")
    else:
        results.fail(
            "password reset body parity",
            f"r1={r1.json()} r2={r2.json()}",
        )


async def test_security_headers(
    client: httpx.AsyncClient, results: TestResult
) -> None:
    section("P3 FIX 3 - Security headers on every response")

    r = await client.get("/health")
    expected = {
        "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "X-XSS-Protection": "0",
    }

    for header, value in expected.items():
        actual = r.headers.get(header)
        if actual == value:
            results.ok(f"{header}: {value}")
        else:
            results.fail(
                f"{header}",
                f"expected '{value}', got '{actual}'",
            )

    # Headers should also appear on error responses (e.g. 404).
    r404 = await client.get("/this-path-does-not-exist")
    if r404.headers.get("X-Frame-Options") == "DENY":
        results.ok("security headers present on 404 response")
    else:
        results.fail(
            "security headers on 404",
            f"X-Frame-Options on 404 was '{r404.headers.get('X-Frame-Options')}'",
        )


# ── Runner ────────────────────────────────────────────────────────────────────
async def run_all() -> int:
    print("Hawk-Ear - GAP-05 + P3 in-process test suite")
    print("=" * 70)

    results = TestResult()

    USER_STORE.reset()
    client = await make_client()

    try:
        await test_resend_invitation(client, results)
        USER_STORE.reset()
        await test_revoke_invitation(client, results)
        USER_STORE.reset()
        await test_admin_self_delete_guard(client, results)
        USER_STORE.reset()
        await test_password_reset_generic_response(client, results)
        USER_STORE.reset()
        await test_security_headers(client, results)
    except Exception:
        traceback.print_exc()
        results.fail("test runner", "uncaught exception (see traceback above)")
    finally:
        await client.aclose()

    print()
    print("=" * 70)
    total = len(results.passed) + len(results.failed)
    print(f"Summary: {len(results.passed)}/{total} passed")
    if results.failed:
        print("\nFailures:")
        for name, reason in results.failed:
            print(f"  - {name}: {reason}")
    return len(results.failed)


if __name__ == "__main__":
    raise SystemExit(asyncio.run(run_all()))
