#!/usr/bin/env sh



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