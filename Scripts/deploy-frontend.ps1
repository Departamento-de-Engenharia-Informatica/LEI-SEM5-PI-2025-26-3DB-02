# ---------------------------------------------------
# Script: deploy-frontend.ps1
# Description: Publish Angular app (production build), copy it to the remote 
#              frontend server (vs1029), and ensures Nginx is serving the files 
#              via HTTPS (Port 443).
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
$FrontendServer      = "vs591.dei.isep.ipp.pt"
$FrontendPort        = 22
$AngularProjectPath  = "Frontend\web"          # Project folder containing package.json
$FinalBuildFolder    = "dist"                  # Standard Angular output folder name (where build goes)
$RemoteNginxPath     = "/var/www/apba-frontend" # Destination folder on remote server

# ----------------------------
# Helper function for execution steps
# ----------------------------
function Run-Step($message, $command) {
    Write-Host ""
    Write-Host "==> $message" -ForegroundColor Cyan
    & $command
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: Failed to execute step '$message' (Exit Code: $LASTEXITCODE)" -ForegroundColor Red
        Write-Host "Please check the specific error from 'npm run build' above." -ForegroundColor Red
        exit $LASTEXITCODE
    }
}

# Armazenar a localização original NO INÍCIO do script para garantir que não é null
$OriginalLocation = Get-Location

try {
    # 1. Prepare Local Environment
    Write-Host "`n==> Preparing local build environment..." -ForegroundColor Yellow

    # 1a. Entrar no diretório do Angular
    Set-Location $AngularProjectPath

    # 2. Install dependencies (if needed, use npm ci for clean builds)
    if (-not (Test-Path "node_modules")) {
        Run-Step "Installing dependencies (npm ci)" { npm ci }
    } else {
        Write-Host "Dependencies present. Skipping install." -ForegroundColor DarkYellow
    }

    # 3. Perform Production Build
    Write-Host "`n==> Starting Angular Production Build (npm run build)..." -ForegroundColor Cyan

    # Usar 'npm run build' que executa o comando definido no package.json (mais estável)
    Run-Step "Running 'npm run build'" { npm run build }

    # Localizar a pasta de output final
    $LocalDistPath = Join-Path (Get-Location) $FinalBuildFolder

    # Angular CLI moderno (após v16/17) pode criar os ficheiros diretamente em 'dist'
    # Versões mais antigas criavam em 'dist/nome-do-projeto'
    $FinalBuildSubFolders = Get-ChildItem -Path $LocalDistPath -Directory

    if ($FinalBuildSubFolders.Count -ge 1) {
        # Se houver subpastas (versão mais antiga)
        $SourcePath = $FinalBuildSubFolders[0].FullName
        Write-Host "Identified source folder: $SourcePath" -ForegroundColor DarkYellow
    } else {
        # Se os ficheiros estiverem diretamente em dist (versão mais recente)
        $SourcePath = $LocalDistPath
        Write-Host "Assuming source folder is directly 'dist': $SourcePath" -ForegroundColor DarkYellow
    }

    # Voltar para o Project Root (pasta principal do repositório) para o SCP
    Set-Location $ProjectRoot

    # 4. Upload to Remote Server (Frontend)
    $RemoteTarget = "root@${FrontendServer}:$RemoteNginxPath/"
    Write-Host "`n==> Cleaning remote folder contents on $FrontendServer..." -ForegroundColor Cyan
    # Limpa o diretório remoto antes de copiar
    ssh "root@$FrontendServer" -p $FrontendPort "rm -rf $RemoteNginxPath/*"

    Write-Host "`n==> Uploading compiled static files from '$SourcePath' to $RemoteTarget" -ForegroundColor Cyan
    # Upload do CONTEÚDO da pasta $SourcePath (remover a barra no final do $SourcePath para scp)
    scp -P $FrontendPort -r "$SourcePath/*" $RemoteTarget

    # 5. Correct Permissions for Nginx (Resolves 403 Forbidden Error)
    Write-Host "`n==> Correcting permissions for Nginx service (www-data)..." -ForegroundColor Cyan
    $CorrectionCommand = "sudo chown -R www-data:www-data $RemoteNginxPath && sudo find $RemoteNginxPath -type d -exec chmod 755 {} \; && sudo find $RemoteNginxPath -type f -exec chmod 644 {} \;"
    ssh "root@$FrontendServer" -p $FrontendPort $CorrectionCommand

    # 6. Restart Nginx
    Write-Host "`n==> Attempting to restart Nginx service on $FrontendServer..." -ForegroundColor Cyan
    ssh "root@$FrontendServer" -p $FrontendPort "sudo systemctl restart nginx"

    Write-Host "`nDeployment completed successfully! Frontend is now served via HTTPS." -ForegroundColor Green
    Write-Host "Access application securely at https://$FrontendServer" -ForegroundColor Green

} catch {
    Write-Host "`nDeployment failed during execution:" -ForegroundColor Red
    Write-Error $_
    exit 1
}
finally {
    # Sempre voltar para a localização original, corrigindo o erro anterior
    Write-Host ""
    Write-Host ("Returning to original folder: {0}" -f $OriginalLocation)
    Set-Location $OriginalLocation
}



















