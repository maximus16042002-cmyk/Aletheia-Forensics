$ErrorActionPreference = "Stop"

Push-Location "$PSScriptRoot\..\backend"
try {
    if (-not (Test-Path ".venv")) {
        python -m venv .venv
    }

    $python = ".\.venv\Scripts\python.exe"
    & $python -m pip install -r requirements.txt
    if ($LASTEXITCODE -ne 0) {
        throw "Backend dependency installation failed."
    }

    $databaseUrl = $env:DATABASE_URL
    if (-not $databaseUrl -and (Test-Path ".env")) {
        $databaseUrlLine = Get-Content ".env" |
            Where-Object { $_ -match "^DATABASE_URL=" } |
            Select-Object -First 1

        if ($databaseUrlLine) {
            $databaseUrl = $databaseUrlLine.Substring("DATABASE_URL=".Length)
        }
    }

    if (-not $databaseUrl -or $databaseUrl -match "<project-ref>|<password>|<region>") {
        Write-Host "Notice: DATABASE_URL not configured for Supabase. Defaulting to local SQLite (aletheia_dev.db)..." -ForegroundColor Yellow
        $env:DATABASE_URL = "sqlite:///aletheia_dev.db"
        $env:APP_MODE = "local"
    }

    & $python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
}
finally {
    Pop-Location
}
