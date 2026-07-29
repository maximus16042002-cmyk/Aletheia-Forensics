#!/usr/bin/env sh

{
  echo "Starting backend initialization..."
  alembic upgrade head
  python -m app.db.seed
  uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}
} > /app/startup.log 2>&1 || true

echo "Application crashed. Starting fallback log server..."
python -m http.server ${PORT:-8000} --directory /app