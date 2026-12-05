@echo off
title tiesme CABINA en ventana - servidor (NO CERRAR esta ventana)
cd /d "%~dp0"
rem Igual que ABRIR_CABINA pero en una ventana normal: para la primera vez en cada compu (permitir la camara y elegir
rem la C920) y para revisar. Cerrar con Alt+F4; lo que se elige queda guardado para ABRIR_CABINA.
where node >nul 2>nul
if errorlevel 1 goto sinnode
node "cabina\3. experiencia\_herramientas\lanzador_muestra.js" --ventana %*
if errorlevel 1 pause
exit /b
:sinnode
echo.
echo   No encuentro Node. Hay que instalarlo (nodejs.org) y volver a abrir este archivo.
echo.
pause
