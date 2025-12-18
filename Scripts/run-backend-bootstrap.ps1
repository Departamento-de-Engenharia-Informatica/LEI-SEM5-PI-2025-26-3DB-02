# ---------------------------------------------------
# Script: run-backend-bootstrap.ps1
# Description: Runs the database bootstrap commands for the backend project.
# ---------------------------------------------------

# 1. Define paths absolutely
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ProjectRoot = (Get-Item "$ScriptDir\..").FullName
$apiProject = "Backend\APBA_PortManagementAPI.csproj"

$ErrorActionPreference = "Stop"
$OriginalLocation = Get-Location

# Helper function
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
    # Move to root
    Write-Host ""
    Write-Host "==> Changing directory to project root..." -ForegroundColor Cyan
    Set-Location -Path $ProjectRoot

    # Execute Bootstrap
    Run-Step "Bootstrapping the development environment..." {
        dotnet run --project $apiProject -- --bootstrap --bootstrap-profile=dev
    }

    Write-Host "`nBootstrap completed successfully." -ForegroundColor Green

}
catch {
    Write-Host "`nExecution stopped due to an error during bootstrap." -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
}
finally {
    Write-Host ""
    Write-Host ("Returning to original folder: {0}" -f $OriginalLocation)
    Set-Location -Path $OriginalLocation
}