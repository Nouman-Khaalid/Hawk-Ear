"""Hawk-Ear FastAPI application entrypoint.

Run locally::

    uvicorn main:app --reload --port 8000

This module assembles the app from the routers under ``app/api/`` and applies
the security headers middleware to every response.
"""
from __future__ import annotations

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.alerts import router as alerts_router
from app.api.auth import router as auth_router
from app.api.users import router as users_router
from app.core.security_middleware import SecurityHeadersMiddleware

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)

app = FastAPI(
    title="Hawk-Ear API",
    description="AI-driven live audio threat detection and analysis platform.",
    version="0.1.0",
)

# ── Middleware ────────────────────────────────────────────────────────────────
# Security headers first so they wrap everything (including CORS pre-flights).
app.add_middleware(SecurityHeadersMiddleware)

# CORS for the local Vite dev server. Tighten in production.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Request-Id"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(alerts_router)
app.include_router(users_router)
app.include_router(auth_router)


@app.get("/health", tags=["meta"], summary="Liveness probe.")
async def health() -> dict:
    return {"status": "ok", "service": "hawk-ear-api", "version": app.version}
