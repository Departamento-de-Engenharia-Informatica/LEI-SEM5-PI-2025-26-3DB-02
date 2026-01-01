# ---------------------------------------------------
# Script: deploy-oem.ps1
# Description: "Publish" Node.js OEM API, copy it to remote server, and restart.
# ---------------------------------------------------

# Get the folder where this script is located
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition

# Move to project root (parent of Scripts folder)
$ProjectRoot = Join-Path $ScriptDir ".." | Resolve-Path
Set-Location $ProjectRoot

# Stop script on any error
$ErrorActionPreference = "Stop"

# ----------------------------
# Configuration
# ----------------------------
$Server      = "vs591.dei.isep.ipp.pt"
$Port        = 22
$RemotePath  = "/root/oem-backend"
$ProjectDir  = "OE-Management"
$PublishDir  = "PublishOEM"
$ItemsToInclude = @("src", "package.json", "package-lock.json", ".env", "tsconfig.json")

# ----------------------------
# Step 1: "Publish" the Node project
# ----------------------------
Write-Host "`n==> Publishing Node.js project (OEM)..." -ForegroundColor Cyan

if (Test-Path $PublishDir) { Remove-Item -Recurse -Force $PublishDir }
New-Item -ItemType Directory -Path $PublishDir | Out-Null

foreach ($item in $ItemsToInclude) {
    $SourcePath = Join-Path $ProjectDir $item
    if (Test-Path $SourcePath) {
        Write-Host "Copying $item..." -ForegroundColor Gray
        Copy-Item -Path $SourcePath -Destination "$PublishDir/" -Recurse -Force
    }
}

# ----------------------------
# Step 2: Upload to remote server
# ----------------------------
Write-Host "`n==> Cleaning remote folder (Safe Mode)..." -ForegroundColor Yellow
ssh "root@$Server" -p $Port "mkdir -p $RemotePath && rm -rf $RemotePath/src $RemotePath/config $RemotePath/tsconfig.json $RemotePath/package.json $RemotePath/package-lock.json $RemotePath/.env"

Write-Host "`n==> Uploading files..." -ForegroundColor Cyan
scp -P $Port -r "${PublishDir}\." "root@${Server}:${RemotePath}/"

# ----------------------------
# Step 3: Restart the OEM service
# ----------------------------
Write-Host "`n==> Installing dependencies and restarting..." -ForegroundColor Cyan
ssh "root@$Server" -p $Port "cd $RemotePath && sudo npm install --omit=dev --unsafe-perm && sudo systemctl restart oem-backend"

Write-Host "`nDeployment completed successfully!" -ForegroundColor Green












# ---------------------------------------------------
# Script: deploy-oem.ps1
# Description: "Publish" Node.js OEM API, copy it to remote server, and restart.
# ---------------------------------------------------

# Get the folder where this script is located
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition

# Move to project root (parent of Scripts folder)
$ProjectRoot = Join-Path $ScriptDir ".." | Resolve-Path
Set-Location $ProjectRoot

# Stop script on any error
$ErrorActionPreference = "Stop"

# ----------------------------
# Configuration
# ----------------------------
$Server      = "vs1029.dei.isep.ipp.pt"
$Port        = 22
$RemotePath  = "/root/oem-backend"
$ProjectDir  = "OE-Management"
$PublishDir  = "PublishOEM"
$ItemsToInclude = @("src", "package.json", "package-lock.json", ".env", "tsconfig.json")

# ----------------------------
# Step 1: "Publish" the Node project
# ----------------------------
Write-Host "`n==> Publishing Node.js project (OEM)..." -ForegroundColor Cyan

if (Test-Path $PublishDir) { Remove-Item -Recurse -Force $PublishDir }
New-Item -ItemType Directory -Path $PublishDir | Out-Null

foreach ($item in $ItemsToInclude) {
    $SourcePath = Join-Path $ProjectDir $item
    if (Test-Path $SourcePath) {
        Write-Host "Copying $item..." -ForegroundColor Gray
        Copy-Item -Path $SourcePath -Destination "$PublishDir/" -Recurse -Force
    }
}

# ----------------------------
# Step 2: Upload to remote server
# ----------------------------
Write-Host "`n==> Cleaning remote folder (Safe Mode)..." -ForegroundColor Yellow
ssh "root@$Server" -p $Port "mkdir -p $RemotePath && rm -rf $RemotePath/src $RemotePath/config $RemotePath/tsconfig.json $RemotePath/package.json $RemotePath/package-lock.json $RemotePath/.env"

Write-Host "`n==> Uploading files..." -ForegroundColor Cyan
scp -P $Port -r "${PublishDir}\." "root@${Server}:${RemotePath}/"

# ----------------------------
# Step 3: Restart the OEM service
# ----------------------------
Write-Host "`n==> Installing dependencies and restarting..." -ForegroundColor Cyan
ssh "root@$Server" -p $Port "cd $RemotePath && sudo npm install --omit=dev --unsafe-perm && sudo systemctl restart oem-backend"

Write-Host "`nDeployment completed successfully!" -ForegroundColor Green