@echo off
rem NeoGriffon launcher (ASCII only)
rem --no-sandbox: this machine's Chromium sandbox init is rejected by the OS,
rem without it Electron crashes at startup (exit -2147483645).
rem NOTE: pass "." as the app path (cwd is already the project folder);
rem passing "%~dp0" would keep a trailing backslash that escapes the quote.
cd /d "%~dp0"
if not exist "node_modules\electron\dist\electron.exe" goto nodeps
start "" "node_modules\electron\dist\electron.exe" --no-sandbox .
exit /b 0

:nodeps
echo [NeoGriffon] Electron runtime not found.
echo Please double-click the dependency installer first.
pause
exit /b 1
