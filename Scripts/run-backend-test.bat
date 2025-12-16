@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0run-backend-test.ps1"
pause
