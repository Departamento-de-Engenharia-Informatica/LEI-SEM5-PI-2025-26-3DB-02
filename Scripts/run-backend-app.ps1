# ---------------------------------------------------
# Script: run-backend-app.ps1
# Description: Cleans, builds, and runs the main backend project.
# ---------------------------------------------------

# Project paths
$apiProject = "Backend\APBA_PortManagementAPI.csproj"

# Resolve repo root and remember current folder to return later
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ProjectRoot = (Get-Item "$ScriptDir\..").FullName

$ErrorActionPreference = "Stop"
$OriginalLocation = Get-Location

function Run-Step($message, [scriptblock]$command) {
    Write-Host ""
    Write-Host "==> $message" -ForegroundColor Cyan
    & $command
    
    if ($LASTEXITCODE -ne 0 -and $null -ne $LASTEXITCODE) {
        Write-Host "ERROR: Failed to execute step '$message'" -ForegroundColor Red
        throw "Step failed"
    }
}

try {
    # Go to repo root
    Write-Host ""
    Write-Host "==> Changing directory to project root..." -ForegroundColor Cyan
    Set-Location -Path $ProjectRoot

    # Clean e Build
    Run-Step "Cleaning the project..." { dotnet clean $apiProject }
    Run-Step "Building the project..." { dotnet build $apiProject }

    Write-Host "`nBuild stage completed successfully." -ForegroundColor Green

    # Run
    Run-Step "Starting Port Management API..." { dotnet run --project $apiProject }

}
catch {
    Write-Host "`nExecution stopped due to an error." -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
}
finally {
    # Always go back to the original folder when done (or on error)
    Write-Host ""
    Write-Host ("Returning to original folder: {0}" -f $OriginalLocation)
    Set-Location -Path $OriginalLocation
}