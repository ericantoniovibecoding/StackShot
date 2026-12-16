@echo off
setlocal
cd /d "%~dp0"
node scripts\windows.mjs start
if errorlevel 1 (
 echo Comprueba que has ejecutado instalar.bat y que el puerto 4317 esta libre.
 pause
 exit /b 1
)
