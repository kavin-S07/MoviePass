from fastapi import Depends, HTTPException, Request, status
import os
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer


# HttpOnly cookie the FastAPI side sets with the short-lived access token.
ACCESS_COOKIE_NAME = "access_token"


# Declares Bearer auth for OpenAPI/Swagger while keeping extraction flexible.
# auto_error=False preserves existing behavior (query-token fallback, custom 401).
_bearer_scheme = HTTPBearer(
    auto_error=False,
    scheme_name="BearerAuth",
    description="JWT access token. In Swagger, click Authorize and paste the access token only.",
)


# Resolve the token from the Authorization header (standard clients
# such as Swagger/Postman), falling back to the access-token cookie the
# browser sends on same-origin requests, then the ?token= query param.
def get_token(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> str:

    # Prefer FastAPI security credentials (adds OpenAPI bearer scheme)
    if credentials and credentials.scheme.lower() == "bearer" and credentials.credentials:

        token = credentials.credentials.strip()

        if token:

            return token

    # Backward-compatible manual header parsing
    auth_header = request.headers.get("Authorization", "")

    if auth_header.startswith("Bearer "):

        token = auth_header[len("Bearer "):].strip()

        if token:

            return token

    # Cookie fallback: app-specific HttpOnly access cookie, then legacy shared cookie.
    token = request_access_token(request)

    if token:

        return token

    # Backward-compatible query param token (used by existing frontend flows)
    token = request.query_params.get("token", "").strip()

    if token:

        return token

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Missing token. Send Authorization: Bearer <token>, an access_token cookie, or ?token=<token>",
    )


# Independent authentication cookie namespaces per frontend application.
# Cookies are shared across ports on localhost, so separate names are required.
BOOKER_ACCESS_COOKIE_NAME = "booker_access_token"
BOOKER_REFRESH_COOKIE_NAME = "booker_refresh_token"
OWNER_ACCESS_COOKIE_NAME = "owner_access_token"
OWNER_REFRESH_COOKIE_NAME = "owner_refresh_token"

LEGACY_ACCESS_COOKIE_NAME = "access_token"
LEGACY_REFRESH_COOKIE_NAME = "refresh_token"

REFRESH_COOKIE_PATH = "/auth"


def normalize_app(value: str | None) -> str:
    v = (value or "").strip().lower()
    if v in ("owner", "theatre_owner", "theatre-owner"):
        return "owner"
    return "booker"


def get_app_kind(request: Request) -> str:
    """Identify which frontend app the request belongs to.

    Uses explicit X-App header from React first, then Origin/Referer.
    """
    header = request.headers.get("X-App") or request.headers.get("X-Frontend-App")
    if header:
        return normalize_app(header)

    origin = request.headers.get("origin") or ""
    referer = request.headers.get("referer") or ""
    owner_url = os.environ.get("OWNER_FRONTEND_URL", "http://localhost:5174").rstrip("/")

    if origin.rstrip("/") == owner_url or referer.startswith(owner_url + "/") or referer.rstrip("/") == owner_url:
        return "owner"

    # localhost:5174 fallback for environments without OWNER_FRONTEND_URL
    if "localhost:5174" in origin or "localhost:5174" in referer or "127.0.0.1:5174" in origin or "127.0.0.1:5174" in referer:
        return "owner"

    return "booker"


def access_cookie_name(app: str | None) -> str:
    return OWNER_ACCESS_COOKIE_NAME if normalize_app(app) == "owner" else BOOKER_ACCESS_COOKIE_NAME


def refresh_cookie_name(app: str | None) -> str:
    return OWNER_REFRESH_COOKIE_NAME if normalize_app(app) == "owner" else BOOKER_REFRESH_COOKIE_NAME


def request_access_token(request: Request) -> str:
    app = get_app_kind(request)
    # Prefer app-specific cookie, then legacy shared cookie for backward compatibility.
    return (
        (request.cookies.get(access_cookie_name(app), "") or "").strip()
        or (request.cookies.get(LEGACY_ACCESS_COOKIE_NAME, "") or "").strip()
    )


def request_refresh_token(request: Request) -> str:
    app = get_app_kind(request)
    return (
        (request.cookies.get(refresh_cookie_name(app), "") or "").strip()
        or (request.cookies.get(LEGACY_REFRESH_COOKIE_NAME, "") or "").strip()
    )
