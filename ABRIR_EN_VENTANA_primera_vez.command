#!/bin/bash
# Igual que ABRIR_CABINA pero en una ventana normal: para la primera vez (permitir la camara, elegir la C920) y para
# revisar. Cerrar con Cmd+Q. Gemelo para Mac del .bat del mismo nombre. SIN PROBAR EN UNA MAC.
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if ! command -v node >/dev/null 2>&1; then
  echo "No encuentro Node. Hay que instalarlo (nodejs.org) y volver a abrir este archivo."
  read -n 1 -s -r -p "Toca una tecla para cerrar."
  exit 1
fi
node "cabina/3. experiencia/_herramientas/lanzador_muestra.js" --ventana "$@"
if [ $? -ne 0 ]; then echo; read -n 1 -s -r -p "Toca una tecla para cerrar esta ventana."; fi
