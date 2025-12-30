# -------------------------------------------------------------------
# Script: reset-oem-db.ps1
# Description: Drops the OEM MongoDB database using Node.js. 
#              Tries Localhost first, then falls back to MongoDB Atlas.
# -------------------------------------------------------------------

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ProjectRoot = Join-Path $ScriptDir ".." | Resolve-Path
$ServiceFolder = "OE-Management"
$ServicePath = Join-Path $ProjectRoot $ServiceFolder

Set-Location $ProjectRoot

$ErrorActionPreference = "Stop"
$OriginalLocation = Get-Location

# Connection Strings
$LocalUri = "mongodb://localhost:27017"
$AtlasUri = "mongodb+srv://user:gyQ1sQ933UP6JwWQ@oe-management-apba.wjd2i85.mongodb.net"
$DatabaseName = "oem"

function Run-Step($message, [scriptblock]$command) {
    Write-Host ""
    Write-Host "==> $message" -ForegroundColor Cyan
    & $command
    if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) {
        Write-Host "ERROR: Failed to execute step '$message'" -ForegroundColor Red
        exit $LASTEXITCODE
    }
}

try {
    # ----------------------------
    # Step 1: Check required tools
    # ----------------------------
    Run-Step "Checking Node.js..." { node --version }
    Run-Step "Checking npm..."     { npm --version }

    if (-Not (Test-Path $ServicePath)) {
        Write-Host "ERROR: Could not find folder '$ServiceFolder' at:" -ForegroundColor Red
        Write-Host "   $ServicePath" -ForegroundColor Red
        throw "Folder not found"
    }

    # ----------------------------------------
    # Step 2: Change directory to OEM service
    # ----------------------------------------
    Write-Host "`n==> Changing directory to OEM service: $ServiceFolder" -ForegroundColor Cyan
    Set-Location -Path $ServicePath

    if (-Not (Test-Path ".\node_modules")) {
        Run-Step "Installing dependencies (npm install)..." { npm install }
    } else {
        Write-Host "`nDependencies already present (node_modules). Skipping install." -ForegroundColor Gray
    }

    # ------------------------------------------
    # Step 3: Drop MongoDB database (Hybrid Logic)
    # ------------------------------------------
    Run-Step "Dropping MongoDB database '$DatabaseName'..." {
        node -e "
        const { MongoClient } = require('mongodb');

        async function tryDrop(uri, label) {
            console.log('Checking ' + label + '...');
            const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
            try {
                await client.connect();
                await client.db('$DatabaseName').dropDatabase();
                console.log('SUCCESS: ' + label + ' database dropped.');
                await client.close();
                return true;
            } catch (err) {
                console.log('SKIP: ' + label + ' not available (Connection refused or Timeout).');
                return false;
            }
        }

        (async () => {
            // Try Localhost first
            let success = await tryDrop('$LocalUri', 'LOCAL (localhost)');
            
            // Fallback to Atlas if local fails
            if (!success) {
                success = await tryDrop('$AtlasUri', 'REMOTE (MongoDB Atlas)');
            }

            if (!success) {
                console.error('CRITICAL: Could not connect to any MongoDB instance.');
                process.exit(1);
            }
        })();
        "
    }

    Write-Host ""
    Write-Host "MongoDB database '$DatabaseName' reset completed successfully." -ForegroundColor Green
}
catch {
    Write-Host "`nExecution stopped due to an error." -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
}
finally {
    Write-Host ""
    Write-Host ("Returning to original folder: {0}" -f $OriginalLocation)
    Set-Location -Path $OriginalLocation
}