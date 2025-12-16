# ---------------------------------------------------
# Script: run-backend-bootstrap.ps1
# Description: Runs the database bootstrap commands for the backend project.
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

    # Bootstrap the development environment
    Run-Step "Bootstrapping the development environment..." { dotnet run --project $apiProject -- --bootstrap --bootstrap-profile=dev }
    
    Write-Host "Bootstrap completed successfully."

}
catch {
    Write-Host "Execution stopped due to an error during bootstrap." -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
finally {
    # Always go back to the original folder when done (or on error)
    Write-Host ""
    Write-Host ("Returning to original folder: {0}" -f $OriginalLocation)
    Set-Location $OriginalLocation
}