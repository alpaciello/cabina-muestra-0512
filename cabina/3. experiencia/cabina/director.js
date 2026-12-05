// DIRECTOR de la cabina v0.5 (cartón): "EL NÚMERO DE TIESME". Recorre las escenas de EXPLORACION_CONCEPTO.md
// (sección 12) con los textos y tiempos de guion.js. Lo carga el motor (motor_v12/app.js, bloque ">>> CABINA") y lo
// llama en cada cuadro (cuadro), por cada hueso (hueso) y para la cara (cara). Las versiones viejas están en
// _versiones/ (la v0.2.1 tiene botones, críptico, función y selfie; la v0.3, el juego de los hilos).
// v0.5: el final es la escena 7 "¡Cambio!" (se alternan "te copia" y "copiala", cada vez más rápido; el águila entre
// los tres); la v0.4 (sin juego final) y la v0.3 (los hilos) están en _versiones/.
// v0.7 (23/11): el vidrio se raja con el golpe de tiesme (escena 6) y hay DOS FINALES. Escena 7 = la elección (tiesme
// pide que le pegues al vidrio, Richie que le pases la mano; el primer gesto decide; si nadie elige, decide Richie).
// Escena 8 = final libre (tus golpes rompen el vidrio y ella se va). Escena 9 = final de Richie (pasarle la mano cierra
// las grietas, ella vuelve a ser muñeca, y "las cajas": llevás dos cuadrados a sus cajas con la mano). "¡Cambio!" quedó en
// _versiones/cabina_v0.6.
//
// v0.9 (guion v1): escenas 1 auriculares · 2 presentación · 3 Richie dice · 4 estatua · 5 discusión · 6 espejo · 7 elección · A romper · B1–B4 arreglar.
// Teclas de quien atiende: 0 reiniciar · 1 a 7 saltar a una escena · 8 ruta A · 9 B1 · J/K/L B2/B3/B4 · → escena siguiente · Espacio pausa · D panel ·
// M marcar "acá algo anduvo mal" (queda en el registro de la partida con el segundo).
// Del tracking siguen andando: F pantalla completa · H panel del tracking · V cámara · C calibrar postura · G gestos ·
// O girar la imagen (9/11: la cámara va montada en vertical; por defecto 90°, O pasa a 180/270/0 y queda guardado).

import guion from '../guion.js';
import { crearAudio } from './audio.js';
import { crearPantalla } from './pantalla.js';
import { crearEscenario } from './escenario.js';
import { crearHilos } from './hilos.js';
import { crearSenales, UMBRAL } from './senales.js';
import { crearCuerpo, PARTES } from './cuerpo.js';
import { crearSombra } from './sombra.js';
import { crearMateriales } from './materiales.js';
import { crearDespertar } from './despertar.js'; // R01-07: dormida y despertar de Blender (guion.despertarBlender)
import { crearConversacion } from './conversacion.js'; // R01-17: la conversación de Blender (guion.conversacionBlender)

