# ---------------------------------------------------
# Script: run-backend-app.ps1
# Description: Cleans build folders, builds, tests, and runs the project in development mode.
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

# Project paths
$apiProject = "Backend\APBA_PortManagementAPI.csproj"
$testProject = "Backend\Tests\Tests.csproj"
$testFolder = "Backend\Tests"

# ----------------------------
# Step 1: Delete bin and obj folders inside Tests
# ----------------------------
$binPath = Join-Path $testFolder "bin"
$objPath = Join-Path $testFolder "obj"

if (Test-Path $binPath) {
    Write-Host "Deleting Tests\bin folder..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force $binPath
} else {
    Write-Host "No bin folder found in Tests." -ForegroundColor DarkGray
}

if (Test-Path $objPath) {
    Write-Host "Deleting Tests\obj folder..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force $objPath
} else {
    Write-Host "No obj folder found in Tests." -ForegroundColor DarkGray
}

# ----------------------------
# Step 2: Clean, build, test, and run the project
# ----------------------------
Run-Step "Cleaning the project..." { dotnet clean $apiProject }
Run-Step "Building the project..." { dotnet build $apiProject }
Run-Step "Running tests..." { dotnet test $testProject }
Run-Step "Bootstrapping the development environment..." { dotnet run --project $apiProject -- --bootstrap --bootstrap-profile=dev }
Run-Step "Starting the Port Management API..." { dotnet run --project $apiProject }
