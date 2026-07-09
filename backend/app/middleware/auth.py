from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

from app.services.auth import InvalidTokenError, decode_token


class JWTValidationMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        authorization = request.headers.get("Authorization")
        if authorization and authorization.lower().startswith("bearer "):
            token = authorization.split(" ", 1)[1].strip()
            try:
                request.state.token_payload = decode_token(token, "access")
            except InvalidTokenError:
                return JSONResponse(
                    {"detail": "Invalid or expired access token."}, status_code=401
                )

        return await call_next(request)
