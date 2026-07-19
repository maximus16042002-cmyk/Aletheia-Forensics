from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.db.session import SessionLocal
from app.models.audit_log import AuditLog

class AuditMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)
        
        path = request.url.path
        if path.startswith("/api/v1/health") or path.startswith("/docs") or path.startswith("/openapi.json"):
            return response
            
        user_id = None
        if hasattr(request.state, "token_payload") and request.state.token_payload:
            user_id = request.state.token_payload.get("sub")
            
        # Write to DB synchronously since we are in async context (could block slightly, but okay for this scale)
        db = SessionLocal()
        try:
            audit_log = AuditLog(
                user_id=user_id,
                endpoint=path,
                http_method=request.method,
                action=self._infer_action(request.method, path),
                status=response.status_code,
                ip_address=request.client.host if request.client else None
            )
            db.add(audit_log)
            db.commit()
        except Exception:
            db.rollback()
        finally:
            db.close()
            
        return response
        
    def _infer_action(self, method: str, path: str) -> str:
        if "login" in path: return "Login"
        if "register" in path: return "Register"
        if method == "GET": return "View"
        if method == "POST": return "Create/Trigger"
        if method == "PUT" or method == "PATCH": return "Update"
        if method == "DELETE": return "Delete"
        return "Unknown"
