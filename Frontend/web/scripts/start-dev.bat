@echo off
echo Starting frontend in dev mode with PowerShell bypass...

REM Caminho absoluto para o script PowerShell
set SCRIPT=%~dp0start-dev.ps1

REM Abre uma nova janela do PowerShell e executa o script
start "Frontend Dev Console" powershell -NoLogo -NoExit -ExecutionPolicy Bypass -File "%SCRIPT%"

echo Frontend started in dev mode. A new console window was opened.
