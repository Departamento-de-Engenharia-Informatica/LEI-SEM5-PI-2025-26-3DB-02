# ---------------------------------------------------
# Script: deploy-planning.ps1
# Description: Publish .NET Planning API, copy it to remote server vs1029, and restart the service.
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
$Server          = "vs591.dei.isep.ipp.pt"   # Servidor de destino
$Port            = 22                        # Porta SSH
$RemotePath      = "/root/app_planning"      # Destino no servidor (separado para Planning API)
$ProjectFile     = "Planning/APBA_PlanningAPI.csproj" 
$PublishDir      = "PublishPlanning"        
$ServiceName     = "apba-planning"           

# ----------------------------
# Step 1: Publish the .NET API
# ----------------------------
Write-Host "`n==> Publishing .NET Planning project..." -ForegroundColor Cyan
# Usa 'planning' como pasta de destino para evitar conflitos com a outra API
dotnet publish $ProjectFile -c Release -o $PublishDir

# ----------------------------
# Step 2: Upload to remote server
# ----------------------------
$RemoteTarget = "root@${Server}:$RemotePath/"

Write-Host "`n==> Uploading Planning files to $RemoteTarget" -ForegroundColor Cyan
scp -P $Port -r "./$PublishDir/*" $RemoteTarget

# ----------------------------
# Step 3: Restart the API service on remote server
# ----------------------------
Write-Host "`n==> Restarting remote service '$ServiceName'..." -ForegroundColor Cyan
ssh "root@$Server" -p $Port "sudo systemctl restart $ServiceName"

Write-Host "`nDeployment completed successfully for Planning API!" -ForegroundColor Green









# ---------------------------------------------------
# Script: deploy-planning.ps1
# Description: Publish .NET Planning API, copy it to remote server vs1029, and restart the service.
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
$Server          = "vs1029.dei.isep.ipp.pt"   # Servidor de destino
$Port            = 22                        # Porta SSH
$RemotePath      = "/root/app_planning"      # Destino no servidor (separado para Planning API)
$ProjectFile     = "Planning/APBA_PlanningAPI.csproj" 
$PublishDir      = "PublishPlanning"        
$ServiceName     = "apba-planning"           

# ----------------------------
# Step 1: Publish the .NET API
# ----------------------------
Write-Host "`n==> Publishing .NET Planning project..." -ForegroundColor Cyan
# Usa 'planning' como pasta de destino para evitar conflitos com a outra API
dotnet publish $ProjectFile -c Release -o $PublishDir

# ----------------------------
# Step 2: Upload to remote server
# ----------------------------
$RemoteTarget = "root@${Server}:$RemotePath/"

Write-Host "`n==> Uploading Planning files to $RemoteTarget" -ForegroundColor Cyan
scp -P $Port -r "./$PublishDir/*" $RemoteTarget

# ----------------------------
# Step 3: Restart the API service on remote server
# ----------------------------
Write-Host "`n==> Restarting remote service '$ServiceName'..." -ForegroundColor Cyan
ssh "root@$Server" -p $Port "sudo systemctl restart $ServiceName"

Write-Host "`nDeployment completed successfully for Planning API!" -ForegroundColor Green