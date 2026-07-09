$ErrorActionPreference = "Stop"

Push-Location "$PSScriptRoot\..\frontend"
try {
    npm install
    npm run build
}
finally {
    Pop-Location
}

