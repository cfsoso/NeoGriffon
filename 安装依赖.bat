@echo off
rem NeoGriffon dependency installer (ASCII only)
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\install-deps.ps1"
echo.
pause
