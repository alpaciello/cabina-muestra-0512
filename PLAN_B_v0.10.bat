@echo off
title tiesme CABINA PLAN B v0.10 - servidor (NO CERRAR esta ventana)
cd /d "%~dp0"
rem PLAN B: la cabina v0.10, a pantalla completa. Usar SOLO si ABRIR_CABINA no anda. Para salir: Alt+F4.
rem Mismo servidor, mismo permiso de camara y mismas voces. Para volver a la nueva: ABRIR_CABINA.
where node >nul 2>nul
if errorlevel 1 goto sinnode
node "cabina\3. experiencia\_herramientas\lanzador_muestra.js" --pagina "3. experiencia/plan_b_v010/3actos.html" --nombre "PLAN B v0.10" %*
if errorlevel 1 pause
exit /b
:sinnode
echo.
echo   No encuentro Node. Hay que instalarlo (nodejs.org) y volver a abrir este archivo.
echo.
pause
