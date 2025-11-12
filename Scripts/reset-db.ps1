# ---------------------------------------------------
# Script: reset-db.ps1
# Description: Cleans up old migrations and build files, recreates the EF migration, 
# drops and updates the database.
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
$apiProject = "Backend/APBA_PortManagementAPI.csproj"

# ----------------------------
# Step 1: Delete Migrations folder
# ----------------------------
$apiDir = Split-Path $apiProject -Parent
if ([string]::IsNullOrWhiteSpace($apiDir)) {
    $apiDir = Get-Location
}
$migrationsPath = Join-Path $apiDir "Migrations"
if (Test-Path $migrationsPath) {
    Write-Host "Deleting Migrations folder..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force $migrationsPath
} else {
    Write-Host "No Migrations folder found." -ForegroundColor DarkGray
}

# ----------------------------
# Step 2: Recreate migration and update database
# ----------------------------
Run-Step "Adding InitialCreate migration..." { 
    dotnet ef migrations add InitialCreate --project $apiProject --startup-project $apiProject --verbose 
}

Run-Step "Dropping database..." { 
    dotnet ef database drop --project $apiProject --startup-project $apiProject --force --verbose 
}

Run-Step "Updating database..." { 
    dotnet ef database update --project $apiProject --startup-project $apiProject --verbose 
}

Write-Host ""
Write-Host "Database reset complete." -ForegroundColor Green
