#!/usr/bin/env sh

set -e

echo "Starting backend initialization..."

# Run database migrations
echo "Running Alembic migrations..."
alembic upgrade head

# Seed default admin data
echo "Seeding default data..."
python -m app.db.seed

# Start the web server
echo "Starting Uvicorn..."
exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}