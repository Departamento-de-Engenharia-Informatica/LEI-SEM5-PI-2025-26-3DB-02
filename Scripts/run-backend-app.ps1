# ---------------------------------------------------
# Script: run-backend-app.ps1
# Description: Cleans, builds, and runs the main backend project.
# ---------------------------------------------------

# Project paths
$apiProject = "Backend\APBA_PortManagementAPI.csproj"

# Resolve repo root and remember current folder to return later
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ProjectRoot = Join-Path $ScriptDir ".." | Resolve-Path

$ErrorActionPreference = "Stop"
$OriginalLocation = Get-Location

# Helper function to run steps with a title and stop if they fail
function Run-Step($message, $command) {
    Write-Host ""
    Write-Host "==> $message" -ForegroundColor Cyan
    & $command
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: Failed to execute step '$message'" -ForegroundColor Red
        exit $LASTEXITCODE
    }
}

try {
    # Go to repo root
    Run-Step "Changing directory to project root..." { Set-Location $ProjectRoot }

    # Clean and build the main project
    Run-Step "Cleaning the project..." { dotnet clean $apiProject }
    Run-Step "Building the project..." { dotnet build $apiProject }

    Write-Host "Build stage completed successfully."

    # ---------------------------------------------------
    # Step 3: Run the project (New Addition)
    # ---------------------------------------------------
    Write-Host ""
    Write-Host "Starting Port Management API..."

    # Note: 'dotnet run' is typically blocking and will run until stopped (Ctrl+C).
    # We call it directly without Run-Step so the script waits here.
    dotnet run --project $apiProject

    Write-Host "API service stopped."

}
catch {
    Write-Host "Execution stopped due to an error during clean/build/run." -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
finally {
    # Always go back to the original folder when done (or on error)
    Write-Host ""
    Write-Host ("Returning to original folder: {0}" -f $OriginalLocation)
    Set-Location $OriginalLocation
}