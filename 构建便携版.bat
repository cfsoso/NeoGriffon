@echo off
rem NeoGriffon portable build (ASCII only)
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\build-portable.ps1"
echo.
pause
