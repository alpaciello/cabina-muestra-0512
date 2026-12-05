#!/bin/bash
# MUESTRA: abre la cabina a pantalla completa (kiosco). Para salir: Cmd+Q. Gemelo para Mac de ABRIR_CABINA.bat.
# No cerrar esta ventana de la Terminal mientras se usa (si arranco el servidor, cerrarla lo apaga).
# Si el doble clic no anda: en la Terminal escribir "bash " (con espacio), arrastrar este archivo y Enter.
# SIN PROBAR EN UNA MAC.
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if ! command -v node >/dev/null 2>&1; then
  echo "No encuentro Node. Hay que instalarlo (nodejs.org) y volver a abrir este archivo."
  read -n 1 -s -r -p "Toca una tecla para cerrar."
  exit 1
fi
node "cabina/3. experiencia/_herramientas/lanzador_muestra.js" "$@"
if [ $? -ne 0 ]; then echo; read -n 1 -s -r -p "Toca una tecla para cerrar esta ventana."; fi
