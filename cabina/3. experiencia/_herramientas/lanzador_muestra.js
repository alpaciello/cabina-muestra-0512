// Lanzador de la MUESTRA (05/12/2026). Lo usan ABRIR_MUESTRA.bat / ABRIR_MUESTRA_VENTANA.bat / ABRIR_MUESTRA_PLAN_B.bat
// (y sus gemelos .command para la Mac). No hace falta abrirlo a mano.
//
// Qué hace, en orden:
// 1. Si el servidor de la cabina ya está corriendo (por ejemplo lo abrió ABRIR_3ACTOS_TEST), lo usa. Comprueba que sea
//    el de ESTA carpeta (Cabina-main) y no el de otra copia de SPOT CABINA: si es otro, avisa y no abre nada.
//    Si no está, lo arranca acá (esta ventana pasa a ser el servidor: no cerrarla).
// 2. Cierra el Chrome de la muestra si había uno abierto (colgado o no). Solo ese: el Chrome de todos los días no se toca,
//    porque la muestra usa un perfil de Chrome propio, guardado en "3. experiencia/_chrome_muestra" (Windows) o
//    "_chrome_muestra_mac" (Mac). Ahí queda guardado el permiso de la cámara y el giro de la imagen (tecla O).
// 3. Abre la cabina en ese Chrome a pantalla completa sin barras (modo kiosco; se sale con Alt+F4, en la Mac Cmd+Q),
//    con permiso para sonar sin clic y sin que Chrome la frene si queda tapada.
//
// Opciones (para probar desde una terminal):
//   --pagina "3. experiencia/plan_b_v010/3actos.html"   qué página abrir (relativa a Cabina-main)
//   --ventana        ventana normal en vez de kiosco (mismo perfil: para la primera vez y para revisar)
//   --puerto 8094    otro puerto (por defecto 8090, el de siempre: el permiso de la cámara va por puerto)
//   --query "demo=libre"   agrega eso a la dirección (pruebas sin cámara)
//   --sin-chrome     no abre Chrome; solo dice qué abriría (pruebas)
//   --nombre "PLAN B v0.10"   cómo se llama en los mensajes

'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const arg = (n, def) => { const i = process.argv.indexOf('--' + n); return i > 0 && i + 1 < process.argv.length ? process.argv[i + 1] : def; };
const flag = n => process.argv.includes('--' + n);

const MAC = process.platform === 'darwin';
const EXPERIENCIA = path.resolve(__dirname, '..');              // Cabina-main/3. experiencia
const RAIZ = path.resolve(EXPERIENCIA, '..');                    // Cabina-main (lo que sirve el servidor)
const SERVIDOR = path.join(RAIZ, '2. tracking webcam', 'servidor.js');
const PAGINA = arg('pagina', '3. experiencia/3actos.html');
const PUERTO = +arg('puerto', 8090);
const VENTANA = flag('ventana');
const SIN_CHROME = flag('sin-chrome');
const QUERY = arg('query', '');
const NOMBRE = arg('nombre', 'CABINA');
const PERFIL = path.join(EXPERIENCIA, MAC ? '_chrome_muestra_mac' : '_chrome_muestra');
const URL_PAG = `http://localhost:${PUERTO}/` + PAGINA.split('/').map(encodeURIComponent).join('/') + (QUERY ? '?' + QUERY : '');

const espera = ms => new Promise(r => setTimeout(r, ms));
const linea = (s = '') => console.log('  ' + s);

function pedir(ruta, ms = 1500) {
  return new Promise(resolve => {
    const req = http.get({ host: '127.0.0.1', port: PUERTO, path: ruta, timeout: ms }, res => {
      const partes = []; res.on('data', d => partes.push(d)); res.on('end', () => resolve({ status: res.statusCode, cuerpo: Buffer.concat(partes) }));
    });
    req.on('timeout', () => { req.destroy(); resolve(null); });
    req.on('error', () => resolve(null));
  });
}

// ¿Hay un servidor en el puerto? ¿Es el de esta carpeta? -> 'nuestro' | 'otro' | 'nada'
async function quienSirve() {
  const s = await pedir('/__servidor');
  if (!s) return 'nada';
  const p = await pedir('/' + PAGINA.split('/').map(encodeURIComponent).join('/'), 4000);
  const enDisco = fs.readFileSync(path.join(RAIZ, PAGINA));
  return p && p.status === 200 && Buffer.compare(p.cuerpo, enDisco) === 0 ? 'nuestro' : 'otro';
}

function buscarChrome() {
  const c = MAC
    ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', path.join(process.env.HOME || '', 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome')]
    : [process.env['ProgramFiles'], process.env['ProgramFiles(x86)'], process.env['LOCALAPPDATA']]
      .filter(Boolean).map(d => path.join(d, 'Google', 'Chrome', 'Application', 'chrome.exe'));
  return c.find(f => fs.existsSync(f)) || null;
}

// Cierra solo el Chrome que usa el perfil de la muestra (lo reconoce por la carpeta del perfil en su línea de comandos).
function cerrarChromeMuestra() {
  try {
    if (MAC) { execFileSync('pkill', ['-f', '_chrome_muestra_mac'], { stdio: 'ignore' }); return true; }
    const ps = "$p = Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | Where-Object { $_.CommandLine -like '*_chrome_muestra*' };" +
      " $p | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; Write-Output $p.Count";
    const n = +execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', timeout: 20000 }).trim() || 0;
    return n > 0;
  } catch { return false; } // pkill sale con error si no había ninguno
}

