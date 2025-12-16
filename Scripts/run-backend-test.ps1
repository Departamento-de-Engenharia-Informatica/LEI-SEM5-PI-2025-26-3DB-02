# ---------------------------------------------------
# Script: run-backend-test.ps1
# Description: Cleans test artifacts and runs unit tests.
# ---------------------------------------------------

# Project paths
$testProject = "Backend\Tests\Tests.csproj"
$testFolder = "Backend\Tests"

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

    # Cleanup Test folders (bin/obj)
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

    # Run tests
    Run-Step "Running tests..." { dotnet test $testProject }
    
    Write-Host "Test stage completed successfully."
}
catch {
    Write-Host "Execution stopped due to an error during testing." -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
finally {
    # Always go back to the original folder when done (or on error)
    Write-Host ""
    Write-Host ("Returning to original folder: {0}" -f $OriginalLocation)
    Set-Location $OriginalLocation
}