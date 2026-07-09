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

    & $python -m app.db.seed
    if ($LASTEXITCODE -ne 0) {
        throw "Default admin seed failed."
    }
}
finally {
    Pop-Location
}
