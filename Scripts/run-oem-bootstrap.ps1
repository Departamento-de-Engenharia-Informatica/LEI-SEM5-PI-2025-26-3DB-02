# ---------------------------------------------------
# Script: run-oem-app-bootstrap.ps1
# Description: Runs the OEM service in BOOTSTRAP mode.
# ---------------------------------------------------

# 1. Define paths absolutely to avoid first-run resolution errors
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ProjectRoot = (Get-Item "$ScriptDir\..").FullName
$ServiceFolder = "OE-Management"
$ServicePath = Join-Path $ProjectRoot $ServiceFolder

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
    # 1) Go to the repository root
    Write-Host "==> Changing directory to project root..." -ForegroundColor Cyan
    Set-Location -Path $ProjectRoot

    # 2) Check tools
    Run-Step "Checking Node.js..." { node --version }
    Run-Step "Checking npm..."     { npm --version }

    # 3) Check and change to the OEM service folder
    if (-Not (Test-Path $ServicePath)) {
        Write-Host "ERROR: Could not find folder '$ServiceFolder' at:" -ForegroundColor Red
        Write-Host "   $ServicePath" -ForegroundColor Red
        throw "Folder not found"
    }

    Write-Host "`n==> Changing directory to OEM service: $ServiceFolder" -ForegroundColor Cyan
    Set-Location -Path $ServicePath

    # 4) Install dependencies if node_modules is missing
    if (-Not (Test-Path ".\node_modules")) {
        Run-Step "Installing dependencies (npm install)..." { npm install }
    } else {
        Write-Host "`nDependencies already present (node_modules). Skipping install." -ForegroundColor Gray
    }

    # 5) Run bootstrap
    Run-Step "Running OEM bootstrap (npm run bootstrap)..." { npm run bootstrap }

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
