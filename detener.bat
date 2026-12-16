@echo off
setlocal
cd /d "%~dp0"
node scripts\windows.mjs stop
if errorlevel 1 (
 pause
 exit /b 1
)
