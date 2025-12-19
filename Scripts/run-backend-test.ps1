# ---------------------------------------------------
# Script: run-backend-test.ps1
# Description: Cleans test artifacts and runs unit tests.
# ---------------------------------------------------

# 1. Define paths absolutely to avoid Resolve-Path issues
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ProjectRoot = (Get-Item "$ScriptDir\..").FullName
$testProject = "Backend\Tests\Tests.csproj"
$testFolder = "Backend\Tests"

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
    # 2. Change to project root directly
    Write-Host ""
    Write-Host "==> Changing directory to project root..." -ForegroundColor Cyan
    Set-Location -Path $ProjectRoot

    # 3. Cleanup Test folders (bin/obj)
    # Using absolute paths derived from ProjectRoot for safety
    $fullTestPath = Join-Path $ProjectRoot $testFolder
    $binPath = Join-Path $fullTestPath "bin"
    $objPath = Join-Path $fullTestPath "obj"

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

    # 4. Run tests
    Run-Step "Running tests..." { dotnet test $testProject }

    Write-Host "`nTest stage completed successfully." -ForegroundColor Green
}
catch {
    Write-Host "`nExecution stopped due to an error during testing." -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
}
finally {
    # Always return to the original folder
    Write-Host ""
    Write-Host ("Returning to original folder: {0}" -f $OriginalLocation)
    Set-Location -Path $OriginalLocation
}