export const VERSION_CABINA = guion.version || 'cabina v0.4';
const CANCELADO = Symbol('cancelado');
const ORDEN = ['espera', '1', '2', '3', '4', '5', '6', '7', 'A', 'B1', 'B2', 'B3', 'B4', 'fin']; // (la 7 decide si sigue A o B1; A va al fin, B1→B2→B3→B4→fin)
const NOMBRE = {
  espera: 'Espera (telón cerrado)', 1: 'Auriculares', 2: 'Presentación y tutorial', 3: 'Richie dice', 4: 'Estatua (la pose imposible)',
  5: 'Discusión (el mute)', 6: 'El espejo', 7: 'La elección', A: 'Ruta A · romper', B1: 'B1 · se arregla el espejo',
  B2: 'B2 · atrapá las cajas', B3: 'B3 · Cajita Feliz Tiesme', B4: 'B4 · premio y despedida', fin: 'Fin',
};
const ANTES = new Set(['1', '2', '3', '4']); // antes de que ella hable (v0.9: los comodines son solo de Richie)
const ACTIVOS = new Set(['1', '2', '3', '4', '5', '6', '7', 'A', 'B1', 'B2', 'B3', 'B4']);
const rnd = ([a, b]) => a + Math.random() * (b - a);
const mezclar = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [b[i], b[j]] = [b[j], b[i]]; } return b; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export function crearDirector(api) {
  const audio = crearAudio(guion);
  const pantalla = crearPantalla(api, guion);
  pantalla.puntero.alSobre = () => audio.fx('hover'); pantalla.vineta.alEntrar = () => audio.fx('placa', { vol: 0.6 }); // v0.11 (R01-19)
  const esc = crearEscenario(api);
  const hilos = crearHilos(api, pantalla.hilosCanvas, pantalla.dpr);
  const sen = crearSenales(api), S = sen.S;
  const cuerpo = crearCuerpo(api), R = cuerpo.REPOSO;
  const sombra = crearSombra(api, cuerpo, guion);
  const mat = crearMateriales(api); // v0.9: todo mate (punto 3) y la boca de Richie (punto 2)
  // R01-07: con guion.despertarBlender.activo, la escena 1 usa la animación de Blender (si no cargó, queda como la v0.11)
  const D = guion.despertarBlender?.activo ? crearDespertar({ THREE: api.THREE, cuerpo, rig: api.rig, bones: api.bones, fbx: window.__tiesme?.fbx, guion }) : null;
  if (D) window.__despertar = D; // (para mirar desde la consola: __despertar.estado())
  // R01-17: la conversación de Blender (si no cargó, quedan las poses por programa). Solo en las escenas 4, 5, 6 y A.
  const C = guion.conversacionBlender?.activo ? crearConversacion({ THREE: api.THREE, cuerpo, rig: api.rig, bones: api.bones, fbx: window.__tiesme?.fbx, anim: guion.conversacionBlender.anim, activa: () => ['4', '5', '6', 'A'].includes(paso) }) : null;
  if (C) window.__conv = C; // (__conv.estado())
  const conv = f => !!C?.listo() && (C.activo() || C.empezar(f, { entrada: 0.6 })); // (si se saltó a la escena, entra en f)
  const lado = guion.puerta === 'derecha' ? 1 : -1;
  // v0.9: topeEncaje = hasta dónde muestra el medidor (el juego arreglado de la estatua); bocaMuda = ella mueve la boca sin sonido
  let topeEncaje = 1, bocaMuda = false, richieDuerme = false; // v0.11 (R01-06): richieDuerme = la boca de Richie ronca (O y cerrada)
  const { camera, renderer, THREE } = api;

  document.title = 'Tiesme · ' + VERSION_CABINA;
  api.panel.classList.add('oculto');
  api.camBox.classList.add('oculto');

  // ================================================================ reloj y pasos
  // El reloj del director se frena con la pausa y mientras la persona está fuera de cuadro (se conserva el avance).
  // tPant (pantalla y voces) se frena solo con la pausa: con él hablan los comentarios de ausencia.
  let reloj = 0, pausado = false, frenado = false, corrida = 0, paso = null, pasoT0 = 0, dtUlt = 0, ausente = 0, tPant = 0;
  const esperas = new Set(), esperasP = new Set();
  // (marca: un objeto donde guardar la espera, para poder acortarla después; lo usa la frase cortada por una ausencia)
  const esperar = (seg, marca) => { const id = corrida; return new Promise((res, rej) => { const e = { hasta: reloj + Math.max(0, seg), res, rej, id }; esperas.add(e); if (marca) marca.espera = e; }); };
  const hasta = (cond, maxSeg = Infinity) => { const id = corrida; return new Promise((res, rej) => esperas.add({ hasta: reloj + maxSeg, cond, res, rej, id })); };
  const esperarP = seg => new Promise((res, rej) => esperasP.add({ hasta: tPant + Math.max(0, seg), res, rej }));
  function resolverEsperas() {
    for (const e of [...esperas]) {
      if (e.id !== corrida) { esperas.delete(e); e.rej(CANCELADO); continue; }
      let ok = false;
      if (e.cond) try { ok = !!e.cond(); } catch (err) { console.error(err); }
      if (ok) { esperas.delete(e); e.res(true); } else if (reloj >= e.hasta) { esperas.delete(e); e.res(!e.cond); }
    }
  }
  const cancelarEsperas = () => { for (const e of esperas) e.rej(CANCELADO); esperas.clear(); };
  const lanzar = fn => { Promise.resolve().then(fn).catch(e => { if (e !== CANCELADO) console.error(e); }); };

  async function correr(desde) {
    const id = ++corrida;
    cancelarEsperas();
    let p = desde;
    try {
      while (p && id === corrida) {
        paso = p; pasoT0 = reloj; aus.avisado = false; pantalla.vinetaBloque(); aplicarV011(); // v0.11 (R01-05): la placa entra de nuevo
        anotar(`— ${p} ${NOMBRE[p]}`);
        console.log('[cabina] escena', p, NOMBRE[p]);
        const sig = await PASOS[p]();
        if (id !== corrida) return;
        p = sig || ORDEN[ORDEN.indexOf(p) + 1] || 'espera';
      }
    } catch (e) { if (e !== CANCELADO) { console.error(e); api.flash('Error en la cabina: ' + e.message); } }
  }
  // v0.12: centro de la cabeza visible en la imagen (entre la base de la cabeza y la punta), x, y de 0 a 1
  const _ca = new api.THREE.Vector3(), _cb = new api.THREE.Vector3();
  function centroCabeza() {
    const a = api.B?.('head'), b = api.B?.('headtopend');
    if (!a || !b) return cuerpo.enPantalla('cabeza');
    a.getWorldPosition(_ca); b.getWorldPosition(_cb); _ca.lerp(_cb, 0.5).project(api.camera);
    return { x: (_ca.x + 1) / 2, y: (1 - _ca.y) / 2 };
  }
  function ir(p) {
    C?.apagar(); audio.callar(); pantalla.limpiar(); cuerpo.limpiar(); audio.zumbar(false); hilos.reset(); soltarCamara(0);
    caraForzada = null; sombra.brillar(0); topeEncaje = 1; bocaMuda = false; richieDuerme = false; renderer.domElement.dataset.filtro = ''; pantalla.botones(null);
    pantalla.grietas(0); esc.apagar(0, 0); golpeElegido = false; // v0.7: al saltar, el vidrio vuelve a estar sano (las escenas 7 a 9 ponen el suyo)
    pantalla.marcoAtras(false); esc.frente(null); esc.cuadros(false);
    mat.brillo(0); planos = false; window.__cabina.objetivo = null; // v0.10
    aus.token++; aus.avisado = false; aus.volviendo = false; aus.cortada = null; // corta un comentario de ausencia que estuviera sonando
    correr(p);
  }

  // ================================================================ hablar (voz + viñeta)
  const ultimaVariante = {}, registro = [];
  let hablando = { quien: null, hasta: 0 }, escena = 'espera';
  // v0.2.1: la última frase de la escena (no los comentarios de ausencia), para repetirla si la persona se fue en el
  // medio y no la llegó a ver
  let ultimaDicha = null;
  function elegir(codigo, n) {
    if (n <= 1) return 0;
    let i; do i = Math.random() * n | 0; while (i === ultimaVariante[codigo]);
    return (ultimaVariante[codigo] = i);
  }
  // v0.10: texto = lo que se lee en la placa de abajo, si es distinto de lo que dice la voz (O10-11: en "Richie dice"
  // arriba va la acción y abajo una explicación). Con planos prendido (la discusión), la cámara va a quien habla (O10-26).
  function decir(codigo, { i, roto = false, susurro = false, caso = false, texto: enPantalla = null } = {}) {
    const lista = guion.frases[codigo];
    if (!lista?.length) { console.warn('[cabina] falta la frase', codigo); return 0; }
    i = Math.min(i ?? elegir(codigo, lista.length), lista.length - 1);
    const texto = lista[i], quien = codigo[0] === 'T' ? 'tiesme' : 'richie';
    const dur = audio.decir(quien, `${codigo}-${i + 1}`, texto, { susurro });
    pantalla.vineta(quien, enPantalla || texto, dur, { roto, oscura: escena === 'trabajo' });
    hablando = { quien, hasta: tPant + dur };
    if (planos && !caso) plano(quien);
    if (!caso) ultimaDicha = { codigo, i, roto, susurro, desde: tPant, hasta: tPant + dur };
    anotar(`${codigo}-${i + 1}: ${texto}`);
    return dur;
  }
  async function hablar(codigo, { esperarFin = true, pausa = 0.25, ...o } = {}) {
    const dur = decir(codigo, o);
    if (esperarFin) await esperar(dur + pausa, dur && ultimaDicha?.codigo === codigo ? Object.assign(ultimaDicha, { pausa }) : null);
    return dur;
  }
  // varias frases seguidas: hablar en fila ('R2-disc-1', 'T2-disc-1', …)
  async function charla(...codigos) { for (const c of codigos) await hablar(c); }
  // R01-17: habla y la animación de Blender llega al cuadro f justo cuando termina la frase (+ la pausa)
  async function hablarA(codigo, f, { pausa = 0.25, cara, ...o } = {}) {
    const dur = decir(codigo, o);
    if (cara) gestos(cara, dur);
    if (f && C?.activo()) C.hasta(f, dur + pausa);
    await esperar(dur + pausa, dur && ultimaDicha?.codigo === codigo ? Object.assign(ultimaDicha, { pausa }) : null);
    return dur;
  }

  // ================================================================ registro de la partida (para revisar después)
  const partida = { eventos: [], muestras: [], marcas: 0, inicio: null, nombre: null, t0: 0 };
  // segundos desde que empezó la partida (= el segundo del video .webm); antes contaba desde que se abrió la página
  const tPartida = () => +(tPant - partida.t0).toFixed(2);
  function anotar(s) {
    registro.push(s); if (registro.length > 9) registro.shift();
    if (partida.inicio) partida.eventos.push({ t: tPartida(), escena: paso, s });
  }
  function marcar() {
    partida.marcas++;
    anotar(`★ MARCA ${partida.marcas} (algo anduvo mal)`);
    api.flash(`Marca ${partida.marcas} guardada en el segundo ${partida.inicio ? tPartida().toFixed(1) + ' de la partida' : tPant.toFixed(1)}`);
  }
  let grabador = null, subida = Promise.resolve();
  const guardar = (ruta, cuerpoHttp, modo = 'w') => fetch(`/__guardar?ruta=${encodeURIComponent(ruta)}&modo=${modo}`, { method: 'POST', body: cuerpoHttp }).catch(() => null);
  function empezarPartida() {
    if (partida.inicio) return;
    const d = new Date(), z = n => String(n).padStart(2, '0');
    partida.nombre = `cabina/partida_${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`;
    Object.assign(partida, { inicio: d.toISOString(), eventos: [], muestras: [], marcas: 0, t0: tPant });
    // video de la cámara (solo con la cámara de verdad), subido de a pedazos. 05/12 (Agustín): APAGADO para la muestra,
    // no se graba a la gente; se guarda solo el .json de la partida. Volver a prender: guion.grabarVideo = true.
    const stream = document.querySelector('video')?.srcObject;
    if (guion.grabarVideo && stream && window.MediaRecorder) {
      try {
        grabador = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 2.5e6 });
        let primero = true;
        grabador.ondataavailable = e => { if (!e.data.size) return; const modo = primero ? 'w' : 'a'; primero = false; subida = subida.then(() => guardar(partida.nombre + '.webm', e.data, modo)); };
        grabador.start(4000);
      } catch (e) { console.warn('[cabina] no se pudo grabar', e); grabador = null; }
    }
    anotar('partida empezada: ' + partida.nombre);
  }
  function terminarPartida() {
    if (!partida.inicio) return;
    if (grabador) { try { grabador.stop(); } catch { /* ya estaba */ } grabador = null; }
    const json = JSON.stringify({ version: VERSION_CABINA, inicio: partida.inicio, marcas: partida.marcas, datos, eventos: partida.eventos, muestras: partida.muestras }, null, 1);
    subida = subida.then(() => guardar(partida.nombre + '.json', json));
    console.log('[cabina] partida guardada en _pruebas/' + partida.nombre);
    partida.inicio = null;
  }

  // ================================================================ escenas (fondo, luz, música)
  // v0.8: una música por acto (audio.js). musica = para elegir otra que la de la escena (los finales)
  function ponerEscena(nombre, seg = 1.2, musica = null) {
    escena = nombre;
    esc.negro(0, seg); esc.glitch(0);
    esc.oscuro(nombre === 'trabajo' ? 1 : 0, seg);
    esc.ensayo(nombre === 'ensayo' ? 1 : 0, seg);
    esc.apagar(0, seg);
    audio.zumbar(false);
    audio.ponerMusica(musica || (nombre === 'espera' || nombre === 'chiste' ? 'menu' : nombre === 'trabajo' ? 'trabajo' : 'juego')); // v0.9: chiste = la discusión, liviana
  }
  const LIMPIO = { propio: 0, retraso: 0, impreciso: 0, contrario: 0 };
  // te copia todo (acto alegre)
  function copiarTodo(seg = 0.6) { cuerpo.dial('todo', LIMPIO, seg); caraForzada = null; }
  // todo es de ella
  function todoDeElla(seg = 0.6) { cuerpo.dial('todo', { propio: 1, retraso: 0, impreciso: 0, contrario: 0 }, seg); }

  // ================================================================ cámara que se acerca a una parte (del espejo al cine)
  // Además, con la sombra en la pared el plano se abre y baja (guion.sombra.plano y bajar): tiesme más chica y más
  // abajo, y arriba de ella la pared con la sombra. Es el zoom y el encuadre de la lente, no la posición de la cámara:
  // el tracking no cambia.
  // v0.10 (O10-12, O10-26): la cámara va DERECHO, de frente (x siempre al medio: antes seguía el x de la cabeza y el
  // cuarto y ella se corrían de costado) y, si ya estaba cerca, pasa de un punto a otro deslizándose (tx, ty) en vez de
  // saltar: así va de Richie a tiesme bajando en vertical.
  const camz = { k: 0, obj: 0, vel: 2, x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, zoom: 1.4, abre: 1, baja: 0, s: 0, meta: 0, desde: 0, u: 1, forzar: null };
  function empujarCamara(parte, { zoom = 1.45, seg = 0.5 } = {}) {
    const p = (typeof parte === 'object' ? parte : cuerpo.enPantalla(parte)) || { x: 0.5, y: 0.45 };
    camz.curva = null;
    if (camz.k < 0.02) { camz.x = 0.5; camz.y = p.y; }
    Object.assign(camz, { tx: 0.5, ty: p.y, zoom, obj: 1, vel: 1 / Math.max(0.05, seg) });
  }
  // planos de diálogo (O10-26): habla Richie → la cámara se acerca a él (el gorro); habla ella → baja a su cara
  let planos = false;
  // v0.12 (pedido 05/12 06:55, punto 1): con la animación de Blender ella se acerca a la cámara y baja la cadera: con el
  // zoom fijo (1,32) y la mira puesta solo al empezar cada frase, la cámara cortaba a Richie. Ahora el plano SIGUE la
  // cabeza cuadro a cuadro (cuadroCamara) y el zoom se abre según lo grande que se vea la cabeza: la gorra de Richie y la
  // cara de ella entran siempre, como en la simulada sin animación (medido: gorra 0,06 cabezas arriba de headtopend,
  // mentón 0,12 cabezas arriba del hueso head; la cabeza quieta ocupa 0,35 de la pantalla → zoom 1,32 como antes).
  const PLANO = { zoom: 1.32, ocupa: 0.52, gorro: 0.25, menton: 0.12, richie: -0.1, tiesme: 0.06 };
  function aPantalla(v) { // posición proyectada → fracción de la pantalla ENTERA (aunque la cámara ya esté acercada)
    const vw = api.camera.view; let x = (v.x + 1) / 2, y = (1 - v.y) / 2;
    if (vw?.enabled) { x = (vw.offsetX + x * vw.width) / vw.fullWidth; y = (vw.offsetY + y * vw.height) / vw.fullHeight; }
    return { x, y };
  }
  function miraPlano(quien) {
    const a = api.B?.('head'), b = api.B?.('headtopend');
    if (!a || !b) { const c = cuerpo.enPantalla('cabeza'); return c && { y: clamp(quien === 'richie' ? c.y - 0.2 : c.y + 0.03, 0.05, 0.8), zoom: PLANO.zoom }; }
    a.getWorldPosition(_ca); b.getWorldPosition(_cb);
    const eje = _cb.clone().sub(_ca), P = PLANO;
    const tope = aPantalla(_cb.clone().addScaledVector(eje, P.gorro).project(api.camera)).y;   // la gorra (con margen por si inclina)
    const menton = aPantalla(_ca.clone().addScaledVector(eje, P.menton).project(api.camera)).y;
    const alto = Math.max(0.05, menton - tope), zoom = clamp(P.ocupa / alto, 1, P.zoom), h = 1 / zoom;
    return { y: tope + alto * P[quien === 'richie' ? 'richie' : 'tiesme'] + h / 2, zoom };
  }
  function plano(quien) {
    const m = miraPlano(quien); if (!m) return;
    empujarCamara({ x: 0.5, y: m.y }, { zoom: camz.k > 0.02 ? camz.zoom : m.zoom, seg: 0.6 });
    camz.sigue = quien; camz.zoomMeta = m.zoom;
  }
  // O10-22: corte directo al plano normal (sin la vuelta lenta del plano abierto de la estatua)
  const cortarPlano = () => { Object.assign(camz, { s: 0, meta: 0, desde: 0, u: 1 }); };
  // v0.11: interruptores (guion.v011, false = como en la v0.10). Los de CSS van como clases en #cab (se aplican al
  // empezar cada escena, así que también se pueden cambiar desde la consola: __cabina.guion.v011.placa = false).
  const v11 = k => guion.v011?.[k] !== false;
  function aplicarV011() { const raiz = document.getElementById('cab'); if (raiz) for (const k of ['cursores', 'placa', 'auriculares', 'estrella']) raiz.classList.toggle('v010-' + k, !v11(k)); }
  aplicarV011();
  // v0.11 (R01-11): la cámara a Richie copia la del blend de Agustín (cabina/camara_richie.json, muestreada cuadro por
  // cuadro): dolly derecho → la distancia se vuelve escala (kz) y la altura, corrimiento vertical hacia Richie (ky).
  // Entrada 14–35 (con el retroceso), quieta hasta soltarRichie() (termina la frase), salida 63–91 (con el empujoncito).
  let curvaRichie = null;
  fetch(new URL('camara_richie.json', import.meta.url)).then(r => r.json()).then(j => { curvaRichie = j; }).catch(() => console.warn('[cabina] falta camara_richie.json: la cámara a Richie usa el acercamiento viejo'));
  function camaraRichie(yRichie) {
    if (!curvaRichie || !v11('camaraRichie')) { empujarCamara({ x: 0.5, y: yRichie }, { zoom: 1.35, seg: 0.7 }); return; } // (v0.10)
    camz.k = 0; camz.obj = 0;
    camz.curva = { t: 0, tramo: 'entrada', soltar: false, y: yRichie, zoom: guion.calentamiento.zoomRichie ?? curvaRichie.escalaQuieta };
  }
  function soltarRichie() { if (camz.curva) camz.curva.soltar = true; else soltarCamara(0.6); }
  // kz/ky del cuadro f del blend (interpolado entre cuadros)
  function muestraRichie(f) {
    const c = curvaRichie.cuadros, i0 = c[0][0], i = Math.max(0, Math.min(c.length - 1, f - i0)), a = Math.floor(i), b = Math.min(c.length - 1, a + 1), u = i - a;
    return { kz: c[a][3] + (c[b][3] - c[a][3]) * u, ky: c[a][4] + (c[b][4] - c[a][4]) * u };
  }
  function cuadroRichie(dt) {
    const C = camz.curva, fps = curvaRichie.fps, [e0, e1] = curvaRichie.entrada, [s0, s1] = curvaRichie.salida;
    C.t += Math.min(dt, 0.05);
    let f;
    if (C.tramo === 'entrada') { f = e0 + C.t * fps; if (f >= e1) { f = e1; if (C.soltar) { C.tramo = 'salida'; C.t = 0; } } }
    else { f = s0 + C.t * fps; if (f >= s1) { camz.curva = null; f = s1; } }
    const m = muestraRichie(f), sz = renderer.getSize(new THREE.Vector2()), W = sz.x || 1, H = sz.y || 1;
    const z = Math.max(0.5, 1 + (C.zoom - 1) * m.kz), w = W / z, h = H / z;
    const cy = 0.5 + (C.y - 0.5) * m.ky, lim = (v, a, b) => Math.min(Math.max(a, b), Math.max(Math.min(a, b), v));
    const x0 = (W - w) / 2, y0 = lim(cy * H - h / 2, 0, H - h);
    if (camera.zoom !== 1) { camera.zoom = 1; camera.updateProjectionMatrix(); }
    if (!camz.curva && Math.abs(z - 1) < 1e-3) { camera.clearViewOffset(); esc.encuadre({ z: 1, x: 0, y: 0, f: 1 }); return; }
    camera.setViewOffset(W, H, x0, y0, w, h);
    esc.encuadre({ z: 1, x: x0 / W, y: y0 / H, f: z }); // el cuarto sigue a la cámara (también en el retroceso: escenario.js)
  }
  // v0.11 (R01-15): volverPlano() = ella vuelve a su tamaño aunque la silueta siga en pantalla (se está esfumando)
  const volverPlano = () => { camz.forzar = false; };
  function soltarCamara(seg = 0.7) { camz.obj = 0; camz.vel = seg > 0 ? 1 / seg : Infinity; if (!(seg > 0)) { camz.k = 0; camz.curva = null; } }
  function cuadroCamara(dt) {
    const s = guion.sombra, conSombra = sombra.visible();
    if (camz.curva && curvaRichie && !conSombra) return cuadroRichie(dt);
    // v0.9 (punto 10, "vuelta al tamaño con tirones"): antes se acercaba de forma exponencial (arranca a toda velocidad:
    // un tirón al empezar) y con el paso de tiempo de cada cuadro (si se perdía un cuadro, saltaba). Ahora es un avance
    // parejo de 0 a 1 en guion.sombra.segPlano s con curva suave al empezar y al terminar, y el paso se topea a 1/20 s.
    // v0.11 (R01-13/15, medido en el video del After): en segPlano (0,9 s) parejo y frenando al final, sin rebote; la
    // vuelta es la misma transición al revés (de chica a grande, también frenando al final).
    const d0 = Math.min(dt, 0.05);
    if (!conSombra) camz.forzar = null;
    const meta = (camz.forzar ?? conSombra) ? 1 : 0;
    if (meta !== camz.meta) { camz.meta = meta; camz.desde = camz.s; camz.u = 0; }
    const nueva = v11('estatua'); // (v0.10: 1,6 s con curva suave al empezar y al terminar)
    camz.u = Math.min(1, camz.u + d0 / (nueva ? s.segPlano ?? 0.9 : 1.6));
    camz.s = camz.desde + (camz.meta - camz.desde) * (nueva ? 1 - (1 - camz.u) ** (s.curvaPlano ?? 1.5) : camz.u * camz.u * (3 - 2 * camz.u));
    const ks = camz.s;
    camz.abre = 1 + ((s.plano ?? 1) - 1) * ks; camz.baja = (s.bajar ?? 0) * ks;
    if (camera.zoom !== camz.abre) { camera.zoom = camz.abre; camera.updateProjectionMatrix(); }
    if (planos && camz.sigue && camz.obj === 1) { const m = miraPlano(camz.sigue); if (m) { camz.ty = m.y; camz.zoomMeta = m.zoom; } } // v0.12: el plano sigue la cabeza
    else camz.sigue = null;
    { const a = Math.min(1, d0 * 3.2); camz.x += (camz.tx - camz.x) * a; camz.y += (camz.ty - camz.y) * a; if (camz.sigue && camz.zoomMeta) camz.zoom += (camz.zoomMeta - camz.zoom) * a; }
    const d = camz.obj - camz.k, pasoK = camz.vel * dt;
    camz.k = Math.abs(d) <= pasoK ? camz.obj : camz.k + Math.sign(d) * pasoK;
    const k = camz.k * camz.k * (3 - 2 * camz.k);
    if (k < 0.001 && camz.baja === 0) { if (camera.view?.enabled) camera.clearViewOffset(); esc.encuadre({ z: camera.zoom, x: 0, y: 0, f: 1 }); return; }
    const sz = renderer.getSize(new THREE.Vector2()), W = sz.x || 1, H = sz.y || 1, z = 1 + (camz.zoom - 1) * k;
    const w = W / z, h = H / z;
    const x0 = clamp(camz.x * W - w / 2, 0, W - w), y0 = clamp(camz.y * H - h / 2, 0, H - h);
    camera.setViewOffset(W, H, x0 * k, y0 * k - camz.baja * H, w, h);
    esc.encuadre({ z: camera.zoom, x: x0 * k / W, y: (y0 * k - camz.baja * H) / H, f: z }); // v0.9 (punto 9): el cuarto acompaña
  }

  // ================================================================ la cara de tiesme
  let caraForzada = null;
  // v0.12 (pedido 05/12 06:55, punto 2): en lo animado la cara acompaña la frase: una lista de gestos que se van
  // pasando a lo largo de lo que dura (hablarA(..., { cara: [...] })), y parpadea sola (ver cara(): parpadeo).
  let gestoId = 0;
  function gestos(lista, dur) {
    if (!lista?.length || guion.gestosCara?.activo === false) return;
    const id = ++gestoId, p = paso, tramo = Math.max(0.35, dur / lista.length);
    caraForzada = lista[0];
    lanzar(async () => { for (let i = 1; i < lista.length; i++) { await esperar(tramo); if (id !== gestoId || paso !== p) return; caraForzada = lista[i]; } });
  }
  const parpadeo = { prox: 0, hasta: 0, doble: 0 };
  async function escapar(i, seg) {
    caraForzada = guion.escapes[i % guion.escapes.length];
    cuerpo.dial('cara', { propio: 1 }, 0.05);
    anotar(`a tiesme se le escapa la cara (${caraForzada.ojos})`);
    if (i >= 1) { pantalla.foco(cuerpo.enPantalla('cara'), 0.16, 0.35); }
    await esperar(seg);
    pantalla.foco(null);
    if (ANTES.has(paso)) { caraForzada = null; cuerpo.dial('cara', LIMPIO, 0.1); }
  }

  // ================================================================ movimientos por programa (provisorios)
  async function saludar(b, veces = 3) {
    await esperar(cuerpo.posar({ [b]: { brazo: [0.6, 0.3, 0.35], ante: [0.05, 1, 0.15] } }, 0.6, 'sale'));
    for (let i = 0; i < veces; i++) {
      await esperar(cuerpo.posar({ [b]: { ante: [0.5, 0.85, 0.15] } }, 0.22));
      await esperar(cuerpo.posar({ [b]: { ante: [-0.3, 0.95, 0.15] } }, 0.22));
    }
    await esperar(cuerpo.posar({ [b]: R[b] }, 0.7));
  }
  // (v0.7: alGolpe(i) se llama en el momento de cada golpe: el segundo raja el vidrio)
  async function golpearVidrio(b, veces = 2, alGolpe = null) {
    // golpea mirando para adelante pero con la cabeza girándose de costado (idea de Agustín, creepy)
    cuerpo.seguir(0);
    cuerpo.posar({ cabeza: { yaw: 22, roll: 16, pitch: -4 } }, 1.6);
    await esperar(cuerpo.posar({ [b]: { brazo: [0.12, 0.05, 1], ante: [-0.1, 0.6, 0.8] } }, 0.7, 'anticipa'));
    for (let i = 0; i < veces; i++) {
      await esperar(cuerpo.posar({ [b]: { ante: [-0.15, 0.3, 1] } }, 0.09, 'golpe'));
      audio.fx('toc'); // v0.9 (punto 12): sin sacudir la imagen; el golpe se marca con el destello y el ícono
      if (alGolpe) alGolpe(i); else pantalla.golpe(cuerpo.enPantalla(b === 'brazoIzq' ? 'manoIzq' : 'manoDer'), { fuerte: 0.55 });
      await esperar(cuerpo.posar({ [b]: { ante: [-0.1, 0.65, 0.75] } }, 0.22));
    }
    await esperar(0.3);
  }
  // pollito inglés: la pose avanza (se acerca al vidrio) solo mientras no la mirás
  const POLLITO = [
    { p: 0, torso: { pitch: 4, roll: 0, yaw: 0 }, cabeza: { pitch: -2, roll: 4, yaw: 0 }, raiz: { x: 0, y: 0, z: 0, giro: 0 }, brazoDer: R.brazoDer, brazoIzq: R.brazoIzq },
    { p: 0.35, torso: { pitch: 10, roll: -6, yaw: 0 }, cabeza: { pitch: 6, roll: 14, yaw: 0 }, raiz: { x: 0, y: -0.02, z: 0.1, giro: 0 } },
    { p: 0.7, torso: { pitch: 12, roll: -4, yaw: 0 }, cabeza: { pitch: 8, roll: 18, yaw: 0 }, raiz: { x: 0, y: -0.04, z: 0.2, giro: 0 },
      brazoDer: { brazo: [0.15, -0.2, 1], ante: [0.05, 0.3, 1] } },
    { p: 1, torso: { pitch: 16, roll: 0, yaw: 0 }, cabeza: { pitch: -10, roll: 8, yaw: 0 }, raiz: { x: 0, y: -0.05, z: 0.3, giro: 0 },
      brazoDer: { brazo: [0.12, 0, 1], ante: [0, 0.5, 1] } },
  ];
  function posePollito(p) {
    const out = {};
    for (const parte of ['torso', 'cabeza', 'raiz', 'brazoDer', 'brazoIzq']) {
      const ks = POLLITO.filter(k => k[parte]);
      let a = ks[0], b = ks[ks.length - 1];
      for (let i = 0; i < ks.length - 1; i++) if (p >= ks[i].p && p <= ks[i + 1].p) { a = ks[i]; b = ks[i + 1]; break; }
      const k = b.p > a.p ? (p - a.p) / (b.p - a.p) : 1, s = k * k * (3 - 2 * k);
      out[parte] = {};
      for (const key of Object.keys(b[parte])) {
        const va = a[parte][key], vb = b[parte][key];
        out[parte][key] = Array.isArray(vb) ? vb.map((x, j) => va[j] + (x - va[j]) * s) : va + (vb - va) * s;
      }
    }
    return out;
  }

  // ================================================================ datos de la persona
  // v0.7: eleccion = 'libre' | 'richie' | 'richie (no eligió)'; golpes = los que dio al vidrio; reparadas = grietas que cerró
  const nuevosDatos = () => ({ consignas: [], trampa: null, estatuas: [], eleccion: null, golpes: 0, reparadas: 0, piezas: 0, cortados: null });
  let datos = nuevosDatos();
  let golpeElegido = false; // el golpe con el que eligió ya cuenta como el primero del final libre
  let cierreSeg = 1.6;      // segundos que tarda en cerrarse la sábana en el fin (el juego de cortar la hace caer de golpe)
  const POSTURA = { raiz: R.raiz, torso: R.torso, cabeza: R.cabeza, brazoIzq: R.brazoIzq, brazoDer: R.brazoDer };
  const mezcla = (a, b, k) => Object.fromEntries(Object.keys(b).map(c => [c, a[c] + (b[c] - a[c]) * k]));
  // distancia de la mano (el puntero) a un punto de la pantalla, en anchos de pantalla
  const lejosDe = p => (S.mano.ok ? Math.hypot(S.mano.x - p.x, (S.mano.y - p.y) * 16 / 9) : 9);

  // una consigna con el círculo sobre la parte del cuerpo: hay que sostener el gesto (y empezarlo después del cartel)
  async function consigna(c, { trampa = false, i } = {}) {
    const a = guion.calentamiento;
    pantalla.indicador({ encabezado: trampa ? '' : 'Richie dice', icono: c.icono, texto: c.texto }); audio.fx('consigna', { vol: 0.7 }); // v0.11 (R01-19)
    let acc = 0, limpio = !sen.ahora(c.detecta), tHecho = null;
    const dur = decir(c.codigo || (trampa ? 'R1-trampa' : 'R1-consigna-' + c.id), { i, texto: c.ayuda });
    const finFrase = reloj + dur;
    // v0.10 (O10-16): el círculo va al costado, a la altura del hombro (antes, encima de la cara y la tapaba)
    const junto = () => { const p = cuerpo.enPantalla('cabeza'); return p ? { x: clamp(p.x + 0.3, 0.14, 0.86), y: clamp(p.y + 0.14, 0.15, 0.85) } : null; };
    const ok = await hasta(() => {
      const si = sen.ahora(c.detecta);
      if (!si) limpio = true;
      acc = si && limpio ? acc + dtUlt : Math.max(0, acc - dtUlt * 1.5);
      const p = junto();
      if (p) pantalla.anillo({ x: p.x, y: p.y, icono: c.icono, k: acc / a.sostener });
      if (acc >= a.sostener && tHecho === null) tHecho = reloj;
      return tHecho !== null;
    }, dur + (trampa ? a.plazoTrampa : (guion.richieDice?.plazo ?? a.plazo)));
    if (ok) { const p = junto(); if (p) pantalla.anillo({ x: p.x, y: p.y, icono: c.icono, k: 1 }); }
    if (reloj < finFrase) await esperar(finFrase - reloj + 0.1);
    await esperar(0.35);
    pantalla.anillo(null);
    return { ok, t: ok ? Math.max(0, tHecho - finFrase) : null };
  }
  // un intento de la figura: mide el encaje y devuelve el mejor
  // v0.5.1: soloBrazos = el medidor muestra solo lo tuyo (los brazos). En el ensayo llegás al 100 % y la figura igual no
  // sale: falta lo de ella (el giro). Antes mostraba el total, que sin el giro no pasaba del 60 %.
  // v0.8: siempre dice "encaje" (Agustín: que quede el encaje %, con la estética nueva, cambiando según qué tan cerca estás)
  const medir = (e, soloBrazos) => { const k = Math.min(topeEncaje, soloBrazos ? e.brazos : e.total); pantalla.medidor(k, `encaje ${Math.round(k * 100)}%`); };
  async function intentoFigura(seg, { hastaSalir = false, soloBrazos = false } = {}) {
    let mejor = 0, sostenido = 0;
    const salio = await hasta(() => {
      const e = sombra.encaje();
      mejor = Math.max(mejor, e.total);
      sostenido = e.total >= guion.ensayo.encajeOk ? sostenido + dtUlt : 0;
      medir(e, soloBrazos);
      return hastaSalir && sostenido > 0.8;
    }, seg);
    return { mejor, salio: salio && hastaSalir };
  }
  function medidorEnVivo(cond) { lanzar(async () => { await hasta(() => { if (!cond()) return true; const e = sombra.encaje(); pantalla.medidor(e.total, `encaje ${Math.round(e.total * 100)}%`); return false; }); }); }
  // la cuenta de la estatua (devuelve cuánto se movió)
  // v0.8: la cuenta es de 3 a 1 y cada número dura guion.ensayo.tic (1,4 s: más lenta)
  async function cuentaEstatua(seg, { alSegundo, soloBrazos = false } = {}) {
    let movido = 0;
    const tic = guion.ensayo.tic ?? 1;
    for (let k = Math.ceil(seg); k > 0; k--) {
      pantalla.estatua('¡ESTATUA!', k); audio.fx(k <= 3 ? 'cuenta' + k : 'tic'); // v0.12: 27–29 (3, 2, 1)
      if (alSegundo) alSegundo(Math.ceil(seg) - k);
      await hasta(() => { if (!S.quieto) movido += dtUlt; medir(sombra.encaje(), soloBrazos); return false; }, tic);
    }
    pantalla.estatua(null, null);
    return movido;
  }

  // v0.9: elegir un botón con la manito (sostenerla "sostener" segundos) o con el mouse. alTick(t) cada cuadro con los
  // segundos que van. Devuelve el id elegido, o null si pasa el plazo. Si no le ve las manos un rato: R-noveo.
  async function elegirBoton(lista, { sostener = 5, plazo = Infinity, donde = 'abajo', alTick } = {}) {
    pantalla.botones(lista, { donde }); pantalla.tomarClic();
    const t0 = reloj; let sobre = null, acc = 0, sinMano = 0, elegido = null, avisoMano = false;
    await hasta(() => {
      const m = S.mano;
      const c = pantalla.tomarClic(); if (c) { elegido = c; return true; }
      const id = m.ok ? pantalla.botonEn(m.x, m.y, 0.025) : null; // v0.11 (R01-03): con margen para salir del botón
      pantalla.puntero(m.x, m.y, m.ok, !!id);
      if (id !== sobre) { sobre = id; acc = 0; }
      acc = id ? acc + dtUlt : 0;
      pantalla.cargaBoton(sobre, acc / sostener);
      if (id && acc >= sostener) { elegido = id; return true; }
      sinMano = m.ok ? 0 : sinMano + dtUlt;
      if (!avisoMano && S.presente && sinMano > (guion.noveo ?? 4)) { avisoMano = true; decir('R-noveo', { caso: true }); }
      if (alTick) alTick(reloj - t0, sobre, acc);
      return false;
    }, plazo);
    // v0.10 (O10-07): el elegido se agranda un poco y se va a escala 0; los otros se achican
    if (elegido) { pantalla.cargaBoton(elegido, 1); pantalla.pulso(); audio.fx('confirma'); await esperar(0.3); } // v0.11 (R01-03/19): pulso del cursor + fx-confirma
    pantalla.botonesSalir(elegido); pantalla.puntero(0, 0, false);
    await esperar(0.5);
    pantalla.botones(null);
    return elegido;
  }
  // bostezo de ella mientras espera (provisorio, por programa: lo anima Agustín)
  async function bostezar() {
    if (paso !== '1') return;
    cuerpo.posar({ cabeza: { pitch: -16, yaw: 0, roll: 6 }, torso: { pitch: -4, yaw: 0, roll: 0 } }, 0.8, 'suave');
    await esperar(1.6);
    if (paso === '1') cuerpo.posar({ cabeza: R.cabeza, torso: R.torso }, 0.9);
  }

  // ================================================================ las escenas
  const PASOS = {
    // ---------------- ESPERA: telón cerrado, cartel del teatro, tiesme no está
    async espera() {
      terminarPartida();
      datos = nuevosDatos(); vino = false;
      ponerEscena('espera', 0.8);
      pantalla.limpiar(); pantalla.titulo(true); pantalla.telon(false, 0.01); pantalla.negro(0, 0.8); pantalla.sonidoAviso(!audio.listo()); audio.pararAmbiente(0.8);
      pantalla.grietas(0); golpeElegido = false; pantalla.marcoAtras(false); esc.frente(null);
      pantalla.cartel(guion.cartel); sombra.mostrar(false); soltarCamara(0);
      hilos.reset(); cuerpo.limpiar(); caraForzada = null;
      cuerpo.mostrar(false); todoDeElla(0);
      cuerpo.reposo(0); cuerpo.fijar({ raiz: { x: 0, y: 0, z: 0, giro: 0 } }); cuerpo.seguir(0); cuerpo.vida(1);
      let armada = false;
      await hasta(() => { if (S.vistoHace > 1.5) armada = true; return S.presente || (armada && S.entrando); });
      return '1';
    },

    // ---------------- 1 AURICULARES (v0.9, guion v1 escenas 0 y 1): se abre el telón y los dos esperan aburridos
    // (Richie ronca, ella bosteza) hasta que la persona elige "SÍ, YA ME LOS PUSE" con la manito.
    // v0.10 (O10-03, O10-04, O10-06): la sábana queda cerrada hasta que hay alguien; espera guion.despertar.espera s y se
    // levanta. Detrás, los dos DUERMEN (Zzz que titilan; Richie ronca). Una flecha pide despertarlos: hay que llevar el
    // círculo de la mano a la cabeza de ella y sostenerlo (si no, a los plazo s se despiertan solos). Después, el cartel
    // grande "PONETE LOS AURICULARES" y el botón "SÍ, YA ME LOS PUSE" (sin ícono, pidiendo que lo aprietes).
    async 1() {
      empezarPartida();
      const a = guion.presentacion, h = guion.auriculares, W = guion.despertar;
      pantalla.sonidoAviso(false);
      if (!S.presente) { await hasta(() => S.presente, 20); if (!S.presente) return 'espera'; }
      await esperar(W.espera);
      pantalla.titulo(false);
      // durmiendo: cabeza colgando de costado, ojos cerrados
      const DUERME = { cabeza: { pitch: 13, yaw: 0, roll: 17 }, torso: { pitch: 6, yaw: 0, roll: 0 } };
      cuerpo.mostrar(true); todoDeElla(0); cuerpo.reposo(0); cuerpo.seguir(0);
      const blender = !!D?.listo(); // R01-07 (O10-04 respondido: con Blender no hay subida con rebote, ya está en cuadro)
      if (blender) { cuerpo.fijar({ raiz: { x: 0, y: 0, z: 0, giro: 0 } }); D.dormir(); }
      else cuerpo.fijar({ raiz: { x: 0, y: -2.4, z: 0, giro: 0 }, ...DUERME });
      caraForzada = { ojos: 'cerrados' }; cuerpo.dial('cara', { propio: 1 }, 0.1); richieDuerme = true;
      audio.fx('cortinaAbre'); pantalla.telon(true, a.telon); audio.ponerAmbiente('cuarto'); // v0.12: 01_cortina_abre · el ambiente ya no es el aire: son pájaros por momentos (audio.js)
      // v0.11 (R01-19): ambiente del cuarto desde que se abre la sábana
      await esperar(a.telon * 0.45);
      ponerEscena('funcion', 0.8, 'menu');
      if (!blender) await esperar(cuerpo.posar({ raiz: { y: 0 } }, 0.75, 'rebota')); // O10-04: sube rápido y rebota rápido
      // los Zzz y la flecha
      // v0.12 (05/12, Agustín: "el DESPERTALOS con la flecha y los Zzz tienen que trackear mejor, se sienten puestos por encima"):
      // con la animación de Blender la cabeza cabecea alrededor del cuello; antes se seguía el cuello (casi no se mueve) y los
      // Zzz se ponían una sola vez. Ahora todo sigue el CENTRO de la cabeza (entre head y HeadTop_End) cuadro a cuadro.
      // La flecha y los Zzz arrancan donde estaban antes (d0 = del cuello al centro al empezar) y se mueven con la cabeza.
      const cab = () => centroCabeza() || { x: 0.5, y: 0.4 };
      const d0 = (() => { const c = cab(), n = cuerpo.enPantalla('cabeza') || c; return { x: c.x - n.x, y: c.y - n.y }; })();
      const ref = c => ({ x: c.x - d0.x, y: c.y - d0.y });
      const zPos = r => [{ x: clamp(r.x + 0.13, 0.1, 0.9), y: clamp(r.y - 0.02) }, { x: clamp(r.x - 0.2, 0.1, 0.9), y: clamp(r.y - 0.15) }];
      pantalla.zzz(zPos(ref(cab())));
      let acc = 0, tR = rnd(h.ronquido), t0 = reloj;
      const desperto = await hasta(() => {
        const c = cab(), obj = { x: c.x, y: c.y };
        window.__cabina.objetivo = obj; // (para la persona simulada de las grabaciones)
        { const r = ref(c); pantalla.flecha({ x: r.x, y: clamp(r.y - 0.17), texto: W.cartel }); pantalla.zzzMover(zPos(r)); } // v0.12: siguen la cabeza
        const enObj = pantalla.sobreR(lejosDe(obj), W.radio); // v0.11 (R01-03): manito sobre la cabeza, con margen para salir
        pantalla.puntero(S.mano.x, S.mano.y, S.mano.ok, enObj);
        acc = enObj ? acc + dtUlt : Math.max(0, acc - dtUlt);
        pantalla.anillo(acc > 0 ? { x: obj.x, y: obj.y, icono: '✋', k: acc / W.sostener } : null);
        if (reloj - t0 > tR) { tR = reloj - t0 + rnd(h.ronquido); decir('R00-ronca', { caso: true }); }
        return acc >= W.sostener;
      }, W.plazo);
      window.__cabina.objetivo = null;
      anotar(desperto ? 'los despertó' : 'no los tocó: se despiertan solos');
      pantalla.flecha(null); pantalla.zzz(null); if (desperto) { pantalla.pulso(); await esperar(0.3); } pantalla.puntero(0, 0, false);
      if (desperto) { const c = cab(); pantalla.anillo({ x: c.x, y: c.y, icono: '✋', k: 1 }); }
      audio.callar(); audio.fx('sobresalto'); richieDuerme = false; // v0.11 (R01-19): sobresalto al despertar; fx-despierta queda para la revelación
      caraForzada = { ojos: 'sorpresa', cejas: 'up' };
      if (blender) { const d = D.despertar(); await esperar(0.35); pantalla.anillo(null); await esperar(d - 0.35); } // R01-07
      else await esperar(cuerpo.posar({ cabeza: R.cabeza, torso: R.torso }, 0.35, 'sale'));
      pantalla.anillo(null);
      await hablar('R00-despierta', { pausa: 0.3 });
      caraForzada = { ojos: 'nocompro' };
      // auriculares
      pantalla.grande(h.cartel, '🎧', { maquina: h.maquina }); // v0.11 (R01-09): entra por escala; máquina de escribir opcional
      let tB = rnd(h.bostezo);
      await elegirBoton([{ id: 'si', texto: h.boton, clase: 'llama' }], {
        sostener: h.sostener,
        alTick: t => { if (t > tB) { tB = t + rnd(h.bostezo); lanzar(bostezar); } },
      });
      pantalla.grande(null);
      anotar('auriculares: eligió SÍ');
      audio.callar(); audio.fx(v11('auriculares') ? 'auriculares' : 'inicio'); // v0.11 (R01-09/19): ping izquierda → derecha (antes fx-inicio)
      caraForzada = null; cuerpo.posar(POSTURA, 0.5);
      await hablar('R01-hola', { pausa: 0.5 });
    },

    // ---------------- 2 PRESENTACIÓN Y TUTORIAL: ella quieta y tiesa; en el tutorial se prende el tracking
    async 2() {
      if (escena !== 'funcion') ponerEscena('funcion', 0.5);
      pantalla.telon(true, 0.01); cuerpo.mostrar(true); todoDeElla(0.3); caraForzada = null; cuerpo.seguir(0); cuerpo.posar(POSTURA, 0.5);
      await charla('R02-presenta-1', 'R02-presenta-2', 'R02-presenta-3', 'R02-presenta-4');
      const d = decir('R02-tutorial-1');
      copiarTodo(0.8); cuerpo.seguir(0.6); audio.fx('inicio'); anotar('se prende el tracking: te copia');
      await esperar(d + 0.4);
      await charla('R02-tutorial-2', 'R02-libre');
      const t = guion.tutorial, fin = reloj + t.libre;
      while (reloj < fin - 1.5) {
        await esperar(Math.min(fin - reloj, rnd(t.comenta)));
        if (reloj < fin - 1.5) await hablar('R02-comenta');
      }
      await hablar('R02-basta');
    },

    // ---------------- 3 RICHIE DICE: orden fijo del guion v1 (sonreí → izquierda → saludá, la trampa → inclina).
    // Cada acierto: la cámara se acerca a Richie para su reacción. Sin caras de ella (no se expresa antes de la estatua).
    async 3() {
      if (escena !== 'funcion') ponerEscena('funcion', 0.5);
      pantalla.telon(true, 0.01); cuerpo.mostrar(true); copiarTodo(0.4); cuerpo.seguir(0.6); caraForzada = null;
      const D = guion.richieDice;
      await hablar('R03-reglas');
      for (const c of D.orden) {
        const r = await consigna(c, { trampa: !!c.trampa });
        const bien = c.trampa ? !r.ok : r.ok;
        if (c.trampa) datos.trampa = r.ok; else datos.consignas.push({ id: c.id, ok: r.ok, t: r.t });
        anotar(`${c.trampa ? 'trampa' : 'consigna'} ${c.id}: ${r.ok ? `lo hizo (${r.t.toFixed(1)} s)` : 'no lo hizo'}`);
        // v0.10 (O10-21): aplausos cuando sale bien, "buuu" de burla cuando sale mal
        if (bien) { audio.fx('bien'); audio.fx('aplausos', { vol: 0.7, max: 3.5 }); } else { audio.fx(c.trampa ? 'risa' : 'mal'); audio.fx('buuu', { max: 3 }); } // v0.12: aplausos/abucheos de la sala, recortados
        pantalla.marca(bien ? '✔' : '✘');
        pantalla.indicador(null);
        // v0.10 (O10-12): la cámara va derecho hacia Richie (de frente, sin correrse de costado)
        // v0.11 (R01-11): con la curva del blend (entrada, quieta mientras habla Richie, salida)
        if (r.ok && !c.trampa) { const p = cuerpo.enPantalla('cabeza'); camaraRichie(p ? clamp(p.y - 0.2) : D.richie.y); }
        await hablar(c.codigo + (c.trampa ? (r.ok ? '-cae' : '-zafa') : (r.ok ? '-ok' : '-no')));
        soltarRichie();
        await esperar(guion.calentamiento.pausa);
      }
      await hablar('R03-fin');
    },

    // ---------------- 4 ESTATUA (la pose imposible): dos intentos con el juego arreglado (el encaje no pasa de
    // guion.estatua.tope) y en el tercero ella hace la V sola → ¡salió! → su primera voz.
    async 4() {
      pantalla.telon(true, 0.01); cuerpo.mostrar(true); copiarTodo(0.4); cuerpo.seguir(0.6); caraForzada = null; cuerpo.posar({ raiz: R.raiz }, 0.4);
      ponerEscena('ensayo', 1.2);
      audio.cortarMusica();
      sombra.hornear(guion.figura); sombra.mostrar(true); sombra.brillar(0);
      if (v11('estatua')) sombra.caer({ espera: guion.sombra.caeEspera ?? 0.65, seg: guion.sombra.caeSeg ?? 0.45 }); // v0.11 (R01-13): la silueta asoma antes de que ella termine de achicarse, como el video
      else sombra.caer({ espera: 1.8, seg: 0.8, viejo: true }); // (v0.10: cae después, con rebote)
      const e = guion.ensayo, f = guion.figura;
      await hablar('R04-reglas');
      topeEncaje = guion.estatua?.tope ?? 0.9;
      for (let n = 0; n < 2; n++) {
        pantalla.indicador({ encabezado: `Intento ${n + 1}`, icono: '🦅', texto: f.instruccion });
        audio.seguirMusica();
        await intentoFigura(e.musicaAntes + (n ? 0 : 1.5), { soloBrazos: true });
        audio.cortarMusica(); audio.fx('estatua');
        const movido = await cuentaEstatua(e.estatua, { soloBrazos: true });
        const enc = sombra.encaje();
        datos.estatuas.push({ quieto: movido < 0.5, encaje: +enc.total.toFixed(2), brazos: +enc.brazos.toFixed(2) });
        anotar(`estatua ${n + 1}: ${movido < 0.5 ? 'quieto' : 'se movió'} · encaje ${Math.round(enc.total * 100)}% (brazos ${Math.round(enc.brazos * 100)}%) · se muestra hasta ${Math.round(topeEncaje * 100)}%`);
        pantalla.indicador(null); pantalla.medidor(null); // v0.9 (punto 6): falló: la placa se achica y se va
        audio.fx('mal', { vol: 0.5 }); audio.fx('buuu', { max: 3 }); // v0.10 (O10-21)
        await hablar(n ? 'R04-falla2' : 'R04-falla1');
      }
      // el tercero: ella hace la V sola, aunque la persona tenga los brazos abajo
      pantalla.indicador({ encabezado: 'Intento 3', icono: '🦅', texto: f.instruccion });
      audio.seguirMusica();
      await intentoFigura(e.musicaAntes, { soloBrazos: true });
      audio.cortarMusica(); audio.fx('estatua');
      pantalla.indicador(null);
      let girada = false;
      const movido = await cuentaEstatua(e.estatua3, {
        alSegundo: s => {
          if (s !== 1 || girada) return;
          girada = true; topeEncaje = 1;
          anotar('REVELACIÓN: tiesme hace la V sola');
          cuerpo.dial(['torso', 'cabeza', 'brazoIzq', 'brazoDer'], { propio: 1 }, 0.4);
          // v0.10 (O10-18): ya no se pixela toda la pantalla ni se la agranda y corre: brilla SOLO ella (su propio
          // material) por tramos, tiembla un poco, y suena a que se "despierta"
          audio.fx('foco'); audio.fx('despierta'); pantalla.foco(cuerpo.enPantalla('torso'), 0.32, 0.6);
          cuerpo.deformar('torso', { escala: 1, temblor: 0.2, seg: 1.1 });
          lanzar(async () => { for (const k of [0.55, 0.2, 0.5, 0.15, 0.4, 0.1, 0.25, 0]) { mat.brillo(k); await esperar(0.13); } });
          if (f.giro) cuerpo.posar({ raiz: { giro: f.giro } }, 1.6, 'suave');
          cuerpo.posar({ ...f.pose, cabeza: { pitch: -6, yaw: 0, roll: 0 } }, 1.2, 'suave');
        },
      });
      topeEncaje = 1;
      const enc = sombra.encaje();
      anotar(`revelación: encaje ${Math.round(enc.total * 100)}% (brazos ${Math.round(enc.brazos * 100)}%) · movido ${movido.toFixed(1)} s`);
      if (enc.total < e.encajeOk) { cuerpo.dial(['brazoIzq', 'brazoDer'], { propio: 1 }, 0.6); cuerpo.posar(f.pose, 0.6); await esperar(0.7); }
      sombra.brillar(1); audio.fx('logro'); audio.fx('aplausos'); pantalla.salio(); // v0.9 (punto 7): barra verde → ¡SALIÓ! · v0.10: aplausos · v0.11: fx-logro
      pantalla.foco(null);
      // R01-17: desde ¡SALIÓ! se mueve con la animación de Agustín (arranca en la V del cuadro 5010 y la sostiene)
      const cv = !!C?.listo() && C.empezar(5010, { entrada: 0.5 });
      // v0.11 (R01-15): apenas se valida, a la vez que ¡SALIÓ!, ella vuelve a su tamaño con la ida al revés
      // (guion.sombra.segPlano) y la silueta y la sombra se siguen esfumando en su lugar (O10-19). Antes: corte directo.
      if (v11('regreso')) {
        volverPlano(); soltarCamara(guion.sombra.segPlano ?? 0.9); sombra.desvanecer(guion.sombra.segPlano ?? 0.9);
        await esperar(1.3);
        pantalla.medidor(null);
        sombra.mostrar(false); mat.brillo(0);
      } else { // (v0.10: espera, se esfuma y corta de una al plano normal)
        await esperar(1.3);
        pantalla.medidor(null); sombra.desvanecer(0.5);
        await esperar(0.55);
        sombra.mostrar(false); cortarPlano(); soltarCamara(0); mat.brillo(0);
      }
      todoDeElla(0.3); cuerpo.dial('cara', { propio: 1 }, 0.1); caraForzada = { ojos: 'feliz', boca: 'feliz' };
      await hablarA('T04-festeja', cv && 5130, { pausa: 0.6, cara: [{ ojos: 'feliz', boca: 'feliz' }, { ojos: 'feliz_v3', cejas: 'up' }, { ojos: 'feliz_v2' }, { ojos: 'feliz', boca: 'feliz' }] }); // R01-17: festeja (5010–5130)
    },

    // ---------------- 5 DISCUSIÓN (el mute): "¿quién te dijo que te movieras?" → ella mutea: botón del micrófono, la
    // imagen sin color y sin sonido; discuten con gestos hasta que la persona lo prende o pasan guion.mute.plazo s.
    async 5() {
      pantalla.telon(true, 0.01); cuerpo.mostrar(true); pantalla.medidor(null); pantalla.indicador(null);
      // v0.9 (punto 11): tono de chiste. Luz normal, música liviana; cuando ella vuelve a su tamaño, los cuadros azules y
      // negros llenan la pantalla y se quedan corriendo hasta que golpea el espejo (escena 6)
      ponerEscena('chiste', 0.8); sombra.mostrar(false); sombra.brillar(0);
      // v0.11 (R01-16): primero solo el fondo va a negro (0→100 % en guion.cuadros.negro s, personajes y diálogo a la
      // vista) con fx-apagar, y recién después entra la ola de cuadros (misma velocidad que antes)
      lanzar(async () => {
        const cn = guion.cuadros || {};
        if (!v11('negro')) { await esperar(1.28); if (paso === '5') esc.cuadros(true); return; } // (v0.10: cuadros directo)
        await esperar(cn.antes ?? 0.4); if (paso !== '5') return;
        esc.negro(1, cn.negro ?? 0.5); audio.fx('apagar');
        await esperar((cn.negro ?? 0.5) + 0.05); if (paso !== '5') return;
        esc.cuadros(true); if (cn.zumbido) audio.zumbar(true);
      });
      todoDeElla(0.4); cuerpo.dial('cara', { propio: 1 }, 0.1); caraForzada = { ojos: 'feliz' };
      cuerpo.posar({ ...POSTURA, cabeza: { pitch: -12, yaw: 0, roll: 4 } }, 1.0);
      // R01-17: con la animación de Agustín, cada tramo se estira a lo que dura la frase (cuadros del blend)
      const cv = conv(5130);
      if (cv) C.hasta(5160, 0.6);
      await esperar(0.6);
      await hablarA('R05-quien', cv && 5235, { pausa: 0.5, cara: [{ ojos: 'feliz' }, { ojos: 'sorpresa', cejas: 'up' }, { ojos: 'nocompro', cejas: 'down' }] });
      caraForzada = { ojos: 'sospecha', cejas: 'down' };
      await hablarA('T05-muteo', cv && 5300, { pausa: 0.2, cara: [{ ojos: 'sospecha', cejas: 'down' }, { ojos: 'nocompro', cejas: 'down' }] });
      if (cv) { // toca el micrófono: la mano derecha llega al vidrio en el cuadro 5317
        C.hasta(5335);
        await hasta(() => C.cuadroActual() >= 5316, 1.5);
        audio.fx('toc', { vol: 0.5 });
        await hasta(() => C.cuadroActual() >= 5334, 1);
      } else {
      // toca la pantalla (provisorio, por programa: lo anima Agustín)
      cuerpo.posar({ cabeza: R.cabeza }, 0.4);
      await esperar(cuerpo.posar({ brazoDer: { brazo: [0.12, 0.05, 1], ante: [-0.1, 0.6, 0.8] } }, 0.5, 'anticipa'));
      audio.fx('toc', { vol: 0.5 });
      await esperar(cuerpo.posar({ brazoDer: R.brazoDer }, 0.5));
      }
      if (cv) C.loop(5335, 5535); // discute muda: sus gestos (2:58–3:04), en loop hasta que vuelve el sonido
      // MUTE
      const M = guion.mute;
      audio.callar(); audio.cortarMusica(); audio.fx('microCorte'); renderer.domElement.dataset.filtro = 'grayscale(1)'; // v0.12: 16_tiesme_micro_corte
      // v0.10 (O10-25): la música se pausa (no se cambia)
      anotar('mute: sin color ni sonido');
      let mudo = true;
      lanzar(async () => { // discuten sin sonido: gestos y boca en loop (provisorio: lo anima Agustín)
        const G = [{ brazo: [0.5, -0.3, 0.6], ante: [0.3, 0.6, 0.7] }, { brazo: [0.7, 0.1, 0.5], ante: [0.6, 0.7, 0.3] }, R.brazoIzq];
        let i = 0; bocaMuda = true;
        const MUDA = [{ ojos: 'nocompro', cejas: 'down' }, { ojos: 'sospecha', cejas: 'down' }, { ojos: 'O_v2', cejas: 'up' }, { ojos: 'preocupacion' }, { ojos: 'nocompro', cejas: 'up' }, { ojos: 'sorpresa', cejas: 'up' }, { ojos: 'sospecha', cejas: 'down' }, { ojos: 'feliz_v2' }];
        while (mudo) {
          caraForzada = MUDA[i % MUDA.length]; // v0.12 (punto 2): más gestos mientras discuten mudos (antes sospecha/nocompro)
          cuerpo.posar({ brazoIzq: G[i % G.length], cabeza: { pitch: -10 + (i % 3) * 4, yaw: 0, roll: i % 2 ? 8 : -6 } }, 0.45, 'sale');
          await esperar(0.8); i++;
        }
      });
      let aviso = false;
      const clic = await elegirBoton([{ id: 'mic', texto: 'micrófono', icono: '🎙️', clase: 'rojo' }], { sostener: M.sostener, plazo: M.plazo,
        // v0.10 (O10-24): si no lo aprieta, la placa de arriba le dice cómo
        alTick: (t, sobre) => { if (!aviso && !sobre && t > (M.aviso ?? 4)) { aviso = true; pantalla.indicador({ encabezado: 'MICRÓFONO', icono: '🎙', texto: M.cartelAviso }); } } });
      if (aviso) pantalla.indicador(null);
      mudo = false; bocaMuda = false;
      renderer.domElement.dataset.filtro = ''; audio.fx('microVuelve'); audio.seguirMusica(); // v0.12: 17_tiesme_micro_vuelve
      // v0.10 (O10-25): vuelve LA MISMA música, donde estaba
      anotar(`mute: vuelve el sonido (${clic ? 'lo prendió la persona' : `solo, a los ${M.plazo} s`})`);
      caraForzada = { ojos: 'sospecha', cejas: 'down' };
      cuerpo.posar({ ...POSTURA, cabeza: { pitch: -12, yaw: 0, roll: 4 } }, 0.5);
      if (cv) C.ir(5540, null, null, { mezcla: 0.5 }); // R01-17: sale del loop de gestos a la charla (3:05)
      planos = true; // v0.10 (O10-26): la cámara va a quien habla
      await hablarA('T05-yo', cv && 5715, { cara: [{ ojos: 'nocompro', cejas: 'up' }, { ojos: 'preocupacion' }, { ojos: 'sospecha', cejas: 'down' }, { ojos: 'feliz_v2' }] }); await hablarA('R05-orden', cv && 5865, { cara: [{ ojos: 'sospecha', cejas: 'down' }, { ojos: 'nocompro' }, { ojos: 'O', cejas: 'up' }] }); // (era charla('T05-yo', 'R05-orden'))
      await hablarA('T05-tarde', cv && 6015, { pausa: 0, cara: [{ ojos: 'nocompro', cejas: 'up' }, { ojos: 'feliz_v2' }, { ojos: 'sospecha', cejas: 'down' }] });
      await hablarA('R05-mane', cv && 6135, { pausa: 0.7, cara: [{ ojos: 'sorpresa', cejas: 'up' }, { ojos: 'preocupacion' }, { ojos: 'nocompro', cejas: 'down' }] });
      caraForzada = { ojos: 'sorpresa', cejas: 'up' };
      if (cv) C.hasta(6150, 0.5);
      await esperar(cuerpo.posar({ cabeza: { pitch: 4, yaw: 25, roll: 0 } }, 0.5)); // mira el micrófono y se queda dura
      await hablarA('T05-escucha', cv && 6290, { pausa: 0.8, cara: [{ ojos: 'sorpresa', cejas: 'up' }, { ojos: 'O_v4' }, { ojos: 'preocupacion', cejas: 'up' }] });
      planos = false; soltarCamara(0.6);
    },

    // ---------------- 6 EL ESPEJO: se acerca al vidrio, se pega, mira hacia afuera; sin querer lo golpea y se raja.
    async 6() {
      pantalla.telon(true, 0.01); cuerpo.mostrar(true);
      if (!esc.enCuadros()) { ponerEscena('chiste', 0.3); esc.cuadros(true, { llenar: 0.05 }); }
      todoDeElla(0.3); cuerpo.dial('cara', { propio: 1 }, 0.1); caraForzada = { ojos: 'sorpresa', cejas: 'up' };
      cuerpo.seguir(0);
      // R01-17: con la animación de Agustín se acerca al vidrio, "¿Hola?", y su golpe del 3:37 es el que lo raja
      const cv = conv(6290);
      if (cv) { audio.fx('ropa', { vol: 0.6 }); C.hasta(6392, 2.6); await esperar(2.6); } // v0.12: 34_ropa_roce_corto al acercarse
      else await esperar(cuerpo.posar(posePollito(1), 2.6, 'suave')); // (provisorio: lo anima Agustín)
      caraForzada = { ojos: 'preocupacion' };
      await hablarA('T06-hola', cv && 6420, { susurro: true, pausa: 0.6, cara: [{ ojos: 'preocupacion' }, { ojos: 'O_v2', cejas: 'up' }] });
      await hablarA('T06-nosve', cv && 6486, { pausa: 0.1, cara: [{ ojos: 'sorpresa', cejas: 'up' }, { ojos: 'preocupacion' }, { ojos: 'nocompro', cejas: 'down' }] });
      const d = decir('R06-notoques'); caraForzada = { ojos: 'nocompro', cejas: 'down' }; // v0.12 (punto 2): golpea enojada
      const rajar = () => {
        pantalla.grietas(1, cuerpo.enPantalla('manoIzq') || undefined); audio.fx('vidrio'); pantalla.golpe();
        esc.cuadros(false); ponerEscena('trabajo', 0.25); esc.negro(0, 0.01); // v0.9 (punto 11): con el golpe vuelve la habitación (volver a la realidad) · v0.11: sin el negro de R01-16
        anotar('el vidrio se raja con el golpe de tiesme');
      };
      if (cv) {
        // su golpe (cuadros 6486–6545): la derecha se apoya en el vidrio (6504), la cabeza va atrás, la izquierda pega
        // (6527: SE RAJA, justo cuando Richie dice "vidr—") y empuja con todo el cuerpo (6540: segundo golpe)
        await esperar(Math.max(0, d - (6527 - 6486) / 30));
        C.hasta(6545);
        await hasta(() => C.cuadroActual() >= 6504, 2); audio.fx('toc', { vol: 0.6 });
        await hasta(() => C.cuadroActual() >= 6527, 2); rajar();
        await hasta(() => C.cuadroActual() >= 6540, 1); audio.fx('toc'); audio.fx('cede', { vol: 0.8 }); // v0.12: 05_vidrio_cede
        pantalla.golpe(cuerpo.enPantalla('manoIzq'), { fuerte: 0.55 });
      } else {
        await esperar(d * 0.7);
        await golpearVidrio('brazoIzq', 1, rajar);
      }
      caraForzada = { ojos: 'sorpresa', cejas: 'up' };
      if (cv) C.hasta(6560); else await esperar(cuerpo.posar(POSTURA, 0.8)); // retrocede
      planos = true; // v0.10 (O10-26)
      await hablarA('R06-rajaste', cv && 6630, { pausa: 0.5, cara: [{ ojos: 'sorpresa', cejas: 'up' }, { ojos: 'O_v4' }, { ojos: 'preocupacion' }, { ojos: 'nocompro', cejas: 'up' }] });
      caraForzada = { ojos: 'base' };
      await hablarA('T06-salgo', cv && 6706, { pausa: 0.6, cara: [{ ojos: 'sospecha' }, { ojos: 'feliz_v3', cejas: 'up' }, { ojos: 'feliz', boca: 'feliz' }] }); // v0.10 (O10-28): "Che… ¿y si salimos?" (R01-17: la mano en el vidrio)
      if (cv) { cuerpo.posar(POSTURA, 0.3); C.soltar(0.9); } // R01-17: acá termina lo animado; sigue por programa
      // v0.10 (O10-28): te señala (provisorio, por programa: lo anima Agustín)
      planos = false; soltarCamara(0.5);
      caraForzada = { ojos: 'feliz' };
      cuerpo.posar({ cabeza: { pitch: -4, yaw: 0, roll: 0 }, brazoDer: { brazo: [0.12, 0.22, 1], ante: [0.02, 0.18, 1] } }, 0.45, 'sale');
      await hablar('T06-animas', { pausa: 0.3 });
      cuerpo.posar({ brazoDer: R.brazoDer }, 0.6);
      planos = true;
      await charla('R06-no', 'R06-arreglalo');
      planos = false; soltarCamara(0.6);
      cuerpo.seguir(0.6);
    },

    // ---------------- 7 LA ELECCIÓN: dos botones, ROMPER y ARREGLAR, con la manito sostenida. Si nadie elige, Richie.
    async 7() {
      pantalla.telon(true, 0.01); cuerpo.mostrar(true); sombra.mostrar(false); pantalla.medidor(null);
      if (escena !== 'trabajo') ponerEscena('trabajo', 0.6);
      if (pantalla.vidrio() !== 1) pantalla.grietas(1);
      const E = guion.eleccion2;
      todoDeElla(0.3); cuerpo.seguir(0.6); cuerpo.dial('cara', { propio: 1 }, 0.1); caraForzada = { ojos: 'preocupacion' };
      cuerpo.posar(POSTURA, 0.6);
      let dale = false, ni = false, antes = null;
      const insistio = {};
      const libre = () => tPant > hablando.hasta + 0.3;
      // v0.10 (O10-29, O10-30): botones sin ícono, que entran desde escala 0. Con la mano sobre uno, la placa de arriba
      // explica qué significa; si la deja ahí, insiste el otro personaje (una vez cada uno)
      const elige = await elegirBoton([{ id: 'romper', texto: 'ROMPER' }, { id: 'arreglar', texto: 'ARREGLAR' }], {
        sostener: E.sostener, plazo: E.plazo,
        alTick: (t, sobre, acc) => {
          if (sobre !== antes) { antes = sobre; pantalla.indicador(sobre ? { encabezado: sobre.toUpperCase(), icono: '', texto: E.explica[sobre] } : null); }
          if (sobre && !insistio[sobre] && acc > (E.insiste ?? 1.2) && libre()) { insistio[sobre] = true; decir(sobre === 'arreglar' ? 'T07-insiste' : 'R07-insiste'); }
          if (!dale && t > E.dale && libre()) { dale = true; decir('T07-dale'); }
          if (!ni && t > E.nisete && libre()) { ni = true; decir('R07-nisete'); }
        },
      });
      pantalla.indicador(null);
      datos.eleccion = elige === 'romper' ? 'libre' : elige ? 'richie' : 'richie (no eligió)';
      anotar(`ELECCIÓN: ${datos.eleccion}`);
      if (!elige) await hablar('R07-nadie');
      return elige === 'romper' ? 'A' : 'B1';
    },

    // ---------------- 8 FINAL LIBRE (v0.7): cada golpe tuyo (la palma hacia la pantalla) raja más el vidrio; ella pega
    // del otro lado a la vez. Al tercero estalla: ella da las gracias, sale del espejo y se lleva a Richie puesto.
    async A() {
      pantalla.telon(true, 0.01); cuerpo.mostrar(true); sombra.mostrar(false); pantalla.medidor(null);
      if (escena !== 'trabajo') ponerEscena('trabajo', 0.6);
      if (pantalla.vidrio() < 1 || pantalla.vidrio() > 3) pantalla.grietas(1);
      const L = guion.libre;
      todoDeElla(0.3); cuerpo.seguir(0.6); caraForzada = { ojos: 'feliz' };
      const LISTA = { brazo: [0.12, 0.05, 1], ante: [-0.1, 0.6, 0.8] }; // la mano de ella lista contra el vidrio
      cuerpo.posar({ raiz: { x: 0, y: -0.03, z: 0.22, giro: 0 }, torso: { pitch: 10, yaw: 0, roll: 0 }, cabeza: R.cabeza, brazoDer: R.brazoDer, brazoIzq: LISTA }, 0.6, 'anticipa');
      let nivel = pantalla.vidrio();
      const rajar = async quien => {
        nivel++; datos.golpes += quien === 'persona' ? 1 : 0;
        cuerpo.posar({ brazoIzq: { ante: [-0.15, 0.3, 1] } }, 0.08, 'golpe');
        if (nivel > L.golpes) {
          // R01-17: el golpe final es el suyo del 3:37 (Blender, cuadros 6490–6545): la derecha lo termina de romper
          // (6504) y sigue de largo con la cabeza, la izquierda y el cuerpo, como si ya lo atravesara
          if (C?.listo()) { C.ir(6490, 6545, null, { mezcla: 0.15 }); await hasta(() => C.cuadroActual() >= 6504, 1); }
          pantalla.estallar(); audio.fx('estalla'); pantalla.golpe(quien === 'persona' && S.mano.ok ? S.mano : null, { fuerte: 1.4 });
          // desde acá el marco se pinta en el fondo (detrás de ella), para que después pueda cruzarlo y salir del espejo.
          // Se cambia justo en el destello, que tapa el salto.
          esc.frente(pantalla.marcoAtras(true));
        }
        else { pantalla.grietas(Math.min(3, nivel)); audio.fx(nivel >= 2 ? 'cede' : 'vidrio'); // v0.12: la rotura avanza = 05_vidrio_cede
          pantalla.golpe(quien === 'persona' && S.mano.ok ? S.mano : null); }
        anotar(`golpe al vidrio (${quien}): ${nivel > L.golpes ? 'ESTALLA' : 'nivel ' + nivel}`);
        await esperar(0.2);
        if (nivel <= L.golpes) cuerpo.posar({ brazoIzq: LISTA }, 0.25);
      };
      if (golpeElegido) { golpeElegido = false; await rajar('persona'); }
      pantalla.indicador({ encabezado: 'Tiesme pide', icono: '✋', texto: L.cartel });
      let n = 0;
      while (nivel <= L.golpes) {
        const g0 = S.golpe.n;
        const pego = await hasta(() => S.golpe.n > g0, L.plazo);
        await rajar(pego ? 'persona' : 'ella sola');
        if (nivel <= L.golpes) { decir(n++ % 2 ? 'T0A-otra' : 'R0A-para'); await esperar(0.7); }
      }
      // estalló: vuelve la luz tibia (la lamparita), ella respira
      pantalla.indicador(null);
      ponerEscena('funcion', 1.8, 'libre');
      caraForzada = { ojos: 'sorpresa', cejas: 'up' };
      if (C?.activo()) { await hasta(() => C.cuadroActual() >= 6544, 2); C.soltar(0.8); } // R01-17: termina su golpe y vuelve
      // (da un paso atrás por el estallido: queda entera dentro del marco, que ahora está detrás de ella)
      await esperar(cuerpo.posar({ raiz: { x: 0, y: 0, z: -0.14, giro: 0 }, torso: R.torso, cabeza: R.cabeza, brazoIzq: R.brazoIzq, brazoDer: R.brazoDer }, 1.1));
      await esperar(0.7);
      caraForzada = { ojos: 'feliz', boca: 'feliz' };
      await hablar('T0A-gracias', { pausa: 0.5 });
      // (guion v1: en el camino se saca a Richie de la cabeza y lo revolea; eso lo anima Agustín)
      // SALE DEL PROPIO ESPEJO (pedido de Agustín, 23/11: "que salga del propio espejo y escape, en vez de irse por
      // detrás"): se acerca al marco y apoya las manos en los bordes, lo cruza hacia vos (queda por delante del marco y
      // cada vez más grande) y se va pasando al lado de la cámara, por el lado de la puerta. Provisorio, por programa.
      cuerpo.seguir(0);
      if (C?.listo() && C.empezar(6486, { entrada: 0.5 })) {
        // R01-17: ATRAVIESA con el impulso de su golpe del 3:37 (cuadros 6486–6545, un poco más lento): se inclina, la
        // derecha va adelante, la cabeza la sigue y empuja con todo el cuerpo, mientras avanza hacia vos
        C.hasta(6545, 2.3);
        // (avanza menos que antes: su golpe ya inclina la cadera y la cabeza hacia vos; con 0.52 se metía en la cámara)
        cuerpo.posar({ raiz: { z: 0.08, y: -0.02 } }, 1.0, 'suave');
        await esperar(0.9); audio.fx('hilo', { vol: 0.5 });
        await esperar(cuerpo.posar({ raiz: { z: 0.3, y: -0.12 } }, 1.4, 'anticipa'));
        cuerpo.posar({ torso: { pitch: 18, yaw: 0, roll: 0 }, cabeza: { pitch: -14, yaw: 0, roll: 0 }, brazoIzq: R.brazoIzq, brazoDer: R.brazoDer }, 0.01);
        C.soltar(0.6); await esperar(0.6);
      } else {
      const BORDE = { brazo: [0.8, 0.2, 0.6], ante: [0.6, 0.5, 0.7] }; // las manos en los bordes del marco
      await esperar(cuerpo.posar({ raiz: { z: 0.2, y: -0.04 }, torso: { pitch: 10, yaw: 0, roll: 0 }, brazoIzq: BORDE, brazoDer: BORDE }, 1.0, 'suave'));
      audio.fx('hilo', { vol: 0.5 });
      await esperar(cuerpo.posar({ raiz: { z: 0.36, y: -0.09 }, torso: { pitch: 15, yaw: 0, roll: 0 } }, 0.7, 'anticipa'));
      await esperar(cuerpo.posar({ raiz: { z: 0.52, y: -0.2 }, torso: { pitch: 18, yaw: 0, roll: 0 }, cabeza: { pitch: -14, yaw: 0, roll: 0 }, brazoIzq: R.brazoIzq, brazoDer: R.brazoDer }, 0.9, 'suave'));
      }
      await esperar(0.35); // ya está de este lado: te mira un momento, muy cerca
      cuerpo.posar({ cabeza: { pitch: -8, yaw: -lado * 14, roll: 0 }, torso: { pitch: 10, yaw: 0, roll: lado * 6 } }, 0.6);
      await esperar(cuerpo.posar({ raiz: { x: lado * 0.4, y: -0.3, z: 0.66, giro: lado * 16 } }, 0.7, 'suave'));
      decir('R0A-grito');
      await esperar(cuerpo.posar({ raiz: { x: lado * 1.7, y: -0.35, z: 0.8, giro: lado * 40 } }, 0.8, 'golpe'));
      cuerpo.mostrar(false);
      await esperar(1.0);
      await esperar(1.5);
      return 'fin';
    },

    // ---------------- 9 FINAL DE RICHIE (v0.7): pasarle la mano a cada grieta la cierra (en dorado) y a ella le saca algo:
    // primero los brazos, después el cuerpo, al final la cara. Vuelve a ser muñeca. Para demostrarlo, "las cajas": trabar
    // dos cuadrados que suben y bajan, metiendo la mano en su caja en el momento justo (más abajo). Antes (hasta el 23/11) era "el interruptor".
    async B1() {
      pantalla.telon(true, 0.01); cuerpo.mostrar(true); sombra.mostrar(false); pantalla.medidor(null);
      if (escena !== 'trabajo') ponerEscena('trabajo', 0.6);
      if (pantalla.vidrio() !== 1) pantalla.grietas(1);
      const C = guion.control;
      todoDeElla(0.3); cuerpo.seguir(0.6); caraForzada = { ojos: 'preocupacion' };
      cuerpo.posar(POSTURA, 0.6);
      await hablar('R0B-explica');
      pantalla.indicador({ encabezado: '¡ARREGLÁ EL ESPEJO!', icono: '🤚', texto: C.cartel }); // v0.10: arriba la acción
      const PIERDE = [['brazoIzq', 'brazoDer', 'manoIzq', 'manoDer'], ['cara'], ['torso', 'cabeza']]; // v0.9: brazo, cara, voz (guion v1)
      for (let n = 0; n < PIERDE.length; n++) {
        let acc = 0, cual = null;
        const sola = !(await hasta(() => {
          // v0.10 (O10-31): las grietas van en orden, en puntos bien separados (antes, la más cercana a la mano: el
          // círculo saltaba de una a otra)
          const mej = pantalla.puntosGrieta().find(p => p.actual), dm = lejosDe(mej);
          if (cual?.i !== mej.i) { cual = mej; acc = 0; }
          const enG = pantalla.sobreR(dm, C.radio); pantalla.puntero(S.mano.x, S.mano.y, S.mano.ok, enG); // v0.11 (R01-03)
          acc = enG ? acc + dtUlt : Math.max(0, acc - dtUlt * 0.6);
          pantalla.anillo({ x: mej.x, y: mej.y, icono: '🤚', k: acc / C.pasar });
          if (acc >= C.pasar) pantalla.pulso(); // v0.11 (R01-03)
          return acc >= C.pasar;
        }, C.plazo));
        cual = cual || pantalla.puntosGrieta().find(p => !p.reparada);
        if (sola) { anotar('no la repara: la cierra Richie'); decir('R-nada'); }
        else datos.reparadas++;
        pantalla.anillo({ x: cual.x, y: cual.y, icono: '🤚', k: 1 });
        pantalla.reparar(cual.i); audio.fx('reparar' + Math.min(3, n + 1)); // v0.12: 07–09, una por grieta, en orden
        cuerpo.dial(PIERDE[n], LIMPIO, 0.9);
        if (n === 2) cuerpo.seguir(0);
        if (n === 1) caraForzada = null;
        anotar(`grieta ${n + 1} cerrada: tiesme pierde ${PIERDE[n].join(', ')}`);
        await esperar(0.6);
        pantalla.anillo(null);
        // algo de ella intenta moverse solo y vuelve de golpe a lo que hace la persona (provisorio: lo anima Agustín)
        if (n === 0) {
          cuerpo.dial(['brazoDer'], { propio: 1 }, 0.15);
          await esperar(cuerpo.posar({ brazoDer: { brazo: [0.5, 0.6, 0.4], ante: [0.3, 0.95, 0.2] } }, 0.7, 'sale'));
          cuerpo.dial(['brazoDer'], LIMPIO, 0.06); audio.fx('toc', { vol: 0.4 }); await esperar(0.5);
          await hablar('T0B-brazo'); await hablar('R0B-unamenos');
          await hablar('R0B-sigue'); // v0.10 (O10-32): Richie te habla a vos, manipulando
        } else if (n === 1) {
          cuerpo.dial('cara', { propio: 1 }, 0.05); caraForzada = { ojos: 'preocupacion', cejas: 'up' }; await esperar(0.9);
          cuerpo.dial('cara', LIMPIO, 0.05); caraForzada = null; audio.fx('toc', { vol: 0.4 }); await esperar(0.5);
          await hablar('T0B-cara'); await hablar('R0B-yacasi');
        } else {
          // v0.11 (planilla D): si la voz viene grabada, el corte ya está en el archivo: no se corta acá
          const d = decir('T0B-voz'), grabada = v11('sonidos') && audio.tieneVoz(`T0B-voz-${(ultimaDicha?.i ?? 0) + 1}`); await esperar(grabada ? d : Math.min(d * 0.7, 1.2));
          audio.callar(); pantalla.sinVineta(); bocaMuda = true; anotar('a tiesme se le corta la voz');
          await esperar(1.6); bocaMuda = false;
        }
      }
      pantalla.indicador(null); pantalla.puntero(0, 0, false);
      pantalla.grietas(0);
      copiarTodo(0.6);
      ponerEscena('funcion', 1.4, 'control');
      await esperar(C.espejo); // un momento: otra vez te copia, como al principio
      await hablar('R0B-bien');
      // v0.10 (O10-33): pausa incómoda entre "caja de mudanza" y "me pongo emocional"
      await hablar('R0B-mudanza', { pausa: guion.pausaMudanza ?? 1.8 });
      await hablar('R0B-emocional', { pausa: 0.5 });
      return 'B2';
    },

    // ---------------- B2 · ATRAPÁ LAS CAJAS (el juego de la v0.7, elegido por Agustín para el guion v1)
    async B2() {
      pantalla.telon(true, 0.01); cuerpo.mostrar(true); sombra.mostrar(false); pantalla.medidor(null); pantalla.grietas(0);
      if (escena !== 'funcion') ponerEscena('funcion', 0.6, 'control');
      const C = guion.control; let nAgarre = 0;

      // LAS CAJAS (pedido de Agustín, 23/11; reemplazó al interruptor). Segunda versión, del mismo día: "los cuadrados
      // van subiendo y bajando y el usuario tiene que poner la mano justo cuando está dentro del cuadrado y mantenerla
      // 2-3 segundos, algo así como el minijuego de penales de Bully" (un juego de acertar el momento; la primera versión
      // era llevar cada cuadrado a su caja con la mano). Hay una caja fija a cada lado de ella y, por cada una, un
      // cuadrado que sube y baja pasando por la caja. Cuando el cuadrado está dentro de la caja (la caja se ilumina),
      // hay que METER la mano en la caja: si es justo, el cuadrado queda agarrado y hay que sostener la mano
      // C.sostener segundos (la caja se va llenando) para trabarlo. Si la mano entra a destiempo, la caja marca el error
      // y hay que sacarla y volver a probar; si se saca antes de tiempo, el cuadrado se suelta. Cada cuadrado trabado le
      // traba a ella el brazo de ese lado y la endereza. Si pasa C.plazoPieza sin trabar ninguno, lo traba Richie.
      todoDeElla(0.4); caraForzada = { ojos: 'base' }; cuerpo.seguir(0); cuerpo.vida(0);
      const FLOJA = { raiz: R.raiz, torso: { pitch: 12, yaw: 0, roll: 0 }, cabeza: { pitch: 22, yaw: 0, roll: 9 }, brazoIzq: R.brazoIzq, brazoDer: R.brazoDer };
      const RIGIDO = { brazo: [0.42, -0.9, 0.02], ante: [0.42, -0.9, 0.02] }; // el brazo derecho y apenas separado, de muñeca
      const BRAZO_DE = ['brazoDer', 'brazoIzq']; // la caja de la izquierda de la pantalla le traba su brazo derecho (el que se ve de ese lado)
      await esperar(cuerpo.posar(FLOJA, 0.8));
      const [r0, r1] = C.recorrido;
      const J = {
        riel: C.recorrido,
        cajas: C.cajas.map(([x, y]) => ({ x, y, k: 0, llena: false, dentro: false, falla: 0 })),
        // u = por dónde va de su ida y vuelta (0 arriba, 0,5 abajo, 1 arriba otra vez); arrancan desfasados
        piezas: C.cajas.map(([x], i) => ({ x, y: r0, u: i * 0.37, k: 0, agarrada: false, encajada: false })),
      };
      let puestas = 0, tC = 0, tAviso = -9, tPlazo = 0;
      const manoEn = [false, false], sost = [0, 0], fuera = [0, 0], afuera = [0, 0]; // fuera = segundos sin la mano; afuera = segundos con el cuadrado fuera de la caja
      const trabar = (i, quien) => {
        const c = J.cajas[i], p = J.piezas[i];
        Object.assign(p, { x: c.x, y: c.y, k: 0, agarrada: false, encajada: true }); Object.assign(c, { llena: true, dentro: false, k: 0 }); puestas++; tPlazo = 0;
        if (quien === 'persona') datos.piezas++;
        audio.fx('encastre'); audio.fx('aplausos', { vol: 0.5, max: 3 }) /* v0.12: 33_cuadrado_captura_encastre */; pantalla.temblor(0.12, 6); // v0.10 (O10-21)
        const lado2 = i === 0 ? -1 : 1, todo = puestas >= J.piezas.length;
        cuerpo.posar({ [BRAZO_DE[i]]: RIGIDO, torso: todo ? R.torso : { pitch: 6, yaw: 0, roll: lado2 * 4 }, cabeza: todo ? R.cabeza : { pitch: 11, yaw: 0, roll: lado2 * 6 } }, 0.28, 'sale');
        anotar(`cuadrado trabado en la caja ${i === 0 ? 'izquierda' : 'derecha'} (${quien}): se le traba ${BRAZO_DE[i]}`);
        if (!todo && libre()) decir('R0C-otra');
      };
      pantalla.cajas(J);
      // v0.10 (O10-34): arriba la acción ("ATRAPÁ LA CAJA"; el "Richie dice" ya pasó) y abajo las indicaciones. Richie
      // habla solo si no está hablando ya y cada tanto (antes se pisaban las frases y sonaba todo el tiempo)
      const libre = () => tPant > hablando.hasta + 0.4 && tC - tAviso > 4;
      pantalla.indicador({ encabezado: '¡ATRAPÁ LA CAJA!', icono: '▢', texto: C.cartelCajas });
      decir('R0C-explica');
      await hasta(() => {
        tC += dtUlt; tPlazo += dtUlt;
        pantalla.puntero(S.mano.x, S.mano.y, S.mano.ok, J.cajas.some((c, i) => !J.piezas[i].encajada && pantalla.sobreR(lejosDe(c), C.radioCaja))); // v0.11 (R01-03)
        const per = C.periodo[Math.min(puestas, C.periodo.length - 1)]; // con uno trabado, el otro va más rápido
        J.piezas.forEach((p, i) => {
          const c = J.cajas[i];
          if (p.encajada) return;
          const en = lejosDe(c) < C.radioCaja;
          c.falla = Math.max(0, c.falla - dtUlt);
          if (!p.agarrada) {
            p.u = (p.u + dtUlt / per) % 1;
            p.y = r0 + (r1 - r0) * (p.u < 0.5 ? p.u * 2 : 2 - p.u * 2);
            c.dentro = Math.abs(p.y - c.y) < C.dentro;
            if (en && !manoEn[i]) { // la mano acaba de entrar a la caja: ¿justo?
              if (c.dentro) { Object.assign(p, { agarrada: true, f: 0, tira: Math.random() < 0.5 ? -1 : 1, tGiro: 0.5 }); sost[i] = 0; fuera[i] = 0; afuera[i] = 0; audio.fx('tic'); if (libre()) { tAviso = tC; decir(nAgarre++ ? 'R0C-eso' : 'R0C-aguanta'); } }
              else { c.falla = 0.4; audio.fx('mal', { vol: 0.4 }); if (libre()) { tAviso = tC; decir('R0C-sefue'); } }
            }
          } else {
            // agarrado, pero con "vida" propia (pedido de Agustín, 23/11: "por más que uno lo esté poniendo bien, los
            // cuadrados deben seguir queriendo ir para arriba o abajo, y con la mano tengo que seguir moviéndolos dentro
            // del cuadrado grande para que no se escapen"). El cuadrado sigue a la mano (de arriba abajo) MÁS un tirón
            // propio, para arriba o para abajo, que cada tanto cambia de sentido: hay que ir corrigiendo con la mano.
            // La caja se llena solo mientras el cuadrado está adentro; afuera se va vaciando, y si queda afuera más de
            // V.escapa segundos (o se pierde la mano) se escapa: vuelve a subir y bajar y hay que atraparlo otra vez.
            const V = C.vida, m = S.mano, conMano = m.ok && Math.abs(m.x - c.x) < V.alcance;
            fuera[i] = conMano ? 0 : fuera[i] + dtUlt;
            if ((p.tGiro -= dtUlt) <= 0) { p.tira = (p.tira > 0 ? -1 : 1) * (0.75 + Math.random() * 0.5); p.tGiro = V.cambio[0] + Math.random() * (V.cambio[1] - V.cambio[0]); }
            p.f += (p.tira - p.f) * Math.min(1, dtUlt * 5); // el tirón cambia de a poco, no de golpe
            const quiere = (conMano ? m.y : p.y) + p.f * V.tiron;
            p.y = clamp(p.y + (quiere - p.y) * Math.min(1, dtUlt * 8), r0, r1);
            p.x = c.x + 0.006 * Math.sin(tC * 43 + i); // tiembla: está vivo
            const adentro = Math.abs(p.y - c.y) < V.dentro;
            c.dentro = adentro;
            if (adentro) { sost[i] += dtUlt; afuera[i] = 0; } else { afuera[i] += dtUlt; sost[i] = Math.max(0, sost[i] - dtUlt * 0.6); }
            c.k = clamp(sost[i] / C.sostener);
            if (sost[i] >= C.sostener) trabar(i, 'persona');
            else if (afuera[i] > V.escapa || fuera[i] > 0.5) { // se escapó
              p.agarrada = false; sost[i] = 0; p.x = c.x; p.u = clamp((p.y - r0) / (r1 - r0)) / 2;
              audio.fx('mal', { vol: 0.35 }); c.falla = 0.4; anotar('se le escapó el cuadrado');
              if (libre()) { tAviso = tC; decir('R0C-sefue'); }
            }
          }
          if (!p.agarrada && !p.encajada) c.k = 0;
          manoEn[i] = en;
        });
        if (tPlazo > C.plazoPieza) { // no traba ninguno: lo traba Richie
          const i = J.piezas.findIndex(p => !p.encajada);
          anotar('no traba el cuadrado: lo traba Richie'); decir('R-nada');
          trabar(i, 'richie');
        }
        pantalla.cajas(J);
        return puestas >= J.piezas.length;
      });
      pantalla.puntero(0, 0, false); pantalla.indicador(null);
      await esperar(0.7);
      await hablar('R0C-iuju', { pausa: 0.1 });
      await hablar('R0C-todo', { pausa: 0.4 });
      return 'B3';
    },

    // ---------------- B3 · CAJITA FELIZ TIESME (cortar lo que vuela; al final, una caja mucho más grande)
    async B3() {
      pantalla.telon(true, 0.01); cuerpo.mostrar(true); sombra.mostrar(false); pantalla.medidor(null); pantalla.grietas(0);
      if (escena !== 'funcion') ponerEscena('funcion', 0.6, 'control');

      // CORTAR (pedido por Agustín el 23/11: "mejor que sea un juego tipo Fruit Ninja"; un rato antes había elegido
      // "esquivar", que se sacó). Es un juego del género de cortar lo que vuela, hecho con lo de acá: desde abajo saltan
      // cuadrados dorados, dentro del espejo, y se cortan pasándoles la mano rápido. El filo son LAS MANOS DE ELLA en la
      // pantalla (te copia, así que son las tuyas): cada mano deja una estela cuando va rápido. Salen por tandas, cada
      // vez más juntas y de a más; el que se cae sin cortar no resta nada. Al final sube uno grande, que hay que cortar
      // varias veces; cuando revienta es el festejo y la sábana cae de golpe. Agustín quiere que este cierre sea
      // divertido y "termine bien arriba, así se quedan con ganas".
      pantalla.cajas(null);
      const E = guion.cortar;
      copiarTodo(0.5); cuerpo.vida(1); cuerpo.seguir(0);
      cuerpo.posar({ torso: R.torso, cabeza: R.cabeza, brazoIzq: R.brazoIzq, brazoDer: R.brazoDer }, 0.5);
      audio.ponerMusica('arriba');
      await hablar('R0D-presenta', { pausa: 0.1 });
      pantalla.indicador({ encabezado: '¡PARTÍ LAS CAJAS!', icono: '⟋', texto: E.cartel }); // v0.10: arriba la acción
      // forzar = { manos: [{ x, y }, { x, y }] }: para probar sin persona (lo usa el guion de las grabaciones); normalmente null
      const Z = { lista: [], cortados: 0, perdidos: 0, total: E.oleadas.reduce((a, b) => a + b, 0), forzar: null };
      window.__cabina.cortar = Z;
      const MANOS = ['manoIzq', 'manoDer'], filo = MANOS.map(() => ({ p: null, vel: 0, rastro: [] }));
      let tJ = 0;
      // las manos: dónde están y si van lo bastante rápido para cortar. Devuelve los tramos que cortan en este cuadro.
      const manos = () => {
        const cortes = [];
        MANOS.forEach((m, i) => {
          const f = filo[i], p = Z.forzar ? Z.forzar.manos[i] : cuerpo.enPantalla(m);
          if (!p) { f.p = null; f.vel = 0; f.rastro.length = 0; return; }
          if (!(dtUlt > 0)) return;
          if (f.p) {
            const d = Math.hypot(p.x - f.p.x, (p.y - f.p.y) * 16 / 9);
            f.vel = d / dtUlt;
            if (f.vel > E.filo && d < 0.5) cortes.push([f.p, { x: p.x, y: p.y }]);
          }
          f.p = { x: p.x, y: p.y };
          f.rastro.push({ x: p.x, y: p.y, t: tJ, v: f.vel });
          while (f.rastro.length && tJ - f.rastro[0].t > 0.2) f.rastro.shift();
        });
        return cortes;
      };
      // ¿el tramo a→b pasa por el cuadrado o? (distancia del centro al tramo, en anchos de pantalla)
      const pasaPor = (o, a, b) => {
        const ax = a.x, ay = a.y * 16 / 9, dx = b.x - ax, dy = b.y * 16 / 9 - ay, px = o.x - ax, py = o.y * 16 / 9 - ay;
        const k = clamp((px * dx + py * dy) / (dx * dx + dy * dy || 1));
        return Math.hypot(px - dx * k, py - dy * k) < o.tam / 2 + E.margen;
      };
      // dos mitades que se separan del corte y caen
      const partir = (o, a, b, tam = o.tam) => {
        const ang = Math.atan2((b.y - a.y) * 16 / 9, b.x - a.x), nx = -Math.sin(ang), ny = Math.cos(ang);
        // v0.12 (pedido 05/12 06:55, punto 6): lo que vuela es la Cajita Feliz de Richie (cabina/img/cajita_feliz.png) y se
        // parte A LA MITAD: las dos mitades de la imagen arrancan juntas (la caja entera) con el corte a lo largo del tajo
        // de la mano y se separan. (Antes: dos rectángulos corridos del centro.)
        const caj = guion.cortar?.cajita !== false;
        for (const s of [-1, 1]) Z.lista.push(caj
          ? { tipo: 'mitad', estado: s < 0 ? 'mitad der' : 'mitad izq', x: o.x, y: o.y, vx: (o.vx || 0) + nx * s * 0.45, vy: (o.vy || 0) * 0.4 + ny * s * 0.25 - 0.2,
            tam, rot: ang * 180 / Math.PI - 90, vr: s * 160, t: 0.95, op: 1 }
          : { tipo: 'mitad', estado: 'mitad', x: o.x + nx * s * tam * 0.24, y: o.y + ny * s * tam * 0.24 * 9 / 16, vx: (o.vx || 0) + nx * s * 0.5,
          vy: (o.vy || 0) * 0.4 + ny * s * 0.28 - 0.2, tam, rot: ang * 180 / Math.PI, vr: s * 220, t: 0.85, op: 1 });
        audio.fx('corte'); Z.cortados++; if (Z.cortados % 3 === 0 && tPant > hablando.hasta + 0.3) decir('R0D-festeja');
      };
      const lanzar = () => {
        const x = 0.2 + Math.random() * 0.6;
        Z.lista.push({ tipo: 'entero', estado: '', x, y: 1.08, vx: (0.5 - x) * (0.25 + Math.random() * 0.35), vy: -(E.impulso[0] + Math.random() * (E.impulso[1] - E.impulso[0])),
          tam: E.tam, rot: Math.random() * 360, vr: (Math.random() * 2 - 1) * 260, op: 1 });
      };
      // un cuadro del juego: todo se mueve, se corta lo que crucen las manos y se dibuja
      const cuadroJuego = () => {
        tJ += dtUlt;
        const cortes = manos();
        for (const o of [...Z.lista]) {
          if (o.tipo === 'grande') continue;
          o.vy += E.gravedad * dtUlt; o.x += o.vx * dtUlt; o.y += o.vy * dtUlt; o.rot += o.vr * dtUlt;
          if (o.tipo === 'mitad') { o.t -= dtUlt; o.op = clamp(o.t / 0.35); if (o.t <= 0) o.fuera = true; continue; }
          const c = cortes.find(([a, b]) => pasaPor(o, a, b));
          if (c) { partir(o, c[0], c[1]); o.fuera = true; } else if (o.y > 1.12 && o.vy > 0) { o.fuera = true; Z.perdidos++; }
        }
        Z.lista = Z.lista.filter(o => !o.fuera);
        return cortes;
      };
      const dibujar = () => {
        pantalla.volando(Z.lista); pantalla.estela(filo.map(f => f.rastro));
        pantalla.medidor(clamp(Z.cortados / (Z.total + E.grande.cortes)), `cortaste ${Z.cortados}`);
      };
      // las tandas
      let tanda = 0, prox = 0.7;
      await hasta(() => {
        cuadroJuego();
        if (tanda < E.oleadas.length && tJ >= prox) {
          for (let k = 0; k < E.oleadas[tanda]; k++) lanzar();
          audio.fx('tic', { vol: 0.7 }); tanda++;
          prox = tJ + E.intervalo[0] + (E.intervalo[1] - E.intervalo[0]) * tanda / E.oleadas.length;
        }
        dibujar();
        return tanda >= E.oleadas.length && !Z.lista.some(o => o.tipo === 'entero');
      }, E.tope);
      // el grande: sube al medio y hay que cortarlo varias veces (si nadie lo corta, se va rompiendo solo)
      decir('R0D-grande');
      const g = { tipo: 'grande', estado: 'grande', x: 0.5, y: 1.25, tam: E.grande.tam, rot: 0, vr: 28, vida: E.grande.cortes, golpe: 0, op: 1 };
      Z.lista.push(g);
      let tG = 0, ultimo = 0;
      await hasta(() => {
        const cortes = cuadroJuego();
        tG += dtUlt;
        g.y += (0.4 + 0.015 * Math.sin(tG * 3) - g.y) * Math.min(1, dtUlt * 3.2); g.rot += g.vr * dtUlt; g.golpe = Math.max(0, g.golpe - dtUlt * 4);
        let c = tG - ultimo > 0.22 ? cortes.find(([a, b]) => pasaPor(g, a, b)) : null;
        if (!c && tG > E.grande.plazo && tG - ultimo > 1.1) c = [{ x: g.x - 0.2, y: g.y - 0.08 }, { x: g.x + 0.2, y: g.y + 0.08 }]; // nadie lo corta: se rompe solo
        if (c) {
          ultimo = tG; g.vida--; g.golpe = 1; g.vr = -g.vr * 1.25; g.tam *= 0.93; pantalla.temblor(0.1, 7);
          partir({ x: g.x, y: g.y, vx: 0, vy: -0.3 }, c[0], c[1], E.tam * 0.8);
        }
        dibujar();
        return g.vida <= 0;
      }, E.grande.plazo + E.grande.cortes * 1.4 + 3);
      datos.cortados = Z.cortados;
      anotar(`cortar: ${Z.cortados} cortes (${Z.perdidos} se cayeron sin cortar)`);
      // el cierre, bien arriba: el grande revienta, festejo, y la sábana cae de golpe encima
      pantalla.volando([]); pantalla.estela(null); pantalla.indicador(null);
      pantalla.medidor(1, `¡cortaste ${Z.cortados}!`);
      pantalla.festejo(); audio.fx('premio'); audio.fx('festejo'); // v0.12: 21_final_premio_selfie + 24_festejo_fondo (antes el estallido del vidrio)
      audio.fx('aplausos', { vol: 0.8 }); pantalla.temblor(0.25, 9);
      pantalla.cartel('¡TE GANASTE UNA SELFIE CON RICHIE Y TIESME!', { brilla: true });
      await hablar('R0D-premio', { pausa: 0.3 });
      return 'B4';
    },

    // ---------------- B4 · PREMIO Y DESPEDIDA: se apaga el tracking, los dos posan para la selfie (QR y @) y se pelean.
    async B4() {
      pantalla.telon(true, 0.01); cuerpo.mostrar(true); sombra.mostrar(false); pantalla.medidor(null); pantalla.indicador(null);
      if (escena !== 'funcion') ponerEscena('funcion', 0.6, 'control');
      const F = guion.selfie, t0 = reloj;
      todoDeElla(0.5); cuerpo.dial('cara', { propio: 1 }, 0.1); cuerpo.seguir(0);
      caraForzada = { ojos: 'feliz', boca: 'feliz' };
      // pose de foto (provisoria, por programa: la anima Agustín)
      cuerpo.posar({ ...POSTURA, cabeza: { pitch: -4, yaw: 0, roll: 12 }, brazoDer: { brazo: [0.6, 0.3, 0.35], ante: [0.05, 1, 0.15] } }, 0.8, 'sale');
      pantalla.selfie({ texto: F.texto, arroba: F.arroba, qr: F.qr });
      await hablar('R0E-selfie', { pausa: 0.2 });
      pantalla.selfie({ texto: F.texto, arroba: F.arroba, qr: F.qr, conQR: true }); audio.ponerMusica('selfie', { vol: 0.55 }); // v0.12: 36_selfie_motivo_menu_loop, entra bajo con el QR y sale con la cortina // v0.10 (O10-36): el QR, después de la frase
      await esperar(0.4);
      await hablar('T0E-broma', { pausa: 0.5 });
      caraForzada = { ojos: 'sospecha', cejas: 'down', boca: 'feliz' };
      await charla('R0E-callate', 'T0E-callatevos', 'R0E-noempecemos');
      caraForzada = { ojos: 'feliz', boca: 'feliz' };
      await esperar(Math.max(1, F.dura - (reloj - t0)));
      pantalla.selfie(null); pantalla.cartel(guion.cartel);
      return 'fin';
    },


    // ---------------- FIN: se cierra el telón y ahí termina. Recién cuando la persona se va vuelve la Espera.
    // v0.7 (23/11, Agustín: "se debe cerrar el telón y ahí termina, no debe volver tiesme"): antes esperaba 10 s y, si
    // la persona seguía parada, volvía a la Espera, que arrancaba otra partida enseguida (se abría el telón y volvía
    // tiesme). Ahora queda cerrado todo el tiempo que la persona siga ahí. Para empezar de nuevo con la misma persona:
    // tecla 1.
    async fin() {
      // (cierreSeg: lo que tarda en cerrarse la sábana; el juego de cortar la hace caer de golpe)
      const seg = cierreSeg; cierreSeg = 1.6;
      pantalla.limpiar(); audio.fx('cortinaCierra'); pantalla.telon(false, seg); // v0.12: 02_cortina_cierra
       audio.pararMusica(Math.max(1.5, seg + 1.2)); audio.pararAmbiente(Math.max(1.5, seg + 1.2));
      await esperar(seg + 0.3);
      cuerpo.mostrar(false); sombra.mostrar(false);
      await hasta(() => ausente > (guion.casos.salidaA ?? 2.5));
      return 'espera';
    },
  };

  // ================================================================ ausencias (la persona sale de cuadro)
  // Se pausa la escena y se conserva el avance. Antes de la revelación comenta solo Richie; después, los dos.
  // Al volver se interrumpe el comentario, le dicen algo y recién después se retoma (volviendo: la escena sigue
  // frenada mientras tanto; antes la escena seguía enseguida y las frases se pisaban).
  let vino = false; // vino = la persona ya llegó a su lugar en esta partida
  // v0.2.1: si se fue mientras sonaba una frase de la escena, al volver (después del comentario de la vuelta) se repite
  // entera; antes se cortaba y la escena seguía con la siguiente (Agustín no llegó a leer la viñeta).
  const aus = { avisado: false, variante: 0, token: 0, volviendo: false, cortada: null };
  function vigilarCasos() {
    if (!ACTIVOS.has(paso) || pausado || !vino) return;
    const c = guion.casos, antes = ANTES.has(paso);
    if (!S.presente && !aus.avisado && ausente > (antes ? c.volveA : c.seFueA)) {
      aus.avisado = true; aus.volviendo = false; const tk = ++aus.token;
      // ¿estaba sonando una frase cuando se fue? (se fue hace "ausente" segundos)
      const salio = tPant - ausente;
      aus.cortada = ultimaDicha && ultimaDicha.hasta > salio + 0.3 ? ultimaDicha : null;
      audio.callar(); pantalla.sinVineta();
      anotar('se fue de cuadro: comentario' + (aus.cortada ? ` (cortó ${aus.cortada.codigo})` : ''));
      aus.variante = 1 - aus.variante;
      lanzar(async () => {
        const fila = ['R-teva']; // v0.9 (guion v1, comodines)
        for (const cod of fila) { if (tk !== aus.token || S.presente) return; await esperarP(decir(cod, { caso: true }) + 0.3); }
      });
    }
    if (S.presente && aus.avisado) {
      aus.avisado = false; aus.volviendo = true; const tk = ++aus.token;
      const rep = aus.cortada; aus.cortada = null;
      audio.callar(); pantalla.sinVineta();
      anotar('volvió');
      lanzar(async () => {
        const fila = [];
        try {
          for (const cod of fila) { if (tk !== aus.token) return; await esperarP(decir(cod, { caso: true }) + 0.3); }
          if (rep && tk === aus.token) {
            anotar(`repite la frase cortada (${rep.codigo})`);
            const d = decir(rep.codigo, { i: rep.i, roto: rep.roto, susurro: rep.susurro });
            if (ultimaDicha) Object.assign(ultimaDicha, { espera: rep.espera, pausa: rep.pausa });
            await esperarP(d + 0.15);
            // la escena esperaba lo que faltaba de la frase original: ya se dijo entera, sigue enseguida
            if (tk === aus.token && rep.espera && esperas.has(rep.espera)) rep.espera.hasta = Math.min(rep.espera.hasta, reloj + (rep.pausa ?? 0.25));
          }
        } finally { if (tk === aus.token) aus.volviendo = false; }
      });
    }
    if (ausente > c.reinicioA) { anotar('se fue: reinicio'); ir('fin'); }
  }

  // ================================================================ cara de tiesme (lo llama el motor)
  const faceHist = [];
  const muestra = (h, t) => { for (let i = h.length - 1; i >= 0; i--) if (h[i][0] <= t) return h[i][1]; return h[0]?.[1]; };
  const deCats = cats => (cats ? { faceBlendshapes: [{ categories: cats }] } : undefined);
  function sintetica(c, jaw = null) {
    if (!c.boca && !c.ojos && !c.cejas && jaw === null) return undefined;
    const v = {
      jawOpen: jaw ?? (c.boca === 'A' ? 0.7 : c.boca === 'E' ? 0.16 : 0), mouthPucker: c.boca === 'O' ? 0.8 : 0,
      mouthSmileLeft: c.boca === 'feliz' ? 0.95 : 0, mouthSmileRight: c.boca === 'feliz' ? 0.95 : 0,
      eyeBlinkLeft: c.ojos === 'cerrados' ? 0.95 : 0, eyeBlinkRight: c.ojos === 'cerrados' ? 0.95 : 0,
      browInnerUp: c.cejas === 'up' ? 0.95 : 0, browDownLeft: c.cejas === 'down' ? 0.9 : 0, browDownRight: c.cejas === 'down' ? 0.9 : 0,
    };
    return deCats(Object.entries(v).map(([categoryName, score]) => ({ categoryName, score })));
  }
  function cara(caraObj, faceNow, caraIn, now) {
    const t = performance.now() / 1000;
    if (faceNow) { faceHist.push([t, caraIn]); while (faceHist.length > 2 && t - faceHist[0][0] > 2.5) faceHist.shift(); }
    const P = cuerpo.P.cara;
    const hablaElla = bocaMuda || (hablando.quien === 'tiesme' && tPant < hablando.hasta);
    let entrada, usar = true;
    if (P.propio >= 0.5 || hablaElla) {
      let jaw = null;
      if (hablaElla) { const n = audio.listo() && !bocaMuda ? audio.nivel() : 0.5 + 0.5 * Math.sin(t * 22); jaw = n > 0.04 ? 0.3 + Math.min(1, n * 3) * 0.5 : 0; }
      entrada = sintetica(cuerpo.pose.cara, jaw) || sintetica({}, 0);
    } else if (P.retraso > 0.01) entrada = muestra(faceHist, t - P.retraso);
    else { entrada = caraIn; usar = faceNow; }
    // la cara "suya": ojos y cejas elegidos (la boca la mueve la voz)
    // v0.12 (punto 2, "no pestañea tanto"): con la cara elegida por la cabina los ojos quedaban fijos; ahora parpadea
    // cada 2–5 s (a veces doble), 0,13 s con los ojos cerrados. guion.gestosCara.parpadeo: false = como antes.
    if (t >= parpadeo.prox) { parpadeo.hasta = t + 0.13; parpadeo.doble = Math.random() < 0.2 ? t + 0.3 : 0; parpadeo.prox = t + 2 + Math.random() * 3; }
    const parpa = guion.gestosCara?.parpadeo !== false && !richieDuerme && caraForzada && !/cerrados/.test(caraForzada.ojos || '') &&
      (t < parpadeo.hasta || (parpadeo.doble && t > parpadeo.doble && t < parpadeo.doble + 0.12));
    caraObj.forzar?.(P.propio >= 0.5 && caraForzada ? { ojos: parpa ? 'ojoscerrados' : caraForzada.ojos, cejas: caraForzada.cejas || 'base', boca: hablaElla ? null : caraForzada.boca } : null);
    if (usar) caraObj.procesar(entrada, now);
  }

  // ================================================================ teclas de quien atiende
  function tecla(e) {
    audio.iniciar(); pantalla.sonidoAviso(false);
    if (e.target?.tagName === 'SELECT' || e.target?.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    const propias = {
      '0': () => ir('fin'), home: () => ir('fin'),
      arrowright: () => ir(ORDEN[ORDEN.indexOf(paso) + 1] || 'espera'),
      ' ': () => { pausado = !pausado; pantalla.verPausa(pausado); },
      d: () => pantalla.panel(),
      m: () => marcar(),
    };
    for (let n = 1; n <= 7; n++) propias[String(n)] = () => ir(String(n));
    Object.assign(propias, { '8': () => ir('A'), '9': () => ir('B1'), j: () => ir('B2'), k: () => ir('B3'), l: () => ir('B4') }); // v0.9: 8 = ruta A, 9 = B1, J/K/L = B2/B3/B4
    if (propias[k]) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) propias[k](); return; }
    if (!['f', 'h', 'v', 'c', 'g', 'o'].includes(k)) e.stopImmediatePropagation(); // (9/11: O gira la imagen, para la cámara en vertical)
  }
  addEventListener('keydown', tecla, true);
  addEventListener('pointerdown', () => { audio.iniciar(); pantalla.sonidoAviso(false); }, true);

  // ================================================================ panel de quien atiende (D)
  let panelT = 0, muestraT = 0;
  const sn = (b, s = b ? 'sí' : 'no') => `<span class="${b ? 'si' : 'no'}">${s}</span>`;
  const f2 = x => (x ?? 0).toFixed(2), g0 = x => Math.round(x ?? 0);
  function actualizarPanel() {
    const c = S.cara, cb = S.cabeza, en = sombra.visible() ? sombra.encaje() : null;
    const det = Object.keys(sen.DETECTA).filter(n => sen.ahora(n));
    const partes = PARTES.map(p => { const v = cuerpo.P[p]; return `${p.padEnd(8)} ${f2(v.propio)} ${f2(v.retraso)} ${f2(v.impreciso)} ${f2(v.contrario)}`; }).join('\n');
    const cs = datos.consignas.map(x => `${x.ok ? '✔' : '✘'}${x.id}${x.ok ? ' ' + x.t.toFixed(1) + 's' : ''}`).join(' · ') || '—';
    pantalla.panelHTML(
      `<b>${VERSION_CABINA}</b> <span class="dim">· motor tracking ${api.VERSION}</span>\n` +
      `<b>ESCENA ${paso} ${NOMBRE[paso] || ''}</b>  ${(reloj - pasoT0).toFixed(1)} s${pausado ? '  <span class="no">PAUSA</span>' : ''}${frenado ? '  <span class="no">(esperando que vuelva)</span>' : ''}\n` +
      `sonido: ${audio.listo() ? sn(true, 'activo') : sn(false, 'tocá una tecla')}  ·  audio grabado: ${Object.keys(audio.archivos).length}\n` +
      `partida: ${partida.inicio ? sn(true, 'grabando') + (grabador ? ' (con video)' : ' (sin video)') + ` · marcas ${partida.marcas}` : '<span class="dim">—</span>'}\n\n` +
      `<b>Persona</b> ${S.presente ? sn(true, 'en su lugar') : S.entrando ? '<span class="si">entrando</span>' : sn(false, 'no hay')}  x ${f2(S.x)}  fuera ${ausente.toFixed(1)} s\n` +
      `cabeza ${cb.ok ? '' : '<span class="dim">(no se ve)</span>'} giro ${g0(cb.yaw)}° cabeceo ${g0(cb.pitch)}° incl ${g0(cb.roll)}°  mira ${sn(S.mira)}\n` +
      `manos: su izq ${S.manos.izq ? '↑' : '·'} su der ${S.manos.der ? '↑' : '·'}  saludo ${sn(S.saludo)}  puntero ${S.mano.ok ? `${f2(S.mano.x)}, ${f2(S.mano.y)}` : '—'}\n` +
      `cara ${c.ok ? '' : '<span class="dim">(no se ve)</span>'} boca ${f2(c.jaw)}/${UMBRAL.boca} sonrisa ${f2(c.smile)}/${UMBRAL.sonrisa} ojos ${f2(c.blink)}/${UMBRAL.ojos}\n` +
      `movimiento ${f2(S.mov)}/${UMBRAL.quieto}  quieto ${S.quietoSeg.toFixed(1)} s\n` +
      `detecta: ${det.join(', ') || '—'}\n` +
      (en ? `encaje figura ${g0(en.total * 100)}% (brazos ${g0(en.brazos * 100)}%, giro ${g0(en.giro * 100)}% · giro ${g0(cuerpo.giro())}°)\n` : '') + '\n' +
      `<b>Partes</b> <span class="dim">propio retraso impreciso contrario</span>\n${partes}\n\n` +
      `<b>Datos</b>\nconsignas: ${cs}\ntrampa: ${datos.trampa === null ? '—' : datos.trampa ? 'cayó' : 'no cayó'} · ` +
      `estatuas: ${datos.estatuas.map(x => `${x.quieto ? '✔' : '✘'}${Math.round(x.encaje * 100)}%`).join(' ') || '—'}\n` +
      `elección: ${datos.eleccion || '—'} · golpes al vidrio ${datos.golpes} · grietas cerradas ${datos.reparadas} · cuadrados en su caja ${datos.piezas} · cortó ${datos.cortados ?? "—"}\n` +
      `golpe: avance ${f2(S.golpe.avance)}/${UMBRAL.golpe.avance} m · salto ${f2(S.golpe.salto)}/${UMBRAL.golpe.salto} · contados ${S.golpe.n}\n` +
      '\n' +
      `<b>Últimas cosas</b>\n${registro.map(s => '<span class="dim">' + s.replace(/</g, '&lt;') + '</span>').join('\n')}\n\n` +
      `<span class="dim">0 reiniciar · 1–7 escena · 8 ruta A · 9 B1 · J K L = B2 B3 B4 · → siguiente · Espacio pausa · D panel · M marcar error\nF pantalla completa · H panel del tracking · V cámara · C calibrar postura · O girar la imagen</span>`,
    );
  }

  // ================================================================ lo que llama el motor
  let errores = 0;
  function cuadro(dt, now, fd, engaged) {
    try {
      sen.actualizar(dt, fd, engaged);
      ausente = S.presente ? 0 : ausente + dt;
      if (S.presente && ACTIVOS.has(paso)) vino = true;
      frenado = ACTIVOS.has(paso) && vino && (ausente > 0.5 || aus.volviendo);
      dtUlt = pausado || frenado ? 0 : dt;
      if (!pausado && !frenado) { reloj += dt; resolverEsperas(); }
      if (!pausado) { tPant += dt; for (const e of [...esperasP]) if (tPant >= e.hasta) { esperasP.delete(e); e.res(true); } }
      vigilarCasos();
      if (S.presente) cuerpo.mirarA(S.x, dt);
      cuerpo.cuadro(dt, pausado); D?.cuadro(dt); C?.cuadro(dtUlt); esc.cuadro(dt);
      hilos.cuadro(dt);
      sombra.cuadro(dt);
      { // v0.9 (punto 2): la boca de Richie sigue el volumen de su voz mientras habla él
        const hablaEl = (hablando.quien === 'richie' && tPant < hablando.hasta || bocaMuda && Math.sin(tPant * 1.7) < 0) && !pausado; // (en el mute discuten los dos sin sonido)
        // v0.11 (R01-06): habla = cerrada / dientes / O según el volumen; callado = dientes; dormido = O y cerrada con el ronquido
        const nv = !hablaEl ? 0 : audio.listo() && !bocaMuda ? audio.nivel() : 0.5 + 0.5 * Math.sin(tPant * (richieDuerme ? 4 : 22));
        mat.boca(nv, !v11('boca') ? 'v010' : richieDuerme ? 'dormido' : hablaEl ? 'habla' : 'despierto'); // (v010: cerrada ↔ O)
        mat.ojoDormido?.(richieDuerme); // v0.12: ojo cerrado mientras duerme
      }
      cuadroCamara(dt);
      pantalla.cuadro(tPant * 1000);
      pantalla.ojoX(S.x);
      if (partida.inicio && (muestraT += dt) > 0.2) {
        muestraT = 0;
        const en = sombra.visible() ? sombra.encaje().total : null;
        partida.muestras.push([tPartida(), paso, S.presente ? 1 : 0, +S.mov.toFixed(2), S.mano.ok ? +S.mano.x.toFixed(2) : null, S.mano.ok ? +S.mano.y.toFixed(2) : null, en === null ? null : +en.toFixed(2)]);
      }
      if ((panelT += dt) > 0.25) { panelT = 0; actualizarPanel(); }
    } catch (e) { if (errores++ < 5) console.error('[cabina] cuadro', e); }
  }
  function hueso(r, t, dt, maxRate) {
    try { return cuerpo.hueso(r, t, dt, maxRate); } catch (e) { if (errores++ < 5) console.error('[cabina] hueso', e); return [t, maxRate]; }
  }

  // acceso para probar desde la consola: __cabina.ir('4'), __cabina.S, __cabina.sombra.encaje()…
  window.__cabina = { ir, S, sen, cuerpo, audio, pantalla, esc, hilos, sombra, datos: () => datos, paso: () => paso, guion, UMBRAL, marcar };
  correr('espera');
  return { cuadro, hueso, cara };
}
