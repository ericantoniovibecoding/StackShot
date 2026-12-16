@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || goto :missing
where npm >nul 2>nul || goto :missing
node scripts\windows.mjs check || goto :fail
echo Instalando dependencias de StackShot...
call npm ci || goto :fail
echo Preparando Chromium y compilando el editor...
call npm run setup || goto :fail
echo StackShot se ha instalado. Abre iniciar.bat para empezar.
pause
exit /b 0
:missing
echo Instala Node.js LTS desde https://nodejs.org y vuelve a abrir esta ventana.
:fail
echo La instalacion no se ha completado. Revisa el error anterior.
pause
exit /b 1