// Después de cerrarlo a la fuerza, Chrome mostraría "¿Restaurar páginas?": se marca como cerrado bien.
function marcarCierreLimpio() {
  const f = path.join(PERFIL, 'Default', 'Preferences');
  try {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    j.profile = Object.assign(j.profile || {}, { exit_type: 'Normal', exited_cleanly: true });
    fs.writeFileSync(f, JSON.stringify(j));
  } catch { /* perfil nuevo: todavía no hay Preferences */ }
}

function argumentosChrome() {
  return [
    `--user-data-dir=${PERFIL}`,
    '--no-first-run', '--no-default-browser-check',
    '--autoplay-policy=no-user-gesture-required',         // que pueda sonar sin clic
    '--disable-background-timer-throttling',              // que no la frene si queda tapada o sin foco
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--force_high_performance_gpu',                       // pide la placa potente (igual: Windows -> Gráficos -> Alto rendimiento)
    '--hide-crash-restore-bubble', '--noerrdialogs',      // sin carteles de "restaurar" ni de errores
    '--disable-features=Translate',                       // sin la barra de traducir
    '--disable-pinch', '--overscroll-history-navigation=0', // sin zoom ni "volver atrás" con gestos
    ...(VENTANA ? ['--new-window'] : ['--kiosk']),
    URL_PAG,
  ];
}

async function main() {
  console.log('');
  linea(`tiesme · MUESTRA · ${NOMBRE}${VENTANA ? ' (en ventana)' : ''}`);
  linea('-'.repeat(60));
  if (!fs.existsSync(SERVIDOR)) { linea('No encuentro el servidor: ' + SERVIDOR); return 1; }
  if (!fs.existsSync(path.join(RAIZ, PAGINA))) { linea('No encuentro la página: ' + path.join(RAIZ, PAGINA)); return 1; }

  // 1. servidor
  let hijo = null;
  const estado = await quienSirve();
  if (estado === 'otro') {
    linea(`En el puerto ${PUERTO} ya hay OTRO servidor que no es el de esta carpeta`);
    linea('(¿una ventana de otra copia de SPOT CABINA, o ABRIR_TEST de otra carpeta?).');
    linea('Cerrá esas ventanas negras de servidor y volvé a hacer doble clic acá.');
    return 1;
  }
  if (estado === 'nuestro') linea('El servidor ya estaba abierto (en otra ventana): uso ese.');
  else {
    linea('Arrancando el servidor...');
    hijo = spawn(process.execPath, [SERVIDOR, '--no-open', '--port', String(PUERTO)], { stdio: 'inherit' });
    let murio = false; hijo.on('exit', () => { murio = true; });
    for (let i = 0; i < 60 && !murio && (await quienSirve()) !== 'nuestro'; i++) await espera(300);
    if (murio || (await quienSirve()) !== 'nuestro') { linea('El servidor no arrancó (mirá el error de arriba).'); return 1; }
  }

  // 2 y 3. Chrome
  if (SIN_CHROME) {
    linea('(prueba: sin Chrome) Abriría: ' + URL_PAG);
    linea('Chrome: ' + (buscarChrome() || 'NO ENCONTRADO'));
    linea('Argumentos: ' + argumentosChrome().join(' '));
  } else {
    const chrome = buscarChrome();
    if (!chrome) {
      linea('No encuentro Google Chrome. Hay que instalarlo. Mientras tanto la abro en el navegador que haya,');
      linea('sin pantalla completa automática (tecla F) y sin el perfil de la muestra.');
      if (MAC) spawn('open', [URL_PAG], { detached: true, stdio: 'ignore' }).unref();
      else spawn('cmd', ['/c', 'start', '', URL_PAG], { detached: true, stdio: 'ignore', windowsVerbatimArguments: false }).unref();
    } else {
      if (cerrarChromeMuestra()) { linea('Había una cabina abierta: la cerré.'); await espera(2000); }
      marcarCierreLimpio();
      spawn(chrome, argumentosChrome(), { detached: true, stdio: 'ignore' }).unref();
      linea('Abriendo la cabina en Chrome' + (VENTANA ? ' (en ventana).' : ' a pantalla completa (kiosco).'));
    }
  }

  console.log('');
  if (!VENTANA) {
    linea(`PARA SALIR DE LA PANTALLA COMPLETA: ${MAC ? 'Cmd+Q' : 'Alt+F4'} (cierra la cabina).`);
    linea('PARA VOLVER A ABRIRLA: doble clic otra vez en este mismo archivo.');
  } else linea('Primera vez: permitir la cámara y elegir la C920 (icono de cámara en la barra de direcciones).');
  linea('Si no suena: un clic en la pantalla de la cabina (o la tecla Shift).');
  linea('Si la tele no la muestra: Win+P -> "Solo segunda pantalla" (o Win+Shift+flecha para pasarla).');
  console.log('');

  if (!hijo) { linea('Esta ventana se cierra sola (el servidor sigue en la otra).'); await espera(8000); return 0; }
  linea('ESTA VENTANA ES EL SERVIDOR: NO LA CIERRES (podés minimizarla).');
  console.log('');
  return await new Promise(resolve => hijo.on('exit', c => { linea('El servidor se apagó (código ' + c + ').'); resolve(1); }));
}

main().then(c => process.exit(c || 0), e => { console.error(e); process.exit(1); });