# ---------------------------------------------------
# Script: deploy-frontend.ps1
# Description: Publish Angular app (production build), copy it to the remote 
#              frontend server (vs1029), and ensures Nginx is serving the files 
#              via HTTPS (Port 443).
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
$FrontendServer      = "vs1029.dei.isep.ipp.pt"
$FrontendPort        = 22
$AngularProjectPath  = "Frontend\web"          # Project folder containing package.json
$FinalBuildFolder    = "dist"                  # Standard Angular output folder name (where build goes)
$RemoteNginxPath     = "/var/www/apba-frontend" # Destination folder on remote server

# ----------------------------
# Helper function for execution steps
# ----------------------------
function Run-Step($message, $command) {
    Write-Host ""
    Write-Host "==> $message" -ForegroundColor Cyan
    & $command
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: Failed to execute step '$message' (Exit Code: $LASTEXITCODE)" -ForegroundColor Red
        Write-Host "Please check the specific error from 'npm run build' above." -ForegroundColor Red
        exit $LASTEXITCODE
    }
}

# Armazenar a localização original NO INÍCIO do script para garantir que não é null
$OriginalLocation = Get-Location

try {
    # 1. Prepare Local Environment
    Write-Host "`n==> Preparing local build environment..." -ForegroundColor Yellow

    # 1a. Entrar no diretório do Angular
    Set-Location $AngularProjectPath

    # 2. Install dependencies (if needed, use npm ci for clean builds)
    if (-not (Test-Path "node_modules")) {
        Run-Step "Installing dependencies (npm ci)" { npm ci }
    } else {
        Write-Host "Dependencies present. Skipping install." -ForegroundColor DarkYellow
    }

    # 3. Perform Production Build
    Write-Host "`n==> Starting Angular Production Build (npm run build)..." -ForegroundColor Cyan

    # Usar 'npm run build' que executa o comando definido no package.json (mais estável)
    Run-Step "Running 'npm run build'" { npm run build }

    # Localizar a pasta de output final
    $LocalDistPath = Join-Path (Get-Location) $FinalBuildFolder

    # Angular CLI moderno (após v16/17) pode criar os ficheiros diretamente em 'dist'
    # Versões mais antigas criavam em 'dist/nome-do-projeto'
    $FinalBuildSubFolders = Get-ChildItem -Path $LocalDistPath -Directory

    if ($FinalBuildSubFolders.Count -ge 1) {
        # Se houver subpastas (versão mais antiga)
        $SourcePath = $FinalBuildSubFolders[0].FullName
        Write-Host "Identified source folder: $SourcePath" -ForegroundColor DarkYellow
    } else {
        # Se os ficheiros estiverem diretamente em dist (versão mais recente)
        $SourcePath = $LocalDistPath
        Write-Host "Assuming source folder is directly 'dist': $SourcePath" -ForegroundColor DarkYellow
    }

    # Voltar para o Project Root (pasta principal do repositório) para o SCP
    Set-Location $ProjectRoot

    # 4. Upload to Remote Server (Frontend)
    $RemoteTarget = "root@${FrontendServer}:$RemoteNginxPath/"
    Write-Host "`n==> Cleaning remote folder contents on $FrontendServer..." -ForegroundColor Cyan
    # Limpa o diretório remoto antes de copiar
    ssh "root@$FrontendServer" -p $FrontendPort "rm -rf $RemoteNginxPath/*"

    Write-Host "`n==> Uploading compiled static files from '$SourcePath' to $RemoteTarget" -ForegroundColor Cyan
    # Upload do CONTEÚDO da pasta $SourcePath (remover a barra no final do $SourcePath para scp)
    scp -P $FrontendPort -r "$SourcePath/*" $RemoteTarget

    # 5. Correct Permissions for Nginx (Resolves 403 Forbidden Error)
    Write-Host "`n==> Correcting permissions for Nginx service (www-data)..." -ForegroundColor Cyan
    $CorrectionCommand = "sudo chown -R www-data:www-data $RemoteNginxPath && sudo find $RemoteNginxPath -type d -exec chmod 755 {} \; && sudo find $RemoteNginxPath -type f -exec chmod 644 {} \;"
    ssh "root@$FrontendServer" -p $FrontendPort $CorrectionCommand

    # 6. Restart Nginx
    Write-Host "`n==> Attempting to restart Nginx service on $FrontendServer..." -ForegroundColor Cyan
    ssh "root@$FrontendServer" -p $FrontendPort "sudo systemctl restart nginx"

    Write-Host "`nDeployment completed successfully! Frontend is now served via HTTPS." -ForegroundColor Green
    Write-Host "Access application securely at https://$FrontendServer" -ForegroundColor Green

} catch {
    Write-Host "`nDeployment failed during execution:" -ForegroundColor Red
    Write-Error $_
    exit 1
}
finally {
    # Sempre voltar para a localização original, corrigindo o erro anterior
    Write-Host ""
    Write-Host ("Returning to original folder: {0}" -f $OriginalLocation)
    Set-Location $OriginalLocation
}