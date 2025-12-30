# -------------------------------------------------------------------
# Script: reset-oem-db.ps1 (Config-Driven)
# Description: Automates the deletion of the MongoDB database by 
#              parsing the application's TypeScript config file.
# Path: OE-Management/src/config/index.ts
# -------------------------------------------------------------------

# Setup paths relative to the script location
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ProjectRoot = Join-Path $ScriptDir ".." | Resolve-Path
$ServiceFolder = "OE-Management"
$ServicePath = Join-Path $ProjectRoot $ServiceFolder
$ConfigFile = Join-Path $ServicePath "src/config/index.ts"

Set-Location $ProjectRoot

$ErrorActionPreference = "Stop"
$OriginalLocation = Get-Location

# Helper function to execute steps with visual feedback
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
    # ---------------------------------------------------------
    # Step 1: Validation
    # ---------------------------------------------------------
    Run-Step "Checking Node.js environment..." { node --version }

    if (-Not (Test-Path $ConfigFile)) {
        throw "Configuration file not found at expected path: $ConfigFile"
    }

    # ---------------------------------------------------------
    # Step 2: Navigate to Service Folder
    # ---------------------------------------------------------
    Write-Host "`n==> Target Service: $ServiceFolder" -ForegroundColor Cyan
    Set-Location -Path $ServicePath

    # ---------------------------------------------------------
    # Step 3: Parse Config and Drop Database
    # ---------------------------------------------------------
    # We use a Node.js inline script to:
    # 1. Read the TS file as text.
    # 2. Extract the active 'mongoUri' (ignoring commented lines).
    # 3. Perform the dropDatabase command.
    Run-Step "Extracting configuration and dropping database..." {
        node -e "
        const fs = require('fs');
        const { MongoClient } = require('mongodb');

        try {
            // Read the TypeScript config file content
            const configContent = fs.readFileSync('src/config/index.ts', 'utf8');
            const lines = configContent.split('\n');
            let extractedUri = '';

            // Logic: Find the active 'mongoUri' line that isn't commented out with '//'
            for (let line of lines) {
                line = line.trim();
                if (line.includes('mongoUri:') && !line.startsWith('//')) {
                    const match = line.match(/'([^']+)'/); // Extract string between single quotes
                    if (match) {
                        extractedUri = match[1];
                        break;
                    }
                }
            }

            if (!extractedUri) {
                console.error('CRITICAL ERROR: Could not find an active mongoUri in config/index.ts');
                process.exit(1);
            }

            // Priority: Use Environment Variable if set, otherwise use the extracted config URI
            const finalUri = process.env.MONGO_URI || extractedUri;
            
            // Extract DB name from the URI (usually the string after '/' and before '?')
            const dbNameMatch = finalUri.match(/\/([^\/?]+)(\?|$)/);
            const dbName = dbNameMatch ? dbNameMatch[1] : 'oem';

            (async () => {
                console.log('Target Connection:', finalUri);
                const client = new MongoClient(finalUri, { serverSelectionTimeoutMS: 5000 });
                try {
                    await client.connect();
                    await client.db(dbName).dropDatabase();
                    console.log('SUCCESS: Database [' + dbName + '] has been dropped.');
                } catch (err) {
                    console.error('CONNECTION FAILED: ' + err.message);
                    process.exit(1);
                } finally {
                    await client.close();
                }
            })();
        } catch (e) {
            console.error('PROCESS ERROR:', e.message);
            process.exit(1);
        }
        "
    }

    Write-Host "`nMongoDB Database reset completed successfully." -ForegroundColor Green
}
catch {
    Write-Host "`nScript failed. Execution stopped due to an error." -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
}
finally {
    # Ensure terminal returns to the original project root
    Write-Host ""
    Write-Host ("Returning to original folder: {0}" -f $OriginalLocation)
    Set-Location -Path $OriginalLocation
}