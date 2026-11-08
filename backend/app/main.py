from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.auth import router as auth_router
from app.api.v1.cases import router as cases_router
from app.api.v1.evidence import router as evidence_router
from app.api.v1.endpoints.analysis import router as analysis_router
from app.api.v1.endpoints.agent import router as agent_router
from app.api.v1.reports import router as reports_router
from app.api.v1.chain_of_custody import router as chain_of_custody_router
from app.api.v1.audit_logs import router as audit_logs_router
from app.core.config import settings
from app.core.startup import validate_startup
from app.middleware.auth import JWTValidationMiddleware
from app.middleware.audit import AuditMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    validate_startup()
    yield

from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException

def create_structured_error_handlers(app: FastAPI):
    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(request, exc):
        if isinstance(exc.detail, dict):
            content = dict(exc.detail)
            if "detail" not in content and "message" in content:
                content["detail"] = content["message"]
            return JSONResponse(status_code=exc.status_code, content=content)
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": str(exc.detail), "error_code": "HTTP_ERROR", "message": str(exc.detail)}
        )

    @app.exception_handler(Exception)
    async def global_exception_handler(request, exc):
        return JSONResponse(
            status_code=500,
            content={"error_code": "INTERNAL_ERROR", "message": "An unexpected error occurred on the server."}
        )


app = FastAPI(
    title=settings.project_name,
    version=settings.version,
    lifespan=lifespan,
)

create_structured_error_handlers(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(JWTValidationMiddleware)
app.add_middleware(AuditMiddleware)

app.include_router(auth_router, prefix=settings.api_v1_prefix)
app.include_router(cases_router, prefix=f"{settings.api_v1_prefix}/cases", tags=["cases"])
app.include_router(reports_router, prefix=f"{settings.api_v1_prefix}/cases")
app.include_router(evidence_router, prefix=settings.api_v1_prefix, tags=["evidence"])
app.include_router(analysis_router, prefix=settings.api_v1_prefix, tags=["analysis"])
app.include_router(agent_router, prefix=settings.api_v1_prefix, tags=["agent"])
app.include_router(chain_of_custody_router, prefix=f"{settings.api_v1_prefix}/chain-of-custody")
app.include_router(audit_logs_router, prefix=f"{settings.api_v1_prefix}/audit-logs")


@app.get("/")
def root() -> dict[str, str]:
    return {"service": settings.project_name, "status": "ok"}

@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "aletheia-backend", "version": settings.version}

