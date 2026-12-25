@echo off
rem NeoGriffon self test (ASCII only)
cd /d "%~dp0"
if not exist "node_modules\electron\dist\electron.exe" goto nodeps
if not exist "test-output" mkdir "test-output"

echo ============================================
echo  NeoGriffon self test
echo  Results will be written to test-output\selftest.json
echo ============================================
"node_modules\electron\dist\electron.exe" --no-sandbox . --selftest > "test-output\run.log" 2>&1
echo electron exit code: %ERRORLEVEL%
echo.
if exist "test-output\selftest.json" type "test-output\selftest.json"
echo.
if exist "test-output\screenshot.png" start "" "test-output\screenshot.png"
pause
exit /b 0

:nodeps
echo [NeoGriffon] Electron runtime not found.
echo Please double-click the dependency installer first.
pause
exit /b 1
