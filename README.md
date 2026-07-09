# Document Forgery & Image Tamper Detection Forensics Platform

Repository scaffold for a future forensic analysis platform. This foundation intentionally contains no forensic algorithms yet.

## Architecture

- Frontend: React, Vite, TypeScript, Tailwind CSS, React Query, Zustand, React Router, Axios, shadcn/ui-style components
- Backend: FastAPI, SQLAlchemy 2.x, Alembic, Pydantic v2
- Database: Supabase PostgreSQL
- Authentication: FastAPI-managed JWT authentication and RBAC roles
- Optional future storage: Supabase Storage

Supabase is used only as managed PostgreSQL, with optional object storage later. The project does not use Supabase Auth, Edge Functions, Realtime, or the Supabase API layer.

## Services

- frontend: http://127.0.0.1:5173
- backend: http://127.0.0.1:8000
- backend health: http://127.0.0.1:8000/api/v1/health
- backend readiness: http://127.0.0.1:8000/api/v1/health/ready

## Supabase Setup

1. Create a Supabase project.
2. Open Project Settings > Database.
3. Copy the PostgreSQL connection string.
4. Convert it to SQLAlchemy's psycopg driver form:

```text
postgresql+psycopg://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require
```

Use the transaction pooler or direct connection string from Supabase. Keep `sslmode=require`.

5. Update [backend/.env](D:/CDX/backend/.env):

```env
APP_MODE=supabase
DATABASE_URL=postgresql+psycopg://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require
SUPABASE_PROJECT_URL=https://<project-ref>.supabase.co
SUPABASE_STORAGE_ENABLED=false
SUPABASE_STORAGE_BUCKET=forensics
JWT_SECRET_KEY=change-me-in-production
```

6. Update root [.env](D:/CDX/.env) with the same `DATABASE_URL` for shared tooling.

## Local Development

Backend:

```powershell
.\scripts\start_backend_local.ps1
```

Frontend:

```powershell
.\scripts\start_frontend_local.ps1
```

Validate the local development stack:

```powershell
.\scripts\validate_local_dev.ps1
```

This validation requires a real Supabase `DATABASE_URL`. No local PostgreSQL, Redis, Celery, MinIO, Docker, WSL, or psql installation is required.

## Database Migrations

Alembic remains the migration tool for Supabase PostgreSQL.

From the backend directory:

```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
```

Create a new migration after adding SQLAlchemy models:

```powershell
.\.venv\Scripts\python.exe -m alembic revision --autogenerate -m "describe change"
```

## Docker

Dockerfiles and `docker-compose.yml` remain in the repository for future deployment work. Compose no longer provisions PostgreSQL, Redis, Celery, or MinIO. The backend expects `DATABASE_URL` to point at Supabase.

## Current Scope

Implemented:

- Repository scaffold
- FastAPI application shell
- Health and readiness endpoints
- SQLAlchemy and Alembic wiring for Supabase PostgreSQL
- React/Vite application shell
- Environment templates
- Local startup and validation scripts

Not implemented yet:

- Error Level Analysis
- Metadata Analysis
- Copy-Move Detection
- Fusion Scoring
- PDF Report Generation
- JWT login flows and authorization enforcement
