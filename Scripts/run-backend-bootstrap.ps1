# ---------------------------------------------------
# Script: run-backend-app.ps1
# Description: Cleans, builds, and runs the main backend project.
# ---------------------------------------------------

# 1. Define paths absolutely to avoid Resolve-Path issues
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ProjectRoot = (Get-Item "$ScriptDir\..").FullName
$apiProject = "Backend\APBA_PortManagementAPI.csproj"

$ErrorActionPreference = "Stop"
$OriginalLocation = Get-Location

# Helper function to run steps and handle errors
function Run-Step($message, [scriptblock]$command) {
    Write-Host ""
    Write-Host "==> $message" -ForegroundColor Cyan
    & $command
    if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
        Write-Host "ERROR: Failed to execute step '$message'" -ForegroundColor Red
        throw "Step failed: $message"
    }
}

try {
    # Move to root directly (outside function to ensure scope change)
    Write-Host ""
    Write-Host "==> Changing directory to project root..." -ForegroundColor Cyan
    Set-Location -Path $ProjectRoot

    # Clean and Build
    Run-Step "Cleaning the project..." { dotnet clean $apiProject }
    Run-Step "Building the project..." { dotnet build $apiProject }

    Write-Host "`nBuild stage completed successfully." -ForegroundColor Green

    # Run the project
    Run-Step "Starting Port Management API..." { dotnet run --project $apiProject }

}
catch {
    Write-Host "`nExecution stopped due to an error." -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
}
finally {
    # Always return to the original folder
    Write-Host ""
    Write-Host ("Returning to original folder: {0}" -f $OriginalLocation)
    Set-Location -Path $OriginalLocation
}