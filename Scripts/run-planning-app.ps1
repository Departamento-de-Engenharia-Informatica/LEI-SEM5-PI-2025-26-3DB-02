# ---------------------------------------------------
# Script: run-planning-app.ps1
# Description: Cleans, builds and runs the Planning API (no tests, no bootstrap).
# ---------------------------------------------------

# Get the folder where the script is located
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition

# Go to the project root (parent of Scripts)
$ProjectRoot = Join-Path $ScriptDir ".." | Resolve-Path
Set-Location $ProjectRoot

# Stop script execution if any command fails
$ErrorActionPreference = "Stop"

function Run-Step($message, $command) {
    Write-Host ""
    Write-Host "==> $message" -ForegroundColor Cyan
    & $command
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: Failed to execute '$command'" -ForegroundColor Red
        exit $LASTEXITCODE
    }
}

# ---------------------------------------------------
# Project path (ADAPTA SE FOR PRECISO)
# ---------------------------------------------------
# Exemplo: se o csproj se chamar diferente, muda esta linha
$planningProject = "Planning\APBA_PlanningAPI.csproj"

# ---------------------------------------------------
# Steps: clean, build, run
# ---------------------------------------------------
Run-Step "Cleaning Planning project..." { dotnet clean $planningProject }
Run-Step "Building Planning project..." { dotnet build $planningProject }
$env:ASPNETCORE_URLS = "https://localhost:7124"
$env:ASPNETCORE_ENVIRONMENT = "Development"

Run-Step "Starting Planning API..." { dotnet run --project $planningProject --launch-profile https }
