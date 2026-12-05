#!/bin/bash
# PLAN B: la cabina v0.10 a pantalla completa. Usar SOLO si ABRIR_CABINA no anda. Salir: Cmd+Q. SIN PROBAR EN UNA MAC.
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if ! command -v node >/dev/null 2>&1; then
  echo "No encuentro Node. Hay que instalarlo (nodejs.org) y volver a abrir este archivo."
  read -n 1 -s -r -p "Toca una tecla para cerrar."
  exit 1
fi
node "cabina/3. experiencia/_herramientas/lanzador_muestra.js" --pagina "3. experiencia/plan_b_v010/3actos.html" --nombre "PLAN B v0.10" "$@"
if [ $? -ne 0 ]; then echo; read -n 1 -s -r -p "Toca una tecla para cerrar esta ventana."; fi
