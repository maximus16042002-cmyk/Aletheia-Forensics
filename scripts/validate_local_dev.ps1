$ErrorActionPreference = "Stop"

function Invoke-Checked {
    param([Parameter(Mandatory = $true)][scriptblock]$Command)

    & $Command
    if ($LASTEXITCODE -ne 0) {
        throw "Command failed with exit code $LASTEXITCODE"
    }
}

Push-Location "$PSScriptRoot\.."
try {
    $backendEnvPath = ".\backend\.env"
    $databaseUrl = $env:DATABASE_URL

    if (-not $databaseUrl -and (Test-Path $backendEnvPath)) {
        $databaseUrlLine = Get-Content $backendEnvPath |
            Where-Object { $_ -match "^DATABASE_URL=" } |
            Select-Object -First 1

        if ($databaseUrlLine) {
            $databaseUrl = $databaseUrlLine.Substring("DATABASE_URL=".Length)
        }
    }

    if (-not $databaseUrl -or $databaseUrl -match "<project-ref>|<password>|<region>|localhost|127\.0\.0\.1") {
        throw "Set DATABASE_URL in backend\.env to the Supabase PostgreSQL connection string before running local validation."
    }

    Invoke-Checked { .\scripts\validate_backend.ps1 }

    Push-Location ".\frontend"
    try {
        Invoke-Checked { npm install }
        Invoke-Checked { npm run build }
        Invoke-Checked { npm run lint }
    }
    finally {
        Pop-Location
    }

    $backend = Start-Process -FilePath ".\backend\.venv\Scripts\python.exe" `
        -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000" `
        -WorkingDirectory ".\backend" `
        -PassThru `
        -WindowStyle Hidden

    try {
        $deadline = (Get-Date).AddSeconds(45)
        do {
            try {
                $health = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/health" -TimeoutSec 2
                if ($health.status -eq "healthy") {
                    Write-Host "Backend health endpoint ok."
                    break
                }
            }
            catch {
                Start-Sleep -Seconds 1
            }
        } while ((Get-Date) -lt $deadline)

        if ((Get-Date) -ge $deadline) {
            throw "Timed out waiting for backend health endpoint."
        }

        try {
            $readiness = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/health/ready" -TimeoutSec 5
            Write-Host "Backend readiness: database=$($readiness.database)"
        }
        catch {
            throw "Backend readiness failed. Verify DATABASE_URL points to Supabase PostgreSQL and includes sslmode=require."
        }
    }
    finally {
        Stop-Process -Id $backend.Id -Force -ErrorAction SilentlyContinue
    }

    Write-Host "Local development validation completed."
}
finally {
    Pop-Location
}
