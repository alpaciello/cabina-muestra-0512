@echo off
title tiesme CABINA - servidor (NO CERRAR esta ventana)
cd /d "%~dp0"
rem MUESTRA: abre la cabina a pantalla completa (kiosco). Para salir: Alt+F4. Para volver: doble clic otra vez aca.
rem Levanta el servidor (o usa el que ya esta abierto), cierra la cabina anterior si habia una y abre Chrome con un
rem perfil propio (guarda el permiso de la camara). Si Chrome se cierra o se cuelga: doble clic otra vez en este archivo.
where node >nul 2>nul
if errorlevel 1 goto sinnode
node "cabina\3. experiencia\_herramientas\lanzador_muestra.js" %*
if errorlevel 1 pause
exit /b
:sinnode
echo.
echo   No encuentro Node. Hay que instalarlo (nodejs.org) y volver a abrir este archivo.
echo.
pause
