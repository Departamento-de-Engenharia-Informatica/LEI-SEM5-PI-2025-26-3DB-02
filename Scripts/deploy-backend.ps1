# ---------------------------------------------------
# Script: deploy.ps1
# Description: Publish .NET API, copy it to remote server, and restart the service.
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
$Server      = "vs591.dei.isep.ipp.pt"   # Remote server domain
$Port        = 22                        # SSH port 
$RemotePath  = "/root/app"               # Destination folder on remote server
$ProjectFile = "Backend/APBA_PortManagementAPI.csproj"
$PublishDir  = "Publish"

# ----------------------------
# Step 1: Publish the .NET API
# ----------------------------
Write-Host "`n==> Publishing .NET project..." -ForegroundColor Cyan
dotnet publish $ProjectFile -c Release -o $PublishDir

# ----------------------------
# Step 2: Upload to remote server
# ----------------------------
# Avoid PowerShell interpreting `$Server:` by using `${Server}`
$RemoteTarget = "root@${Server}:$RemotePath/"

Write-Host "`n==> Uploading files to $RemoteTarget" -ForegroundColor Cyan
scp -P $Port -r "./$PublishDir/*" $RemoteTarget

# ----------------------------
# Step 3: Restart the API service on remote server
# ----------------------------
Write-Host "`n==> Restarting remote service 'apba'..." -ForegroundColor Cyan
ssh "root@$Server" -p $Port "sudo systemctl restart apba"

Write-Host "`nDeployment completed successfully!" -ForegroundColor Green


















# ---------------------------------------------------
# Script: deploy.ps1
# Description: Publish .NET API, copy it to remote server, and restart the service.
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
$Server      = "vs1029.dei.isep.ipp.pt"   # Remote server domain
$Port        = 22                        # SSH port 
$RemotePath  = "/root/app"               # Destination folder on remote server
$ProjectFile = "Backend/APBA_PortManagementAPI.csproj"
$PublishDir  = "Publish"

# ----------------------------
# Step 1: Publish the .NET API
# ----------------------------
Write-Host "`n==> Publishing .NET project..." -ForegroundColor Cyan
dotnet publish $ProjectFile -c Release -o $PublishDir

# ----------------------------
# Step 2: Upload to remote server
# ----------------------------
# Avoid PowerShell interpreting `$Server:` by using `${Server}`
$RemoteTarget = "root@${Server}:$RemotePath/"

Write-Host "`n==> Uploading files to $RemoteTarget" -ForegroundColor Cyan
scp -P $Port -r "./$PublishDir/*" $RemoteTarget

# ----------------------------
# Step 3: Restart the API service on remote server
# ----------------------------
Write-Host "`n==> Restarting remote service 'apba'..." -ForegroundColor Cyan
ssh "root@$Server" -p $Port "sudo systemctl restart apba"

Write-Host "`nDeployment completed successfully!" -ForegroundColor Green

