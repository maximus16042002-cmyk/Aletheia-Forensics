$ErrorActionPreference = "Stop"

function Invoke-Checked {
    param([Parameter(Mandatory = $true)][scriptblock]$Command)

    & $Command
    if ($LASTEXITCODE -ne 0) {
        throw "Command failed with exit code $LASTEXITCODE"
    }
}

Push-Location "$PSScriptRoot\..\backend"
try {
    if (-not (Test-Path ".venv")) {
        python -m venv .venv
    }

    $python = ".\.venv\Scripts\python.exe"
    Invoke-Checked { & $python -m pip install --upgrade pip }
    Invoke-Checked { & $python -m pip install -r requirements.txt }
    Invoke-Checked { & $python -m pip check }
    Invoke-Checked { & $python -m compileall app }
    Invoke-Checked { & $python -c "from app.core.config import settings; print('backend configuration loaded'); print(f'app_mode={settings.app_mode}')" }
    Invoke-Checked { & $python -m pytest tests -v }
}
finally {
    Pop-Location
}
