$ErrorActionPreference = "Stop"

docker compose config --quiet
docker compose up --build -d
docker compose ps

$services = @("frontend", "backend")
$deadline = (Get-Date).AddMinutes(5)

do {
    $unhealthy = @()
    foreach ($service in $services) {
        $status = docker inspect --format "{{.State.Health.Status}}" "forensics_$service" 2>$null
        if ($LASTEXITCODE -ne 0 -or $status -ne "healthy") {
            $unhealthy += "$service=$status"
        }
    }

    if ($unhealthy.Count -eq 0) {
        Write-Host "All services are healthy."
        exit 0
    }

    Write-Host "Waiting for health checks: $($unhealthy -join ', ')"
    Start-Sleep -Seconds 5
} while ((Get-Date) -lt $deadline)

docker compose ps
throw "Timed out waiting for healthy services."
