// Fondo y luces. v0.6 "EL ESPEJO" (22/11): lo que se ve detrás de tiesme es el cuarto reflejado en el espejo (paredes,
// piso de tablas, una puerta al fondo y una lamparita colgando). El marco del espejo y la sábana van delante de ella
// (pantalla.js + cabina.css). El fondo es un canvas que three.js usa como fondo de la escena. Modos de luz:
// - función: la lamparita prendida, luz tibia de costado sobre ella
// - ensayo: además, un círculo de luz tibia en la pared del fondo, donde cae la sombra (estatuas)
// - trabajo (discusión en adelante): puerta entreabierta, lamparita casi apagada, todo frío. v0.7: el vidrio ya no se
//   raja acá: se raja con el golpe de tiesme (escena 6) y lo maneja pantalla.js (grietas, reparar, estallar)
// - apagar (v0.7, "el interruptor" del final de Richie): todo se va casi a oscuras
// La pared se puede ir a negro y "romper" (glitch). Reemplazar por el fondo 3D de Agustín cuando esté.
// (Antes, hasta la v0.5.2: un teatrito de circo. Copia en _versiones/cabina_v0.5.2.)

const repetir = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

// el cuarto del espejo, en el cuadro 9:16 (360 × 640). roto = la versión de la revelación
const cuarto = r => `
  <defs>
    <radialGradient id="g1" gradientUnits="userSpaceOnUse" cx="276" cy="118" r="340"><stop offset="0" stop-color="#fff0d2" stop-opacity="${r ? 0.1 : 0.5}"/><stop offset=".3" stop-color="#ffe6b8" stop-opacity="${r ? 0.03 : 0.14}"/><stop offset="1" stop-color="#ffe6b8" stop-opacity="0"/></radialGradient>
    <radialGradient id="g2" cx="50%" cy="45%" r="75%"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>
  </defs>
  <rect width="360" height="640" fill="#0b0e13"/>
  <polygon points="0,0 360,0 292,70 68,70" fill="#07090c"/>
  <polygon points="0,0 68,70 68,500 0,640" fill="#0c1016"/>
  <polygon points="360,0 292,70 292,500 360,640" fill="#0a0d12"/>
  <rect x="68" y="70" width="224" height="430" fill="#10151c"/>
  <polygon points="0,640 68,500 292,500 360,640" fill="#0e1116"/>
  <g stroke="#161b22">${repetir(9, i => `<line x1="${68 + i * 28}" y1="500" x2="${i * 45}" y2="640"/>`)}</g>
  <g stroke="#1d232c" fill="none"><polyline points="0,0 68,70 68,500 0,640"/><polyline points="360,0 292,70 292,500 360,640"/><line x1="68" y1="500" x2="292" y2="500"/><line x1="68" y1="70" x2="292" y2="70"/></g>
  ${r
    ? '<rect x="92" y="250" width="62" height="250" fill="#000"/><polygon points="92,250 118,262 118,488 92,500" fill="#0d1218" stroke="#1a2029"/>'
    : '<rect x="92" y="250" width="62" height="250" fill="#0c1117" stroke="#1a2029"/><ellipse cx="146" cy="380" rx="2.5" ry="2.5" fill="#3a3f46"/>'}
  <polygon points="304,190 340,172 340,262 304,270" fill="#0b0f14" stroke="#1d232c"/>
  <line x1="276" y1="0" x2="276" y2="106" stroke="#2c2c2c" stroke-width="1.2"/>
  <rect width="360" height="640" fill="url(#g1)"/>
  <ellipse cx="276" cy="116" rx="7" ry="9" fill="${r ? '#8d939b' : '#fff4dc'}"/>
  ${r ? '<rect width="360" height="640" fill="#0b1a2e" opacity=".35"/>' : ''}
  <rect width="360" height="640" fill="url(#g2)"/>`;

// v0.8 (04/12): el fondo es la HABITACIÓN de Agustín (entorno tiesme/entorno.blend), renderizada a imagen
// (cabina/img/fondo_cuarto.jpg, 1080 × 1920; el arco va aparte, delante de ella: fondo_arco.png, lo pone pantalla.js).
// Imagen y no 3D: es lo más liviano (la detección y el render comparten la placa) y se ve igual que en Blender. Para
// actualizarla: volver a renderizar con _herramientas/render_fondo.py (ver LEEME_CABINA). "roto" (discusión en adelante)
// es la misma imagen más oscura y fría. Si la imagen no está, queda el cuarto dibujado de antes.
const FONDO = 'cabina/img/fondo_cuarto.jpg', ARCO = 'cabina/img/fondo_arco.png';

