# CABINA tiesme & Richie — carpeta de la muestra

Esta carpeta tiene la cabina lista para usar. Está la última versión, la de los videos `v013` del 05/12 a la mañana.
Tiene solo lo necesario para que funcione: sin versiones viejas, pruebas ni documentos de trabajo.
**No hace falta tocar nada adentro de `cabina/`.**

| Archivo | Para qué |
|---|---|
| **`ABRIR_CABINA.bat`** | **El de todos los días.** Abre la cabina a pantalla completa en la tele. |
| `ABRIR_EN_VENTANA_primera_vez.bat` | La primera vez en cada compu: permitir la cámara y elegir la C920. También sirve para revisar. |
| `PLAN_B_v0.10.bat` | La versión anterior, la v0.10. Usarla solo si la nueva no anda. |
| `LEEME_MUESTRA.md` | Este archivo. |
| `ARMADO.txt` | Cuándo y desde dónde se armó esta carpeta. |
| `cabina/` | La cabina: modelo, voces, animaciones y programa. No tocar. |

Los `.command` son lo mismo para la Mac (todavía sin probar en una Mac).

> En el panel `D`, la página dice "cabina v0.11 (revisión 01)". Es el mismo número de siempre, que no se cambió;
> adentro está todo lo de la v0.12/v0.13: despertar de Blender, cortina, voces, conversación, cámara, gestos,
> sonidos y Cajita Feliz.

---

## 1. Antes de abrir (una vez, en la compu que va)
Win+I abre la Configuración de Windows.

- [ ] **Chrome y Node instalados** (Node: nodejs.org).
- [ ] **Si es la notebook** (RTX 4050 + Intel): Win+I → Sistema → Pantalla → **Gráficos** → Chrome (si no está:
      Agregar aplicación → `C:\Program Files\Google\Chrome\Application\chrome.exe`) → Opciones → **Alto rendimiento**.
      Sin esto, tiesme va 2 o 3 veces más lenta. En la PC con la RTX 3060 no hace falta.
- [ ] **Cargador enchufado.** Win+I → Sistema → Energía y batería → Modo de energía: **Máximo rendimiento**.
- [ ] **Que no se suspenda:** Win+I → Sistema → Energía y batería → Pantalla, suspensión e hibernación → todo en **Nunca**.
      No cerrar la tapa de la notebook.
- [ ] **Sin protector de pantalla**, **No molestar** activado (Win+I → Sistema → Notificaciones) y **Windows Update
      pausado** 1 semana.
- [ ] **Tele vertical:** Win+I → Sistema → Pantalla → elegir la tele → Orientación → **Vertical** (si queda cabeza
      abajo, "Vertical (volteada)"). Y **Win+P → Solo segunda pantalla**.
- [ ] **C920** enchufada y configurada en **G HUB** (prioridad cuadros, foco fijo). Después **cerrar G HUB**: si su
      vista previa queda abierta, la cabina no consigue la cámara.
- [ ] **Auriculares:** ícono del parlante → flechita `>` → elegir los auriculares (con la tele enchufada, Windows a
      veces manda el sonido a la tele). Volumen ~70 % y probar.
- [ ] **Primera vez:** doble clic en **`ABRIR_EN_VENTANA_primera_vez.bat`** → **Permitir** la cámara. Si se ve la
      cámara de la notebook: ícono de cámara en la barra de direcciones → **C920** → Listo. `V` muestra la cámara; si
      está acostada, `O` hasta que quede derecha. Cerrar con **Alt+F4**. Queda guardado.

## 2. Cómo arrancar
1. Doble clic en **`ABRIR_CABINA.bat`**. Se abre una **ventana negra, que es el servidor: minimizarla, NO cerrarla**.
   La cabina sale a pantalla completa.
2. **Un clic en la pantalla** (o la tecla Shift) para que haya sonido. Correr el mouse al borde de abajo.
3. Prueba: pararse frente a la cámara → tiesme te copia y suena. `0` vuelve al título.

- Salir de la pantalla completa: **Alt+F4**. Volver: **doble clic otra vez en `ABRIR_CABINA.bat`** (si había una
  abierta o colgada, la cierra sola).

