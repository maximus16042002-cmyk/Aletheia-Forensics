#!/usr/bin/env sh

export APP_MODE="supabase"
export DATABASE_URL="postgresql+psycopg://postgres.yypalitmberjtjhcyyif:Bently31%242006@aws-1-ap-south-1.pooler.supabase.com:6543/postgres?sslmode=require"
export SUPABASE_PROJECT_URL="https://yypalitmberjtjhcyyif.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl5cGFsaXRtYmVyanRqaGN5eWlmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzYxODc1NywiZXhwIjoyMDk5MTk0NzU3fQ.sevbs9wrAL8ZxZYjJjB9Asb-6NvOkUH9l9W9f8cJ_yg"
export SUPABASE_STORAGE_ENABLED="false"
export SUPABASE_STORAGE_BUCKET="forensics"
export JWT_SECRET_KEY="change-me-in-production"
export CORS_ORIGINS="https://aletheia-forensics.vercel.app"

run_app() {
    echo "Starting backend initialization..."
    
    if ! alembic upgrade head; then
        echo "Alembic migrations failed!"
        return 1
    fi

    if ! python -m app.db.seed; then
        echo "Database seeding failed!"
        return 1
    fi

    echo "Starting Uvicorn..."
    if ! uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}; then
        echo "Uvicorn failed!"
        return 1
    fi
}

run_app > /app/startup.log 2>&1

echo "Application crashed. Starting fallback log server..."
python -m http.server ${PORT:-8000} --directory /app