export function crearEscenario(api) {
  const { THREE, scene, luces: L } = api;
  const W = 1080, H = 1920;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping; // v0.11: solo se nota si la cámara se aleja (retroceso de R01-11)
  scene.background = tex;

  // valores actuales y objetivos (cambian de a poco). oscuro = luz de trabajo (espejo roto); ensayo = luz del ensayo
  // v0.7: oscuro ya no raja el vidrio (las grietas las maneja pantalla.js, con el golpe de tiesme); apagado = cuánto
  // se apaga todo (0 prendido, 1 casi a oscuras): lo usa "el interruptor" del final de Richie
  const v = { negro: 0, glitch: 0, oscuro: 0, ensayo: 0, apagado: 0 }, obj = { ...v }, vel = { negro: 1, glitch: 4, oscuro: 1, ensayo: 1, apagado: 1 };
  const ir = (k, valor, seg) => { obj[k] = valor; vel[k] = seg > 0 ? Math.abs(valor - v[k]) / seg || 1 : Infinity; };

  // el cuarto se pasa a imagen una sola vez (normal y roto); hasta que esté, el fondo es negro
  const img = {};
  let sucio = true;
  const aImagen = (clave, cuerpo) => {
    const im = new Image();
    im.onload = () => { if (img[clave]?.esFondo) return; const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(im, 0, 0, W, H); if (!img[clave + 'Render']) img[clave] = c; sucio = true; };
    im.onerror = e => console.warn('[cabina] no se pudo dibujar el fondo', e);
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 360 640">${cuerpo}</svg>`);
  };
  aImagen('normal', cuarto(false)); aImagen('roto', cuarto(true));
  const arcoImg = new Image(); arcoImg.src = ARCO;
  const vidrio3 = new Image(); vidrio3.src = 'cabina/img/vidrio_etapa3.png';
  { const im = new Image();
    im.onload = () => {
      const n = document.createElement('canvas'); n.width = W; n.height = H; n.getContext('2d').drawImage(im, 0, 0, W, H);
      const r = document.createElement('canvas'); r.width = W; r.height = H; const rg = r.getContext('2d');
      rg.filter = 'brightness(.42) saturate(.55) contrast(1.05)'; rg.drawImage(im, 0, 0, W, H); rg.filter = 'none';
      rg.fillStyle = 'rgba(20,40,80,.28)'; rg.fillRect(0, 0, W, H);
      img.normal = n; img.roto = r; img.normalRender = img.rotoRender = true; sucio = true;
    };
    im.onerror = () => console.warn('[cabina] no está el fondo renderizado (' + FONDO + '): queda el cuarto dibujado');
    im.src = FONDO; }

  // luz sobre tiesme: tibia, de costado y de arriba (la lamparita); rota: fría y apagada
  // v0.8: luz pareja de día, como la habitación (antes tibia de lamparita, para el cuarto oscuro)
  const NORMAL = { hemi: 1.15, hcol: new THREE.Color(0xdde4f0), key: 2.3, col: new THREE.Color(0xfff3e4) };
  const ROTA = { hemi: 0.22, hcol: new THREE.Color(0x8090b0), key: 3.0, col: new THREE.Color(0xc8d6ff) };
  L.key.position.set(1.3, 2.0, 1.3);

  // v0.9 (punto 9, "parece que flota"): el cuarto sigue el encuadre de la cámara (zoom y recorte, cuadroCamara en
  // director.js). Antes quedaba quieto mientras ella se acercaba o se achicaba, como un fondo pegado. Si la cámara se
  // abre (zoom < 1), lo que sobra alrededor se rellena con el mismo cuarto estirado y oscurecido.
  const enc = { z: 1, x: 0, y: 0, f: 1 };
  const encuadre = o => { enc.z = o.z; enc.x = o.x; enc.y = o.y; enc.f = o.f; };
  function pintarCuarto(im) {
    const z = enc.z * enc.f, ox = enc.x * W, oy = enc.y * H;
    // chat 5 (probado): cuando la cámara se abre (estatua, zoom < 1) el cuarto NO se achica: quedaba como un recuadro
    // dentro de un relleno borroso. Ella se achica y baja dentro del cuarto (como en el After); el cuarto acompaña solo
    // al acercarse (revelación), y siempre tapando toda la pantalla (sin bordes).
    // v0.10 (O10-12 y O10-17, "tirones"): el cuarto se pinta siempre entero y el acercamiento se hace corriendo la
    // textura (transformar(), abajo). Antes se volvía a pintar y a subir a la placa de video (1080 × 1920) en CADA
    // cuadro del acercamiento: eso frenaba la imagen justo mientras la cámara se movía.
    void z; void ox; void oy;
    g.drawImage(im, 0, 0);
  }
  function transformar() {
    // v0.11 (R01-11): en el retroceso de la cámara a Richie (f < 1) el cuarto también se aleja; lo que sobra en los
    // bordes es el mismo cuarto en espejo (son 0,13 s y apenas un 15 %). En la estatua (zoom de lente < 1) sigue igual.
    if (enc.f < 1 && enc.z === 1) { const r = 1 / enc.f; tex.repeat.set(r, r); tex.offset.set(enc.x, 1 - enc.y - r); return; }
    const z = enc.z * enc.f, ox = enc.x * W, oy = enc.y * H, s = Math.max(1, z);
    if (s - 1 < 1e-4) { tex.repeat.set(1, 1); tex.offset.set(0, 0); return; }
    const lim = (v, min) => Math.min(0, Math.max(min, v));
    const tx = lim((W / 2 * (1 - enc.z) - ox) * enc.f, W - W * s), ty = lim((H / 2 * (1 - enc.z) - oy) * enc.f, H - H * s);
    tex.repeat.set(1 / s, 1 / s); tex.offset.set(-tx / (W * s), 1 - 1 / s + ty / (s * H));
  }
  // v0.9 (punto 11, la discusión en tono de chiste): cuadros azules y negros (más grandes que los de la textura de
  // Agustín) que llenan la pantalla de a uno, rápido; después se deslizan de derecha a izquierda sin parar, con un
  // degradé blanco de abajo hacia arriba (ref 06). Se dibujan en un canvas chico, aparte (sin suavizar: bordes netos).
  const CW = 270, CH = 480, LADO = 30, COLS = CW / LADO + 1, FILAS = CH / LADO;
  const cc = document.createElement('canvas'); cc.width = CW; cc.height = CH;
  const cg = cc.getContext('2d');
  const texC = new THREE.CanvasTexture(cc); texC.colorSpace = THREE.SRGBColorSpace; texC.magFilter = THREE.NearestFilter; texC.minFilter = THREE.NearestFilter; texC.generateMipmaps = false;
  const cua = { on: false, t: 0, orden: [], llenar: 0.9, vel: 22 };
  function cuadros(on, { llenar = 0.9 } = {}) {
    if (on && !cua.on) {
      cua.t = 0; cua.llenar = llenar;
      // v0.10 (O10-23): entran en ola (desde arriba a la derecha), cada uno creciendo desde su centro; antes aparecían
      // de a uno al azar y se veía a los saltos. orden[i] = cuándo entra (de 0 a 1 del tiempo de llenado)
      cua.orden = Array.from({ length: (COLS + 2) * FILAS }, (_, i) => { const c = i % (COLS + 2), f = Math.floor(i / (COLS + 2)); return ((COLS + 1 - c) / (COLS + 1) + f / FILAS) / 2 * 0.78 + Math.random() * 0.1; });
    }
    cua.on = !!on; scene.background = on ? texC : tex; sucio = true;
  }
  function dibujarCuadros(dt) {
    cua.t += dt;
    // (el corrimiento a la izquierda arranca suave: acelera durante el primer segundo)
    const tc = Math.max(0, cua.t - cua.llenar * 0.6), corre = (tc < 1 ? tc * tc / 2 : tc - 0.5) * cua.vel, dx = corre % (LADO * 2);
    cg.fillStyle = '#000'; cg.fillRect(0, 0, CW, CH);
    const fase = cua.t / Math.max(0.05, cua.llenar);
    for (let f = 0; f < FILAS; f++) for (let c = 0; c < COLS + 2; c++) {
      if ((c + f) % 2) continue; // los negros son el fondo
      const a = Math.min(1, Math.max(0, (fase - cua.orden[f * (COLS + 2) + c]) / 0.2));
      if (a <= 0) continue;
      const e = a * a * (3 - 2 * a), l = LADO * e, x = c * LADO - dx + (LADO - l) / 2, y = f * LADO + (LADO - l) / 2;
      cg.fillStyle = '#1426ff'; cg.fillRect(Math.round(x), Math.round(y), Math.round(l), Math.round(l));
    }
    // v0.10 (O10-23): el degradé blanco de abajo, más blanco: el último tramo es blanco lleno (no se ven cuadros)
    const gr = cg.createLinearGradient(0, CH, 0, CH * 0.25);
    const kb = Math.min(1, cua.t / cua.llenar);
    gr.addColorStop(0, `rgba(255,255,255,${kb})`); gr.addColorStop(0.28, `rgba(255,255,255,${kb})`); gr.addColorStop(0.6, `rgba(255,255,255,${0.6 * kb})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    cg.fillStyle = gr; cg.fillRect(0, 0, CW, CH);
    texC.needsUpdate = true;
  }

  let antes = '';
  function dibujar() {
    g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (img.normal) pintarCuarto(img.normal);
    if (img.roto && v.oscuro > 0.001) { g.globalAlpha = v.oscuro; pintarCuarto(img.roto); g.globalAlpha = 1; }
    // círculo de luz en la pared del fondo (ensayo): donde cae la sombra
    if (v.ensayo > 0.01 && v.oscuro < 0.99) {
      const rg = g.createRadialGradient(W / 2, H * 0.36, 10, W / 2, H * 0.36, W * 0.62);
      rg.addColorStop(0, `rgba(255,236,200,${0.2 * v.ensayo * (1 - v.oscuro)})`); rg.addColorStop(1, 'rgba(255,236,200,0)');
      g.fillStyle = rg; g.fillRect(0, 0, W, H);
    }
    if (v.glitch > 0.01) {
      const n = Math.round(v.glitch * 8);
      for (let i = 0; i < n; i++) { const y = Math.random() * H, h = 8 + Math.random() * 80, dx = (Math.random() - 0.5) * 160 * v.glitch; g.drawImage(cv, 0, y, W, h, dx, y, W, h); }
    }
    const tapa = 1 - (1 - v.negro) * (1 - 0.8 * v.apagado);
    if (tapa > 0.001) { g.fillStyle = `rgba(0,0,0,${tapa})`; g.fillRect(0, 0, W, H); }
    if (img.frente) pintarCuarto(img.frente); // el marco del espejo, cuando va detrás de ella (sale del espejo)
    tex.needsUpdate = true;
  }

  function cuadro(dt) {
    if (cua.on) dibujarCuadros(dt);
    for (const k of Object.keys(v)) {
      const d = obj[k] - v[k], paso = vel[k] * dt;
      v[k] = Math.abs(d) <= paso ? obj[k] : v[k] + Math.sign(d) * paso;
    }
    const k = v.oscuro, luz = 1 - 0.88 * v.apagado;
    if (L.hemi) { L.hemi.intensity = (NORMAL.hemi + (ROTA.hemi - NORMAL.hemi) * k) * (1 - 0.3 * v.ensayo) * luz; L.hemi.color.copy(NORMAL.hcol).lerp(ROTA.hcol, k); }
    L.key.intensity = (NORMAL.key + (ROTA.key - NORMAL.key) * k) * luz;
    L.key.color.copy(NORMAL.col).lerp(ROTA.col, k);
    // el fondo se vuelve a subir a la placa solo si cambió algo
    transformar();
    const firma = `${v.negro.toFixed(3)}|${k.toFixed(3)}|${v.ensayo.toFixed(3)}|${v.apagado.toFixed(3)}`; // (v0.10: sin el encuadre, que ya no repinta)
    if (sucio || v.glitch > 0.01 || firma !== antes) { dibujar(); antes = firma; sucio = false; }
  }

  return {
    cuadro,
    negro: (valor, seg = 1.5) => ir('negro', valor, seg),
    glitch: (valor, seg = 0.3) => ir('glitch', valor, seg),
    oscuro: (valor, seg = 1.5) => ir('oscuro', valor, seg),
    ensayo: (valor, seg = 1.2) => ir('ensayo', valor, seg),
    apagar: (valor, seg = 0.3) => ir('apagado', valor, seg),
    // v0.7: frente(svg) pinta ese dibujo (el marco del espejo) en el fondo, delante del cuarto y detrás de tiesme;
    // frente(null) lo saca. Devuelve una promesa que se cumple cuando el dibujo ya está listo para pintarse.
    frente: svg => {
      if (!svg) { img.frente = null; sucio = true; return Promise.resolve(); }
      return new Promise(res => {
        const im = new Image();
        im.onload = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const cg = c.getContext('2d'); cg.drawImage(im, 0, 0, W, H); if (vidrio3.complete && vidrio3.naturalWidth) { cg.save(); cg.beginPath(); cg.moveTo(18 * 3, H); cg.lineTo(18 * 3, 165 * 3); cg.quadraticCurveTo(18 * 3, 32 * 3, 180 * 3, 32 * 3); cg.quadraticCurveTo(342 * 3, 32 * 3, 342 * 3, 165 * 3); cg.lineTo(342 * 3, H); cg.closePath(); cg.clip(); cg.drawImage(vidrio3, -8.5 * 3, 28.8 * 3, 377 * 3, 611 * 3); cg.restore(); } // v0.9: las astillas de la ref 09
        if (arcoImg.complete && arcoImg.naturalWidth) cg.drawImage(arcoImg, 0, 0, W, H); img.frente = c; sucio = true; res(); };
        im.onerror = () => { console.warn('[cabina] no se pudo dibujar el marco en el fondo'); res(); };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    },
    estado: () => ({ ...v }),
    encuadre, cuadros, enCuadros: () => cua.on,
  };
}
