# ---------------------------------------------------
# Script: run-frontend-app.ps1
# Description: Cleans build folders, installs deps, and runs the Angular app.
# ---------------------------------------------------

param(
# Path to your Angular project (change if needed)
    [string] $ProjectPath = "Frontend\web",
# If true, also delete node_modules before installing
    [switch] $FullClean = $false
)

# Resolve repo root and remember current folder to return later
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ProjectRoot = Join-Path $ScriptDir ".." | Resolve-Path

$ErrorActionPreference = "Stop"
$OriginalLocation = Get-Location

# Helper to run steps with a title and stop if they fail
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
    Set-Location $ProjectRoot

    # 1) Check tools
    Run-Step "Checking Node.js" { node --version }
    Run-Step "Checking npm"     { npm --version }

    # 2) Enter the Angular project folder
    Run-Step "Changing directory to $ProjectPath" { Set-Location $ProjectPath }

    # 3) Clean build artifacts
    if (Test-Path "dist")     { Write-Host "Deleting dist..." -ForegroundColor Yellow; Remove-Item "dist" -Recurse -Force }
    if (Test-Path ".angular") { Write-Host "Deleting .angular..." -ForegroundColor Yellow; Remove-Item ".angular" -Recurse -Force }

    # Optional full clean: also remove node_modules
    if ($FullClean) {
        Write-Host "Full clean enabled: removing node_modules..." -ForegroundColor Yellow
        if (Test-Path "node_modules") { Remove-Item "node_modules" -Recurse -Force -ErrorAction SilentlyContinue }
    }

    # 4) Install dependencies
    # Use `npm ci` when node_modules is missing or when doing a full clean
    if ($FullClean -or -not (Test-Path "node_modules")) {
        Run-Step "Installing dependencies (npm ci)" { npm ci }
    } else {
        Write-Host "Dependencies already present (node_modules). Skipping install."
    }

    # 5) Start the dev server
    # Pass proxy config if the file exists
    $proxyArg = ""
    if (Test-Path "proxy.conf.json") { $proxyArg = "--proxy-config proxy.conf.json" }

    # Detect if package.json exists and has a "start" script
    $hasPkg   = Test-Path -Path "package.json"
    $hasStart = $false
    if ($hasPkg) {
        $pkgRaw = Get-Content -Path "package.json" -Raw
        if ($pkgRaw -match '"start"\s*:') { $hasStart = $true }
    } else {
        throw ("package.json not found in " + (Get-Location))
    }

    # Prefer `npm start` if available; otherwise call the local CLI via npx
    if ($hasStart) {
        Run-Step "Starting Angular dev server via 'npm start'" { npm start }
    } else {
        if ($proxyArg) {
            Run-Step "Starting Angular dev server via 'npx ng serve --open' (with proxy)" { npx ng serve $proxyArg --open }
        } else {
            Run-Step "Starting Angular dev server via 'npx ng serve --open'" { npx ng serve --open }
        }
    }
}
finally {
    # Always go back to the original folder when done (or on error)
    Write-Host ""
    Write-Host ("Returning to original folder: {0}" -f $OriginalLocation)
    Set-Location $OriginalLocation
}
