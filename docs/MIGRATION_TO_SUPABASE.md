# Migration To Supabase

## What Changed

The project now treats Supabase PostgreSQL as the permanent database solution. Local PostgreSQL provisioning has been removed from the active development workflow.

FastAPI still owns application behavior, JWT authentication, RBAC, and future API logic. SQLAlchemy and Alembic remain the database access and migration layers. Supabase is used only as managed PostgreSQL, with optional object storage later.

## Removed Local Dependencies

- Local PostgreSQL service assumptions
- `psql` assumptions
- Local database users and passwords
- Local database provisioning scripts
- Redis from active local development
- Celery from active local development
- MinIO from active local development

## Preserved

- FastAPI backend architecture
- SQLAlchemy 2.x
- Alembic migrations
- Pydantic v2 settings
- JWT authentication direction
- RBAC role constants
- Existing frontend architecture
- Dockerfiles and Compose for future deployment work

## Required Environment Variables

Backend:

```env
APP_MODE=supabase
DATABASE_URL=postgresql+psycopg://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require
SUPABASE_PROJECT_URL=https://<project-ref>.supabase.co
SUPABASE_STORAGE_ENABLED=false
SUPABASE_STORAGE_BUCKET=forensics
JWT_SECRET_KEY=change-me-in-production
```

Frontend:

```env
VITE_API_BASE_URL=/api/v1
VITE_PROXY_TARGET=http://localhost:8000
```

## Connecting To Supabase

1. Create a Supabase project.
2. Copy the database connection string from Project Settings > Database.
3. Use the SQLAlchemy psycopg driver prefix:

```text
postgresql+psycopg://...
```

4. Ensure SSL is enabled:

```text
?sslmode=require
```

5. Paste the final value into `backend/.env` as `DATABASE_URL`.
6. Run:

```powershell
.\scripts\validate_local_dev.ps1
```

## Notes

Do not use Supabase Auth, Edge Functions, Realtime, or the Supabase API layer for this project. Authentication remains a FastAPI JWT implementation.