## 3. Teclas de quien atiende
| Tecla | Qué hace |
|---|---|
| `0` | **reiniciar** (vuelve al título) |
| `1`…`7` | saltar a escena: 1 auriculares · 2 presentación · 3 Richie dice · 4 estatua · 5 discusión · 6 espejo · 7 elección |
| `8` / `9` | final A (romper) / B1 (se arregla el espejo) |
| `J` `K` `L` | B2 cajas · B3 Cajita Feliz · B4 premio |
| `→` | paso siguiente · `Espacio` pausa / sigue |
| `D` | panel de quien atiende (escena, segundos, lo que ve la cámara; abajo, la lista de teclas) |
| `M` | marcar "acá algo anduvo mal" (queda anotado con el segundo) |
| `V` / `H` / `O` / `C` | ver la cámara / panel del tracking / girar la imagen / calibrar postura |
| `F` | pantalla completa (con `ABRIR_CABINA` no hace falta) |

## 4. Si algo falla
**Se cuelga o se congela.** Probar en este orden:
1. `0`.
2. `F5` (después, un clic para el sonido).
3. **Alt+F4** y doble clic en `ABRIR_CABINA.bat`.
4. Si no responde nada: Ctrl+Shift+Esc → Google Chrome → Finalizar tarea → `ABRIR_CABINA.bat`.
5. Último recurso: reiniciar la compu y repasar sonido y pantalla (punto 1).

**No ve a la persona**
- ¿Está parada en su lugar, de frente y con **luz de frente** (no a contraluz)?
- `V`: ¿se ve la cámara?
  - **Negra**: la ocupa otro programa (G HUB, Zoom, otra cabina). Cerrarlo, o desenchufar y enchufar la C920, y
    después `ABRIR_CABINA.bat`.
  - **Se ve la cámara de la notebook**: repetir "Primera vez".
  - **Acostada**: `O`.

**No suena.** Un clic en la pantalla. Revisar que la salida de sonido de Windows sean los auriculares y el volumen.
El panel `D` dice cuántos audios grabados encontró: si es 0, suena un sonidito en vez de las voces.

**Dice "OTRO servidor".** Hay abierta otra ventana negra de servidor, de `Cabina-main` o de `ABRIR_TEST`. Cerrarla y
volver a hacer doble clic. **No abrir a la vez esta carpeta y `Cabina-main`.**

## 5. Plan B (la v0.10)
- **Cuándo:** si la nueva no carga o queda en negro, o si en la muestra se cuelga dos veces en el mismo lugar aunque
  se vuelva a abrir.
- **Cómo:** doble clic en **`PLAN_B_v0.10.bat`**. Cierra la otra y abre la v0.10, con el mismo permiso de cámara y las
  mismas voces. Para volver a la nueva: `ABRIR_CABINA.bat`.
- **Qué le falta:** todo lo del 05/12 (despertar de Blender, cortina, conversación, gráfica y sonidos nuevos). Las
  teclas son las mismas.

## 6. Lo que se graba
**No se graba el video de la gente** (se apagó el 05/12, tanto en la nueva como en el plan B). Por cada partida
queda solo un `.json` chiquito en `cabina/2. tracking webcam/_pruebas/cabina/`: qué escenas pasaron, los datos del
juego y las marcas de la tecla `M`, para saber después dónde algo anduvo mal. Si alguna vez se quiere volver a grabar
el video: `grabarVideo: true` en `Cabina-main/3. experiencia/guion.js` y volver a armar esta carpeta (punto 7).

## 7. Para quien la mantiene (Claude u otra persona)
- **No editar acá.** El original de trabajo es `SPOT CABINA/Cabina-main/3. experiencia/`, y esta carpeta es una copia.
  Si se corrige algo allá, se vuelve a armar con este comando:
  `node "Cabina-main/3. experiencia/_herramientas/armar_paquete_muestra.js"`
- Al volver a armarla, la carpeta vieja no se borra: va a `SPOT CABINA/_paquetes_anteriores/`. La nueva conserva el
  permiso de la cámara y las partidas grabadas.
- Qué se copia y qué no: lo explica el script, arriba de todo. Cómo funciona la cabina por dentro:
  `Cabina-main/3. experiencia/LEEME_CABINA.md`.
