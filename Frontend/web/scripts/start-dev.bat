@echo off
echo Starting frontend in dev mode with PowerShell bypass...

REM Caminho absoluto para o script PowerShell
set SCRIPT=%~dp0start-dev.ps1

powershell -NoLogo -ExecutionPolicy Bypass -File "%SCRIPT%"
echo Frontend started in dev mode.