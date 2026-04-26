"""HTTP security headers middleware.

Adds the baseline browser-protection headers to every response. These are safe
defaults for an API consumed by a same-origin SPA; tighten ``Content-Security-Policy``
and add ``Permissions-Policy`` when the production hosting model is finalized.

Headers applied:

  Strict-Transport-Security: max-age=31536000; includeSubDomains
      Forces HTTPS for one year. Only meaningful when served over HTTPS, but
      harmless on HTTP responses (browsers ignore it then).

  X-Content-Type-Options: nosniff
      Stops browsers from MIME-sniffing responses away from the declared type.

  X-Frame-Options: DENY
      Disallows the API from being framed (defence-in-depth against
      click-jacking on accidentally-HTML responses).

  Referrer-Policy: strict-origin-when-cross-origin
      Trims the Referer header on cross-origin navigations.

  X-XSS-Protection: 0
      Modern recommendation: explicitly disable the legacy XSS auditor in
      browsers that still ship it (it has known bypass + side-channel issues).
"""
from __future__ import annotations

from typing import Mapping

from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response

DEFAULT_HEADERS: Mapping[str, str] = {
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-XSS-Protection": "0",
}


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Attach browser-security headers to every response."""

    def __init__(self, app, headers: Mapping[str, str] | None = None) -> None:
        super().__init__(app)
        self._headers: Mapping[str, str] = dict(headers) if headers else DEFAULT_HEADERS

    async def dispatch(
        self, request: Request, call_next: RequestResponseEndpoint
    ) -> Response:
        response = await call_next(request)
        for name, value in self._headers.items():
            # Don't clobber a header an inner handler intentionally set.
            if name not in response.headers:
                response.headers[name] = value
        return response
