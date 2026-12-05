// Lo que se dibuja encima de tiesme (HTML): título de la Espera, indicadores (consigna, ESTATUA, timer, puntaje),
// viñeta de diálogo (solo mientras alguien habla), negro, glitch de pantalla, temblor y el panel de quien atiende.
// Todo va dentro de #cab, que se acomoda exactamente sobre la imagen 9:16 (tele vertical o monitor con bandas).

const SIMBOLOS = '#$%&@█▓▒░<>/\\|=+*¿?!0123456789';

// v0.6: íconos de línea finos en lugar de los emojis del guion (el guion sigue diciendo el emoji: acá se traduce).
// Un emoji que no esté en la lista se muestra tal cual.
const TRAZO = d => `<svg class="ic" viewBox="0 0 24 24">${d}</svg>`;
const OJOS = '<circle cx="9" cy="10" r=".7" fill="currentColor"/><circle cx="15" cy="10" r=".7" fill="currentColor"/>';
// v0.8 (04/12): íconos llenos, blancos, que se lean chicos dentro del círculo azul (los de línea fina no se entendían:
// el de "cabeza de costado" parecía el signo de mujer). F = relleno, O = detalle oscuro (ojos, boca).
const F = 'fill="currentColor" stroke="none"', O = 'fill="#00164a" stroke="none"';
const BUSTO = (x = 12) => `<path ${F} d="M${x - 5.6} 22.5c0-3.7 2.5-5.8 5.6-5.8s5.6 2.1 5.6 5.8z"/>`;
const MANO = `<g ${F}><rect x="6" y="11" width="11" height="9.6" rx="4"/><rect x="6.6" y="3.6" width="2.4" height="9" rx="1.2"/><rect x="9.3" y="2.2" width="2.4" height="10" rx="1.2"/><rect x="12" y="3" width="2.4" height="9.5" rx="1.2"/><rect x="14.6" y="5" width="2.4" height="8" rx="1.2"/><rect x="3" y="9.4" width="2.4" height="7" rx="1.2" transform="rotate(-32 4.2 12.9)"/></g>`;
const CARA = (boca) => `<circle ${F} cx="12" cy="12" r="9.3"/><circle ${O} cx="8.8" cy="9.8" r="1.25"/><circle ${O} cx="15.2" cy="9.8" r="1.25"/>${boca}`;
const ICONOS = {
  '🙌': TRAZO(`${BUSTO()}<circle ${F} cx="12" cy="11.2" r="2.9"/><path stroke-width="2.6" d="M8.4 17.6 4.6 5M15.6 17.6 19.4 5"/><circle ${F} cx="4.4" cy="4.2" r="1.7"/><circle ${F} cx="19.6" cy="4.2" r="1.7"/>`),
  '🦅': TRAZO(`${BUSTO()}<circle ${F} cx="12" cy="11.2" r="2.9"/><path stroke-width="2.6" d="M8.4 17.6 4.6 5M15.6 17.6 19.4 5"/><circle ${F} cx="4.4" cy="4.2" r="1.7"/><circle ${F} cx="19.6" cy="4.2" r="1.7"/>`),
  '🙋': TRAZO(`${BUSTO(10.5)}<circle ${F} cx="10.5" cy="11.2" r="2.9"/><path stroke-width="2.6" d="M14 17.6 17.6 4.8"/><circle ${F} cx="17.8" cy="4" r="1.7"/>`),
  '👋': TRAZO(`${BUSTO(9.5)}<circle ${F} cx="9.5" cy="11.2" r="2.9"/><path stroke-width="2.6" d="M13 17.6 17.2 7"/><circle ${F} cx="17.6" cy="6" r="1.9"/><path stroke-width="1.8" d="M20.6 3.4c1 .9 1.5 2 1.5 3.3M15.4 2.6c1.2-.7 2.5-.8 3.7-.4"/>`),
  '↔️': TRAZO(`<circle ${F} cx="12" cy="9.6" r="5.6"/><circle ${O} cx="15.2" cy="8.6" r="1.1"/><path ${F} d="M17.2 9.6l2.6 1.5-2.6.7z"/><path stroke-width="2.2" d="M3.5 19.5h17M6.3 16.8 3.5 19.5l2.8 2.7M17.7 16.8l2.8 2.7-2.8 2.7"/>`),
  '🙃': TRAZO(`${BUSTO()}<circle ${F} cx="14.2" cy="10.6" r="3.4"/><path stroke-width="2.4" d="M12.6 14.2l-.6 2.6"/><path stroke-width="2" d="M5.2 9.2a7.4 7.4 0 0 1 6.2-6.4"/><path ${F} d="M11.1 0.9l2.9 1.8-2.6 2.2z"/>`),
  '😮': TRAZO(CARA(`<ellipse ${O} cx="12" cy="15.6" rx="2.3" ry="2.9"/>`)),
  // v0.10 (O10-10): la carita de sonreír está animada: pestañea y la boca pasa de una línea seria a una sonrisa, con
  // los ojos que sonríen (arquitos). La animación está en cabina.css (.ic-sonrie)
  '😁': `<svg class="ic ic-sonrie" viewBox="0 0 24 24"><circle ${F} cx="12" cy="12" r="9.3"/><g class="ojos"><circle ${O} cx="8.8" cy="9.8" r="1.25"/><circle ${O} cx="15.2" cy="9.8" r="1.25"/></g>` +
    `<g class="ojosFeliz" fill="none" stroke="#00164a" stroke-width="1.5" stroke-linecap="round"><path d="M7.4 10.4q1.4-1.8 2.8 0M13.8 10.4q1.4-1.8 2.8 0"/></g>` +
    `<path class="seria" fill="none" stroke="#00164a" stroke-width="1.6" stroke-linecap="round" d="M8.6 15.4h6.8"/><path class="sonrisa" ${O} d="M7 13.2c1.3 4.6 8.7 4.6 10 0z"/></svg>`,
  // v0.10 (O10-15): mirar a la izquierda = solo flechas hacia la izquierda, que se corren (sin la carita que gira)
  '⬅': `<svg class="ic ic-izq" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path class="f1" d="M11 5 4 12l7 7"/><path class="f2" d="M19 5l-7 7 7 7"/></svg>`,
  '🪞': TRAZO('<path d="M6 21.5V9a6 6 0 0 1 12 0v12.5z"/><path d="M9 12.5l3.5-3.5M10 17l5.5-5.5"/>'),
  '🙆': TRAZO(`${BUSTO()}<circle ${F} cx="12" cy="11.2" r="2.9"/><path stroke-width="2.6" d="M7 15.5 2.5 12M17 15.5 21.5 12"/>`),
  // v0.7 (los dos finales): golpear el vidrio · pasarle la mano · elegir entre las dos · mano arriba / abajo
  '✋': TRAZO(`${MANO}<path stroke-width="1.8" d="M20.2 4.2l1.9-1.6M20.6 9.5h2.4M19.6 14.6l2 1.4"/>`),
  '🤚': TRAZO(`${MANO}<path stroke-width="1.8" d="M19.6 8h3M19.6 11.6h3.4M19.6 15.2h3"/>`),
  '⚖': TRAZO('<circle cx="6.5" cy="12" r="2"/><path d="M6.5 6v2M6.5 16v2M1.5 12h1.6M9.9 12h1.2M3 8.5l1.2 1.2M8.8 14.3 10 15.5M3 15.5l1.2-1.2M8.8 9.7 10 8.5M14 9.5c1.4-1.5 2.8 1.5 4.2 0s2.8-1.5 4.2 0M14 14.5c1.4-1.5 2.8 1.5 4.2 0s2.8-1.5 4.2 0"/>'),
  '↕': TRAZO('<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>'),
  '⟋': TRAZO('<rect x="6" y="6" width="12" height="12" transform="rotate(12 12 12)"/><path d="M2.5 20.5 21.5 3.5" stroke-width="2"/>'), // cortar el cuadrado
  // v0.9: micrófono (el mute), auriculares (escena 1) y puño (ROMPER), llenos como los de la v0.8
  '🎙': TRAZO(`<rect ${F} x="8.6" y="2" width="6.8" height="12" rx="3.4"/><path stroke-width="2.2" d="M5.6 11.2a6.4 6.4 0 0 0 12.8 0M12 17.6v3.6M8.4 21.4h7.2"/>`),
  '🎧': TRAZO(`<path stroke-width="2.4" d="M4.2 15v-3a7.8 7.8 0 0 1 15.6 0v3"/><rect ${F} x="2.6" y="13" width="5" height="8.4" rx="1.6"/><rect ${F} x="16.4" y="13" width="5" height="8.4" rx="1.6"/>`),
  '✊': TRAZO(`<g ${F}><rect x="5" y="8" width="14" height="10" rx="3.2"/><rect x="8" y="17" width="9" height="5" rx="1.4"/></g><path stroke="#00164a" stroke-width="1.3" d="M8.6 8.4v4.4M12 8.4v4.4M15.4 8.4v4.4M5.4 13.4h6"/>`),
  '▢': TRAZO('<rect x="3" y="3" width="11" height="11" stroke-dasharray="2.2 2"/><rect x="13" y="13" width="8" height="8" fill="currentColor" stroke="none"/><path d="M16.5 11.5 11 6M11 9.5V6h3.5"/>'), // llevar el cuadrado a la caja
};
const dibujoIcono = s => ICONOS[s] || ICONOS[(s || '').replace(/️/g, '')] || (s ? String(s).replace(/</g, '&lt;') : '');

// v0.6: el espejo. Marco (delante de tiesme) y la sábana que lo tapa (el telón). Dibujados en el cuadro 9:16 (360 × 640).
// v0.7: las grietas van por IMPACTOS (antes un solo dibujo que aparecía en la discusión). El impacto 1 es el golpe de
// tiesme (escena 6) y tiene 3 ramas, que en el final de Richie se reparan de a una; los impactos 2 y 3 son los golpes
// de la persona en el final libre; después el vidrio estalla y quedan las astillas pegadas al marco.
// una estrella de puntas (el ícono de golpe): n puntas, radio de afuera y de adentro
const estrella = (n, ra, ri) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n, r = i % 2 ? ri : ra * (0.8 + 0.2 * ((i * 7) % 5) / 4); return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(' ');
function azar(semilla) { let s = semilla; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
// una rama: varias líneas quebradas que salen del centro (0,0) dentro de un sector (ángulos en grados, 0 = derecha, 90 = abajo)
function rama(r, a0, a1, largo, n = 3) {
  let d = '', sx = 0, sy = 0, k = 0;
  for (let i = 0; i < n; i++) {
    let a = (a0 + (a1 - a0) * (i + 0.5 + (r() - 0.5) * 0.5) / n) * Math.PI / 180, x = 0, y = 0;
    const L = largo * (0.65 + r() * 0.6), tramos = 3 + (r() * 3 | 0), pts = ['0,0'];
    for (let j = 0; j < tramos; j++) {
      a += (r() - 0.5) * 0.55; const l = L / tramos * (0.7 + r() * 0.6);
      x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push(`${x.toFixed(0)},${y.toFixed(0)}`);
      if (j === 1) { sx += x; sy += y; k++; }
      if (j >= 1 && r() < 0.45) { const b = a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.5), m = 14 + r() * 30; d += `<polyline class="fina" points="${x.toFixed(0)},${y.toFixed(0)} ${(x + Math.cos(b) * m).toFixed(0)},${(y + Math.sin(b) * m).toFixed(0)}"/>`; }
    }
    d += `<polyline points="${pts.join(' ')}"/>`;
  }
  return { d, x: sx / k, y: sy / k };
}
const R1 = azar(7), R2 = azar(23), R3 = azar(41);
// v0.9: el golpe de ella cae donde está el impacto de la ref 07 (abajo a la derecha; si pega del otro lado, la imagen se
// da vuelta) y las ramas van hacia donde van las grietas de la imagen: arriba a la izquierda · izquierda · arriba
const GOLPE1 = { x: 274, y: 470 };
const RAMAS = [rama(R1, -165, -115, 230), rama(R1, 160, 215, 200), rama(R1, -100, -50, 250)];
const IMPACTO = [
  { x: GOLPE1.x, y: GOLPE1.y, d: RAMAS.map((m, i) => `<g class="rama r${i + 1}">${m.d}</g>`).join('') + '<ellipse class="centro" cx="0" cy="0" rx="8" ry="8"/>' },
  { x: 112, y: 214, d: rama(R2, 0, 360, 190, 8).d + '<ellipse cx="0" cy="0" rx="7" ry="7"/>' },
  { x: 168, y: 452, d: rama(R3, 0, 360, 220, 9).d + '<ellipse cx="0" cy="0" rx="10" ry="10"/>' },
];
// astillas que quedan en el marco cuando el vidrio estalla (triángulos hacia adentro, por todo el borde del arco)
const ASTILLAS = (() => {
  const r = azar(97), borde = [];
  for (let y = 640; y > 150; y -= 18 + r() * 26) borde.push([18, y, 1, 0]);
  for (let t = 0.04; t < 0.97; t += 0.035 + r() * 0.04) { const u = 1 - t, x = u * u * 18 + 2 * u * t * 18 + t * t * 180, y = u * u * 152 + 2 * u * t * 20 + t * t * 20; borde.push([x, y, 0.6, 0.8]); }
  for (let t = 0.03; t < 0.96; t += 0.035 + r() * 0.04) { const u = 1 - t, x = u * u * 180 + 2 * u * t * 342 + t * t * 342, y = u * u * 20 + 2 * u * t * 20 + t * t * 152; borde.push([x, y, -0.6, 0.8]); }
  for (let y = 150; y < 640; y += 18 + r() * 26) borde.push([342, y, -1, 0]);
  return borde.map(([x, y, nx, ny]) => { const l = 10 + r() * 34, w = 6 + r() * 10, tx = -ny, ty = nx, c = (r() - 0.5) * 14;
    return `<polygon points="${(x - tx * w).toFixed(0)},${(y - ty * w).toFixed(0)} ${(x + tx * w).toFixed(0)},${(y + ty * w).toFixed(0)} ${(x + nx * l + tx * c).toFixed(0)},${(y + ny * l + ty * c).toFixed(0)}"/>`; }).join('');
})();
// v0.9 (punto 13): el vidrio por etapas con las imágenes de Agustín (referencias_v09: 07 pocas grietas → 08 rajado →
// 09 astillas en el borde), en cabina/img/vidrio_etapa1-3.png (achicadas y con el negro pasado a transparente). Las
// imágenes son de 1024 × 1536 con el arco entre x 72–952 e y 8–1536: acá se estiran para que su arco caiga en el del espejo.
const VIDRIO_IMG = { x: -8.5, y: 28.8, w: 377, h: 611 };
// v0.10 (O10-31): la etapa 1 (la del golpe de ella) está partida en 3 cuñas alrededor del impacto, una por rama: al
// arreglar cada grieta se va borrando SU parte de la imagen (antes se bajaba la opacidad de toda la imagen junta).
// Cuñas en grados (0 = derecha, 90 = abajo), alrededor de GOLPE1: rama 1 arriba a la izquierda, rama 2 a la izquierda
// y abajo, rama 3 arriba y a la derecha.
const CUNAS = [[-160, -105], [90, 200], [-105, 90]];
const cuna = ([a0, a1]) => { const pts = [`${GOLPE1.x},${GOLPE1.y}`]; for (let a = a0; a <= a1 + 0.1; a += 5) pts.push(`${(GOLPE1.x + Math.cos(a * Math.PI / 180) * 1500).toFixed(0)},${(GOLPE1.y + Math.sin(a * Math.PI / 180) * 1500).toFixed(0)}`); return pts.join(' '); };
const IMG_ETAPA = n => `href="cabina/img/vidrio_etapa${n}.png" x="${VIDRIO_IMG.x}" y="${VIDRIO_IMG.y}" width="${VIDRIO_IMG.w}" height="${VIDRIO_IMG.h}" preserveAspectRatio="none"`;
const ETAPAS = `<defs>${CUNAS.map((c, i) => `<clipPath id="cabCuna${i}"><polygon points="${cuna(c)}"/></clipPath>`).join('')}</defs><g class="etapas">` +
  `<g class="etapa e1">${CUNAS.map((c, i) => `<image class="parte p${i}" clip-path="url(#cabCuna${i})" ${IMG_ETAPA(1)}/>`).join('')}</g>` +
  [2, 3].map(n => `<image class="etapa e${n}" ${IMG_ETAPA(n)}/>`).join('') + '</g>';
// v0.10 (O10-31): dónde se le pasa la mano a cada grieta, bien separados (antes eran puntos cerca del impacto y el
// círculo saltaba de uno a otro). En el cuadro de 360 × 640 sin dar vuelta; se arreglan en este orden.
const PUNTOS_GRIETA = [{ x: 150, y: 250 }, { x: 80, y: 430 }, { x: 290, y: 205 }];
const MARCO = `<svg class="capa" viewBox="0 0 360 640" preserveAspectRatio="none">
  <defs><linearGradient id="cabMarcoPlata" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f949a"/><stop offset=".3" stop-color="#383b40"/><stop offset=".55" stop-color="#a3a8ad"/><stop offset="1" stop-color="#26282c"/></linearGradient>
  <clipPath id="cabVidrio"><path d="M18 640 L18 165 Q18 32 180 32 Q342 32 342 165 L342 640 Z"/></clipPath></defs>
  <g class="vidrio" clip-path="url(#cabVidrio)">
    <path class="reflejo" d="M18 330 L150 20 L190 20 L18 420 Z" fill="#fff" opacity=".03"/>
    <g class="grietas">${IMPACTO.map((m, i) => `<g class="impacto i${i + 1}" transform="translate(${m.x} ${m.y})">${m.d}</g>`).join('')}</g>
    <g class="astillas">${ASTILLAS}</g>
    ${ETAPAS}
  </g>
  <!--ARCO--><image href="cabina/img/fondo_arco.png" x="0" y="0" width="360" height="640" preserveAspectRatio="none"/><!--/ARCO--></svg>`;
// v0.8: el marco es el arco de la habitación de Agustín (render de entorno.blend), antes uno plateado dibujado acá
// v0.7 (23/11, "que tiesme salga del propio espejo"): el mismo marco ya estallado (sin grietas, con las astillas) como
// dibujo suelto. Cuando ella sale, el escenario lo pinta en el FONDO y esta capa se esconde: así el marco queda detrás
// de ella y se la ve cruzarlo (esta capa va siempre delante de la imagen 3D).
// v0.9: las astillas son la imagen de la ref 09: el escenario la pinta con el arco (dentro de un svg pasado a imagen no carga)
const MARCO_ATRAS = '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280"></svg>';
const SABANA = `<svg class="capa" viewBox="0 0 360 640" preserveAspectRatio="none">
  <defs>
    <linearGradient id="cabSabana" x1="0" x2="1"><stop offset="0" stop-color="#6c6963"/><stop offset=".12" stop-color="#94918a"/><stop offset=".22" stop-color="#75726c"/><stop offset=".38" stop-color="#9c9890"/><stop offset=".5" stop-color="#7b7871"/><stop offset=".64" stop-color="#99958d"/><stop offset=".78" stop-color="#726f69"/><stop offset=".9" stop-color="#908c84"/><stop offset="1" stop-color="#64615c"/></linearGradient>
    <linearGradient id="cabSabanaSombra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
  </defs>
  <g class="tela">
    <path d="M2 6 Q180 36 358 6 L360 300 L360 660 L0 660 L0 300 Z" fill="url(#cabSabana)"/>
    <path d="M2 6 Q180 36 358 6 L360 300 L360 660 L0 660 L0 300 Z" fill="url(#cabSabanaSombra)"/>
    <g fill="none" stroke="#3f3d39" stroke-opacity=".45" stroke-width="2.4">
      <path d="M70 26 Q84 300 66 660"/><path d="M180 36 Q168 330 188 660"/><path d="M292 26 Q280 300 298 660"/>
      <path d="M2 6 Q100 110 180 36"/><path d="M180 36 Q262 110 358 6"/>
    </g>
    <ellipse cx="6" cy="8" rx="3" ry="3" fill="#888"/><ellipse cx="354" cy="8" rx="3" ry="3" fill="#888"/>
  </g></svg>`;
const romper = (s, k) => [...s].map(c => (c !== ' ' && Math.random() < k ? SIMBOLOS[Math.random() * SIMBOLOS.length | 0] : c)).join('');

export function crearPantalla(api, guion) {
  const $ = id => document.getElementById(id);
  const vista = api.renderer.domElement, cab = $('cab');
  const q = (el, sel) => el.querySelector(sel);
  const el = {
    titulo: $('cabTitulo'), ind: $('cabIndicador'), est: $('cabEstatua'), pun: $('cabPuntaje'), vin: $('cabVineta'),
    negro: $('cabNegro'), ojo: $('cabOjo'), sonido: $('cabSonido'), panel: $('cabPanel'), ruido: $('cabRuido'), hilos: $('cabHilos'),
  };
  const pausa = Object.assign(document.createElement('div'), { id: 'cabPausa', textContent: '⏸ PAUSA (Espacio sigue)' });
  document.body.appendChild(pausa);
  const dpr = Math.min(devicePixelRatio, 2);
  let rect = { l: -1, t: -1, w: 0, h: 0 };

  // ---------------------------------------------------------------- encima de la imagen 9:16
  function acomodar() {
    const l = parseFloat(vista.style.left) || 0, t = parseFloat(vista.style.top) || 0, w = vista.clientWidth, h = vista.clientHeight;
    if (l === rect.l && t === rect.t && w === rect.w && h === rect.h) return;
    rect = { l, t, w, h };
    Object.assign(cab.style, { left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px' });
    cab.style.setProperty('--u', (h / 100) + 'px');
    for (const c of [el.ruido, el.hilos]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  }

  // ---------------------------------------------------------------- título (Espera)
  // v0.6: letra fina de un solo color (antes, cada letra de un color y saltando)
  q(el.titulo, '.logo').textContent = guion.titulo.logo;
  q(el.titulo, '.sub').textContent = guion.titulo.sub;
  q(el.titulo, '.pasa').textContent = guion.titulo.pasa;
  const titulo = on => el.titulo.classList.toggle('visible', on);

  // ---------------------------------------------------------------- indicadores (aparte del diálogo)
  // v0.10 (O10-30): al sacarla, la placa se achica (100 → 0) en vez de desaparecer de golpe
  let indSale = 0;
  function indicador(o) {
    cab.classList.toggle('conIndicador', !!o); // el cartel del teatro está en el mismo lugar: se corre mientras tanto
    clearTimeout(indSale);
    if (!o) {
      if (!el.ind.classList.contains('visible')) return;
      el.ind.classList.add('sale'); indSale = setTimeout(() => el.ind.classList.remove('visible', 'sale'), 300);
      return;
    }
    el.ind.classList.remove('sale');
    q(el.ind, '.icono').innerHTML = dibujoIcono(o.icono);
    q(el.ind, '.texto').innerHTML = (o.encabezado ? `<small>${o.encabezado}</small>` : '') + (o.texto || '') + (o.ayuda ? `<em>${o.ayuda}</em>` : '');
    marca('');
    el.ind.classList.remove('visible'); void el.ind.offsetWidth; el.ind.classList.add('visible');
  }
  function marca(m) {
    const mk = q(el.ind, '.marca');
    mk.textContent = m; mk.className = 'marca' + (m === '✔' ? ' ok' : m ? ' no' : '');
  }
  let estTimerGlitch = false, estSale = 0;
  // v0.8: "¡ESTATUA!" y la cuenta se van por tramos de opacidad (juego viejo), no de golpe ni con un fundido suave
  function estatua(cartel, timer, { roto = false } = {}) {
    if (cartel === null && timer === null) {
      if (!el.est.classList.contains('visible') || el.est.classList.contains('sale')) return;
      el.est.classList.add('sale'); clearTimeout(estSale);
      estSale = setTimeout(() => el.est.classList.remove('visible', 'sale'), 640);
      return;
    }
    clearTimeout(estSale); el.est.classList.remove('sale');
    if (cartel !== undefined) {
      const c = q(el.est, '.cartel');
      if (c.textContent !== (cartel || '')) { c.textContent = cartel || ''; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
    }
    if (timer !== undefined) {
      const tm = q(el.est, '.timer'), nuevo = timer === null ? '' : String(timer);
      if (tm.textContent !== nuevo) { tm.textContent = nuevo; tm.classList.remove('pop'); void tm.offsetWidth; tm.classList.add('pop'); }
    }
    q(el.est, '.timer').classList.toggle('vacio', timer === null || timer === '');
    estTimerGlitch = roto;
    el.est.classList.toggle('roto', roto);
    el.est.classList.add('visible');
  }
  function puntaje(num, txt) {
    if (num === null) { el.pun.classList.remove('visible'); return; }
    q(el.pun, '.num').textContent = num; q(el.pun, '.txt').textContent = txt || '';
    el.pun.classList.remove('visible'); void el.pun.offsetWidth; el.pun.classList.add('visible');
  }

  // ---------------------------------------------------------------- viñeta de diálogo (solo mientras alguien habla)
  // (la viñeta usa el reloj de la cabina, que se frena con la pausa: lo pasa el director en cada cuadro)
  let ahora = 0;
  const vin = { texto: '', t0: 0, dur: 0, hasta: 0, roto: false };
  // v0.10 (O10-13): cuando habla Richie, su cabeza animada va a la derecha de la placa, con un destello difuminado detrás
  const vinRichie = q(el.vin, '.richieVin');
  // v0.11 (R01-05): la placa ENTRA desde abajo (fuera de cuadro) solo con el primer diálogo de cada bloque: al empezar
  // una escena (vinetaBloque) o si ya se había ido. Entre frases seguidas queda quieta (se queda 1,5 s después de cada
  // frase) y cambia solo el texto. Al irse, sale para abajo. vineta.alEntrar = el sonido fx-placa (lo pone el director).
  let vinVisible = false, vinBloque = true, vinSale = 0;
  function vineta(quien, texto, dur, { roto = false, oscura = false } = {}) {
    const nueva = guion.v011?.placa !== false; // false = como la v0.10: entra con cada frase y se va a los 0,45 s
    const entra = !vinVisible || vinBloque || !nueva;
    vinBloque = false; clearTimeout(vinSale);
    el.vin.className = `visible entra ${quien}${oscura ? ' oscura' : ''}`; // (mismas clases de animación: no se repite)
    if (entra) { el.vin.classList.remove('visible'); void el.vin.offsetWidth; el.vin.classList.add('visible'); vineta.alEntrar?.(); }
    vinVisible = true;
    if (vinRichie && quien === 'richie' && vinRichie.paused) vinRichie.play().catch(() => {});
    q(el.vin, '.quien').textContent = quien === 'tiesme' ? 'Tiesme' : 'Richie'; // v0.12 (punto 7): los dos con mayúscula inicial
    Object.assign(vin, { texto, t0: ahora, dur: dur * 1000, hasta: ahora + dur * 1000 + (nueva ? 1500 : 450), roto });
    q(el.vin, '.texto').textContent = '';
  }
  const sinVineta = () => {
    vin.hasta = 0; if (!vinVisible) return;
    vinVisible = false; el.vin.classList.add('sale'); clearTimeout(vinSale);
    vinSale = setTimeout(() => el.vin.classList.remove('visible', 'sale', 'entra'), guion.v011?.placa !== false ? 320 : 0);
  };
  const vinetaBloque = () => { vinBloque = true; };

  // ---------------------------------------------------------------- negro, ojo, temblor, glitch
  function negro(op, seg = 1) { el.negro.style.transition = `opacity ${seg}s ease`; el.negro.style.opacity = op; }
  const ojo = on => el.ojo.classList.toggle('visible', on);
  const ojoX = x => { q(el.ojo, '.iris').style.transform = `translate(${(x * 32).toFixed(1)}%, 0)`; };
  let temblorHasta = 0, temblorPx = 0;
  const temblor = (seg = 0.15, px = 10) => { temblorHasta = performance.now() + seg * 1000; temblorPx = px; };
  let glitchK = 0, prBase = 0, pixHasta = 0, pixT0 = 0, pixNivel = 1;
  // v0.9 (punto 9): el pixelado entra y sale por escalones (antes se prendía y apagaba de golpe, muy grueso)
  const PIX = [0.4, 0.2, 0.11, 0.07, 0.11, 0.2, 0.4];
  const glitch = k => { glitchK = k; };
  const rc = el.ruido.getContext('2d');
  function dibujarRuido() {
    rc.clearRect(0, 0, el.ruido.width, el.ruido.height);
    if (glitchK <= 0.01) return;
    const W = el.ruido.width, H = el.ruido.height;
    const n = Math.round(glitchK * 10 * Math.random());
    for (let i = 0; i < n; i++) {
      const y = Math.random() * H, h = (2 + Math.random() * 28) * dpr;
      rc.fillStyle = ['rgba(255,0,80,.35)', 'rgba(0,255,220,.3)', 'rgba(255,255,255,.25)', 'rgba(0,0,0,.6)', 'rgba(80,0,255,.3)'][Math.random() * 5 | 0];
      rc.fillRect(Math.random() < 0.6 ? 0 : Math.random() * W * 0.6, y, W * (0.3 + Math.random() * 0.7), h);
    }
    if (Math.random() < glitchK * 0.25) {
      rc.font = `${Math.round(H * 0.035)}px ui-monospace, monospace`; rc.fillStyle = 'rgba(120,255,120,.85)';
      rc.fillText(romper('ERROR 0x' + (Math.random() * 1e8 | 0).toString(16) + ' control_perdido', 0.3), W * 0.05 * Math.random(), H * Math.random());
    }
    rc.fillStyle = `rgba(0,0,0,${0.12 * glitchK})`;
    for (let y = 0; y < H; y += 4 * dpr) rc.fillRect(0, y, W, dpr);
  }

  // ---------------------------------------------------------------- panel de quien atiende
  let panelOn = false;
  const panel = on => { panelOn = on ?? !panelOn; el.panel.classList.toggle('visible', panelOn); return panelOn; };
  const panelHTML = html => { if (panelOn) el.panel.innerHTML = html; };
  const verPausa = on => pausa.classList.toggle('visible', on);
  const sonidoAviso = on => el.sonido.classList.toggle('visible', on);

  // ---------------------------------------------------------------- cada cuadro
  function cuadro(tMs) {
    ahora = tMs;
    acomodar();
    // viñeta: el texto se escribe al ritmo de la voz
    if (vin.hasta) {
      const now = ahora;
      if (now > vin.hasta) sinVineta();
      else {
        const k = Math.min(1, (now - vin.t0) / Math.max(1, vin.dur * 0.92));
        let s = vin.texto.slice(0, Math.ceil(vin.texto.length * k));
        if (vin.roto) s = romper(s, 0.18 + 0.2 * Math.random()) + (Math.random() < 0.3 ? SIMBOLOS[Math.random() * 10 | 0] : '');
        q(el.vin, '.texto').textContent = s;
      }
    }
    if (estTimerGlitch && Math.random() < 0.3) q(el.est, '.timer').style.opacity = Math.random() < 0.5 ? 0.15 : 1;
    // glitch y temblor: se mueven juntos la imagen y las capas
    let tx = 0, ty = 0, sk = 0, filtro = '';
    if (glitchK > 0.01 && Math.random() < glitchK * 0.45) {
      tx = (Math.random() - 0.5) * 40 * glitchK; sk = (Math.random() - 0.5) * 8 * glitchK;
      filtro = `hue-rotate(${(Math.random() * 360) | 0}deg) saturate(${1 + Math.random() * 3 * glitchK}) contrast(${1 + Math.random() * glitchK})`;
      if (Math.random() < 0.2 * glitchK) filtro += ' invert(1)';
    }
    if (performance.now() < temblorHasta) { tx += (Math.random() - 0.5) * temblorPx * 2; ty += (Math.random() - 0.5) * temblorPx * 2; }
    const tr = tx || ty || sk ? `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) skewX(${sk.toFixed(2)}deg)` : '';
    vista.style.transform = tr; cab.style.transform = tr;
    // chat 5: el filtro de base (el gris del mute, data-filtro) se suma al del glitch; antes este lo pisaba cada cuadro
    vista.style.filter = ((vista.dataset.filtro || '') + ' ' + filtro).trim();
    // pixelado: se dibuja con muy pocos píxeles y se agranda sin suavizar
    const tp = performance.now(), pix = tp < pixHasta, R = api.renderer;
    if (pix) {
      const nv = PIX[Math.min(PIX.length - 1, Math.floor((tp - pixT0) / (pixHasta - pixT0) * PIX.length))];
      if (!prBase) { prBase = R.getPixelRatio(); vista.style.imageRendering = 'pixelated'; pixNivel = 1; }
      if (nv !== pixNivel) { pixNivel = nv; R.setPixelRatio(prBase * nv); }
    } else if (prBase) { R.setPixelRatio(prBase); prBase = 0; pixNivel = 1; vista.style.imageRendering = ''; }
    dibujarRuido();
  }

  // ================================================================ v0.2: teatrito, puntero, botones, anillos, críptico
  const mk = (id, html = '') => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; cab.appendChild(d); return d; };
  const ANILLO = '<svg viewBox="0 0 100 100"><circle class="fondo" cx="50" cy="50" r="44"/><circle class="carga" cx="50" cy="50" r="44"/></svg>';
  const v2 = {
    marco: mk('cabMarco', MARCO),
    foco: mk('cabFoco'),
    // v0.12 (05/12, Agustín): el telón es su video "INICIO CORTINA 01" (4 s en loop, sin sonido) en vez de la sábana (SABANA
    // queda arriba sin usar). Inicio, final y cuando ella se va del espejo usan este mismo telón.
    telon: mk('cabTelon', '<div class="tela"><video class="cortina" src="cabina/img/cortina_inicio_01.mp4" autoplay loop muted playsinline preload="auto"></video></div>'),
    cartel: mk('cabCartel', '<div class="txt"></div>'),
    medidor: mk('cabMedidor', '<div class="txt"></div><div class="barra"><i></i></div><div class="gran"></div>'),
    anillo: mk('cabAnillo', ANILLO + '<div class="icono"></div>'),
    botones: mk('cabBotones'),
    cript: mk('cabCriptico', '<div class="pista"></div><div class="huecos"></div>'),
    selfie: mk('cabSelfie', '<div class="txt"></div><div class="qr"></div><div class="arroba"></div>'),
    puntero: mk('cabPuntero'),
  };
  // el marco y el telón van delante de tiesme pero detrás de los carteles (orden: marco, foco, telón)
  // v0.9 (punto 8): el oscurecido (foco) va DETRÁS del marco: orden foco, marco, telón
  cab.insertBefore(v2.telon, el.titulo); cab.insertBefore(v2.marco, v2.telon); cab.insertBefore(v2.foco, v2.marco);
  // telon(true) abierto · telon(false) cerrado · telon('rendija') apenas abierto (para asomarse).
  // v0.6 el telón es la sábana del espejo: cerrada lo tapa, rendija se levanta desde abajo, abierta cae al piso y al
  // cerrarse sube sola (cabina.css)
  let pausaCortina = 0;
  const telon = (estado, seg = 1.6) => {
    v2.telon.style.setProperty('--seg', seg + 's'); v2.telon.classList.toggle('abierto', estado === true); v2.telon.classList.toggle('rendija', estado === 'rendija');
    // v0.12: el video de la cortina corre solo mientras se ve (abierta del todo, se pausa al terminar de subir)
    const vc = v2.telon.querySelector('video'); clearTimeout(pausaCortina);
    if (vc) { if (estado === true) pausaCortina = setTimeout(() => vc.pause(), seg * 1000 + 100); else vc.play().catch(() => {}); }
  };
  // ---------------------------------------------------------------- v0.7: el vidrio del espejo
  // grietas(0) sano · grietas(1, {x, y}) el golpe de tiesme (x, y de 0 a 1: dónde pegó) · grietas(2) y grietas(3) los
  // golpes de la persona · estallar() el vidrio se va (quedan las astillas) · reparar(i) cierra la rama i (0 a 2) del
  // golpe de tiesme, en dorado · puntosGrieta() dónde está cada rama en la pantalla (0 a 1), para pasarle la mano
  const destello = mk('cabDestello');
  const vid = { nivel: 0, x: IMPACTO[0].x, y: IMPACTO[0].y, reparadas: new Set(), vuelta: false };
  const etapa1 = q(v2.marco, '.e1');
  const imp = [1, 2, 3].map(n => q(v2.marco, '.i' + n));
  function grietas(nivel, en) {
    // v0.9: el golpe cae siempre en el impacto de la imagen (abajo a la derecha, o a la izquierda si pegó de ese lado)
    if (en) { vid.vuelta = en.x < 0.5; vid.x = vid.vuelta ? 360 - GOLPE1.x : GOLPE1.x; vid.y = GOLPE1.y; }
    if (nivel === 0) vid.vuelta = false;
    etapa1.setAttribute('transform', vid.vuelta ? 'translate(360 0) scale(-1 1)' : '');
    etapa1.style.opacity = '';
    if (nivel === 0 || en) imp[0].setAttribute('transform', `translate(${nivel === 0 ? IMPACTO[0].x : vid.x.toFixed(0)} ${nivel === 0 ? IMPACTO[0].y : vid.y.toFixed(0)})`);
    if (nivel === 0) { vid.x = IMPACTO[0].x; vid.y = IMPACTO[0].y; }
    if (nivel === 0 || nivel > vid.nivel) { vid.reparadas.clear(); imp[0].classList.remove('cerrado'); for (const g of v2.marco.querySelectorAll('.rama, .parte')) g.classList.remove('reparada'); }
    vid.nivel = nivel;
    imp.forEach((g, i) => g.classList.toggle('on', nivel > i));
    v2.marco.classList.remove('estallado'); v2.marco.classList.toggle('sano', nivel === 0);
    for (const n of [1, 2, 3]) v2.marco.classList.toggle('v' + n, nivel === n);
  }
  function reparar(i) {
    vid.reparadas.add(i); q(v2.marco, '.r' + (i + 1))?.classList.add('reparada');
    q(etapa1, '.p' + i)?.classList.add('reparada'); // v0.10 (O10-31): se borra la parte de la imagen de esa grieta
    if (vid.reparadas.size >= RAMAS.length) q(v2.marco, '.i1 .centro')?.parentNode.classList.add('cerrado');
  }
  // v0.9 (punto 12): el espejo es fijo (no se sacude la imagen): un blanco que va de 100 a 0 y un ícono de golpe de
  // historieta donde pegó, que se desvanece. p = { x, y } de 0 a 1 (sin p: en el impacto del vidrio)
  const golpeIc = mk('cabGolpe', '<svg viewBox="-50 -50 100 100"><polygon class="out" points="' + estrella(13, 48, 22) + '"/><polygon class="in" points="' + estrella(13, 30, 13) + '"/></svg>');
  function golpe(p, { fuerte = 1 } = {}) {
    const x = p ? p.x : vid.x / 360, y = p ? p.y : vid.y / 640;
    Object.assign(golpeIc.style, { left: (x * 100).toFixed(1) + '%', top: (y * 100).toFixed(1) + '%' });
    golpeIc.style.setProperty('--s', fuerte.toFixed(2)); golpeIc.style.setProperty('--r', ((Math.random() - 0.5) * 40).toFixed(0) + 'deg');
    // v0.12 (pedido 05/12 06:55, punto 3): sin el ícono de historieta (la estrella amarilla); quedan el destello y las grietas
    for (const d of [destello]) { d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); }
  }
  function estallar() {
    v2.marco.classList.add('estallado'); vid.nivel = 4;
    for (const n of [1, 2, 3]) v2.marco.classList.remove('v' + n);
    destello.classList.remove('on'); void destello.offsetWidth; destello.classList.add('on');
  }
  // ---------------------------------------------------------------- v0.7: las cajas (el juego del final de Richie)
  // cajas({ riel: [y0, y1], cajas: [{ x, y, k, llena, dentro, falla }], piezas: [{ x, y, agarrada, encajada }] }) las
  // dibuja (x, y de 0 a 1); cajas(null) las saca. Dos cajas fijas y dos cuadrados que suben y bajan por un riel. En
  // cada caja: dentro = el cuadrado está pasando por ella (se ilumina) · falla = la mano entró a destiempo (rojo) ·
  // k = cuánto va de sostener la mano, de 0 a 1 (se llena desde abajo) · llena = ya está trabado.
  const cj = mk('cabCajas', '<div class="riel"></div><div class="riel"></div><div class="caja"></div><div class="caja"></div><div class="pieza"></div><div class="pieza"></div>');
  const pct = v => (v * 100).toFixed(1) + '%';
  function cajas(o) {
    cj.classList.toggle('visible', !!o);
    if (!o) return;
    const cs = cj.querySelectorAll('.caja'), ps = cj.querySelectorAll('.pieza'), rs = cj.querySelectorAll('.riel');
    o.cajas.forEach((c, i) => {
      if (!cs[i]) return;
      cs[i].style.left = pct(c.x); cs[i].style.top = pct(c.y); cs[i].style.setProperty('--k', (c.k || 0).toFixed(3));
      cs[i].classList.toggle('llena', !!c.llena); cs[i].classList.toggle('dentro', !!c.dentro && !c.llena); cs[i].classList.toggle('falla', c.falla > 0);
      if (rs[i]) { rs[i].style.display = o.riel ? '' : 'none'; if (o.riel) { rs[i].style.left = pct(c.x); rs[i].style.top = pct(o.riel[0]); rs[i].style.height = pct(o.riel[1] - o.riel[0]); } }
    });
    o.piezas.forEach((p, i) => {
      if (!ps[i]) return;
      ps[i].style.left = pct(p.x); ps[i].style.top = pct(p.y); ps[i].style.setProperty('--k', (p.k || 0).toFixed(2));
      ps[i].classList.toggle('agarrada', !!p.agarrada); ps[i].classList.toggle('encajada', !!p.encajada);
    });
  }
  // ---------------------------------------------------------------- v0.7: cortar (el último juego del final de Richie)
  // volando([{ x, y, tam, rot, estado, op, golpe }]) dibuja los cuadrados que vuelan (x, y de 0 a 1; tam en anchos de
  // pantalla; rot en grados; estado: '' entero · 'mitad' una mitad ya cortada · 'grande' el del final; op = opacidad;
  // golpe = de 0 a 1, el sacudón del grande cuando lo cortan). Van dentro del espejo: detrás del marco.
  const vol = mk('cabVolando'); cab.insertBefore(vol, v2.marco);
  function volando(lista) {
    while (vol.children.length < lista.length) vol.appendChild(document.createElement('i'));
    for (let i = 0; i < vol.children.length; i++) {
      const el = vol.children[i], o = lista[i];
      if (!o) { el.style.display = 'none'; continue; }
      el.style.display = ''; el.style.left = pct(o.x); el.style.top = pct(o.y); el.style.width = pct(o.tam); el.className = o.estado || '';
      el.style.opacity = o.op ?? 1; el.style.setProperty('--r', (o.rot || 0).toFixed(0) + 'deg'); el.style.setProperty('--g', (o.golpe || 0).toFixed(2));
    }
  }
  // estela([rastroMano0, rastroMano1]): la línea que deja cada mano al cortar (rastro = [{ x, y, v }], v = velocidad)
  const est = mk('cabEstela', '<svg class="capa" viewBox="0 0 100 177.78" preserveAspectRatio="none"><polyline/><polyline/></svg>');
  cab.insertBefore(est, v2.marco);
  function estela(rastros) {
    est.querySelectorAll('polyline').forEach((pl, i) => {
      const r = rastros?.[i] || [];
      pl.setAttribute('points', r.map(p => `${(p.x * 100).toFixed(1)},${(p.y * 177.78).toFixed(1)}`).join(' '));
      pl.style.opacity = r.length > 1 ? Math.min(1, r[r.length - 1].v / 1.1).toFixed(2) : 0;
    });
  }
  // festejo(): estalla una lluvia de cuadraditos dorados desde el centro (va detrás de la sábana: cae sobre el festejo)
  const fest = mk('cabFestejo'); cab.insertBefore(fest, v2.telon);
  let festT = 0;
  function festejo(n = 54) {
    fest.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i'), a = Math.random() * Math.PI * 2, r = 18 + Math.random() * 52;
      for (const [k, v] of Object.entries({ '--dx': (Math.cos(a) * r * 0.62).toFixed(1), '--dy': (Math.sin(a) * r - 8 + Math.random() * 30).toFixed(1), '--s': (1.2 + Math.random() * 2.6).toFixed(1),
        '--r': Math.round((Math.random() * 2 - 1) * 540) + 'deg', '--t': (1.1 + Math.random() * 1.1).toFixed(2) + 's', '--c': ['#e6bd6a', '#c9a25a', '#f1ece2', '#d6e4ff'][i % 4] })) el.style.setProperty(k, v);
      fest.appendChild(el);
    }
    clearTimeout(festT); festT = setTimeout(() => { fest.innerHTML = ''; }, 2600);
  }
  // marcoAtras(true): esconde el marco de adelante y devuelve su dibujo, para que el escenario lo pinte en el fondo
  // (ella sale del espejo y lo cruza); marcoAtras(false) lo vuelve a poner adelante
  const marcoAtras = on => { v2.marco.style.visibility = on ? 'hidden' : ''; return on ? MARCO_ATRAS : null; };
  // v0.10: puntos fijos y separados (PUNTOS_GRIETA), dados vuelta si ella pegó del otro lado; actual = la que sigue
  const puntosGrieta = () => { const ps = PUNTOS_GRIETA.map((p, i) => ({ i, x: (vid.vuelta ? 360 - p.x : p.x) / 360, y: p.y / 640, reparada: vid.reparadas.has(i) })); const a = ps.find(p => !p.reparada); if (a) a.actual = true; return ps; };
  function cartel(texto, { brilla = false } = {}) {
    if (texto === null) { v2.cartel.classList.remove('visible'); return; }
    q(v2.cartel, '.txt').textContent = texto; v2.cartel.classList.add('visible'); v2.cartel.classList.toggle('brilla', brilla);
  }
  // foco: se oscurece todo menos un círculo (x, y de 0 a 1); null lo saca
  function foco(p, radio = 0.18, oscuro = 0.72) {
    if (!p) { v2.foco.style.opacity = 0; return; }
    v2.foco.style.background = `radial-gradient(circle at ${(p.x * 100).toFixed(1)}% ${(p.y * 100).toFixed(1)}%, transparent ${radio * 100}%, rgba(0,0,0,${oscuro}) ${(radio + 0.12) * 100}%)`;
    v2.foco.style.opacity = 1;
  }
  // v0.9 (puntos 6 y 7): la placa entra creciendo (0 → 100 %) la primera vez que se muestra y, al sacarla, se achica
  // (100 → 0) y desaparece. salio(): la barra se pone verde, se va, y "¡SALIÓ!" ocupa toda la placa.
  let medSale = 0, medSalio = 0;
  function medidor(k, texto = '') {
    const m = v2.medidor;
    if (k === null) {
      clearTimeout(medSalio);
      if (!m.classList.contains('visible') || m.classList.contains('sale')) return;
      m.classList.add('sale'); clearTimeout(medSale);
      medSale = setTimeout(() => m.classList.remove('visible', 'sale', 'entra', 'lleno', 'salio'), 420);
      return;
    }
    if (m.classList.contains('salio')) return; // ya dice ¡SALIÓ!
    clearTimeout(medSale);
    if (!m.classList.contains('visible') || m.classList.contains('sale')) { m.classList.remove('sale', 'entra'); void m.offsetWidth; m.classList.add('entra'); }
    m.classList.add('visible'); m.classList.toggle('lleno', k >= 0.999);
    q(v2.medidor, 'i').style.width = (Math.max(0, Math.min(1, k)) * 100).toFixed(0) + '%';
    q(v2.medidor, '.txt').textContent = texto;
  }
  function salio(texto = '¡SALIÓ!') {
    const m = v2.medidor;
    medidor(1, 'encaje 100%'); m.classList.add('lleno');
    q(m, '.gran').textContent = texto;
    clearTimeout(medSalio); medSalio = setTimeout(() => m.classList.add('salio'), 650);
  }
  const cargar = (svgPadre, k) => { svgPadre.style.setProperty('--k', Math.max(0, Math.min(1, k)).toFixed(3)); const c = q(svgPadre, '.carga'); c.style.strokeDashoffset = (276.5 * (1 - Math.max(0, Math.min(1, k)))).toFixed(1); };
  // anillo sobre el cuerpo (consignas): { x, y, icono, k } o null
  function anillo(o) {
    if (!o) { v2.anillo.classList.remove('visible', 'ok'); return; }
    v2.anillo.classList.add('visible'); v2.anillo.classList.toggle('ok', o.k >= 1);
    Object.assign(v2.anillo.style, { left: (o.x * 100).toFixed(1) + '%', top: (o.y * 100).toFixed(1) + '%' });
    const ic = q(v2.anillo, '.icono'); if (ic.dataset.de !== (o.icono || '')) { ic.innerHTML = dibujoIcono(o.icono); ic.dataset.de = o.icono || ''; }
    cargar(v2.anillo, o.k);
  }
  // botones que se eligen con la mano (o con el mouse para probar): [{ id, texto, icono }]
  // v0.10 (O10-07, O10-25, O10-29): los botones entran creciendo desde escala 0 (cabina.css) y, al elegir uno,
  // botonesSalir(id) lo agranda un poco y lo lleva a escala 0 (los otros se achican); botones(null) los saca de una.
  let clic = null;
  function botones(lista, { donde = 'abajo' } = {}) {
    v2.botones.innerHTML = ''; v2.botones.className = lista ? 'visible ' + donde : ''; clic = null;
    for (const b of lista || []) {
      const d = document.createElement('div'); d.className = 'boton' + (b.clase ? ' ' + b.clase : '') + (b.icono ? '' : ' sinIcono'); d.dataset.id = b.id;
      d.innerHTML = ANILLO + (b.icono ? `<div class="icono">${dibujoIcono(b.icono)}</div>` : '') + `<div class="txt">${b.texto}</div><i class="brillo"></i>`;
      d.addEventListener('pointerdown', e => { e.stopPropagation(); clic = b.id; });
      v2.botones.appendChild(d);
    }
  }
  // qué botón está debajo del puntero (x, y de 0 a 1) y llenar su anillo
  // v0.11 (R01-03, probado): además del margen, el botón sigue "elegido" 0,15 s después de que la mano sale (como la
  // manito del cursor). Sin esto, con la mano temblando en el borde, el botón se agrandaba y achicaba varias veces.
  let bUlt = null, bUltT = 0;
  function botonEn(x, y, margen = 0) {
    const id = botonEn0(x, y, margen), t = performance.now();
    if (id) { bUlt = id; bUltT = t; return id; }
    if (margen && bUlt && t - bUltT < 150 && v2.botones.querySelector(`.boton[data-id="${bUlt}"]`)) return bUlt;
    return null;
  }
  function botonEn0(x, y, margen = 0) { // v0.11 (R01-03): margen (fracción del ancho) para salir de un botón sin titilar
    const r = cab.getBoundingClientRect(), m = margen * r.width, px = r.left + x * r.width, py = r.top + y * r.height;
    if (m) for (const d of v2.botones.querySelectorAll('.boton')) {
      const b = d.getBoundingClientRect();
      if (d.classList.contains('sobre') && px >= b.left - m && px <= b.right + m && py >= b.top - m && py <= b.bottom + m) return d.dataset.id;
    }
    for (const d of v2.botones.querySelectorAll('.boton')) {
      const b = d.getBoundingClientRect();
      if (px >= b.left && px <= b.right && py >= b.top && py <= b.bottom) return d.dataset.id;
    }
    return null;
  }
  function cargaBoton(id, k) {
    for (const d of v2.botones.querySelectorAll('.boton')) {
      const es = d.dataset.id === id;
      d.classList.toggle('sobre', es && k > 0); cargar(d, es ? k : 0);
    }
  }
  function botonesSalir(id) {
    for (const d of v2.botones.querySelectorAll('.boton')) d.classList.add(d.dataset.id === id ? 'elegido' : 'fuera');
  }
  const tomarClic = () => { const c = clic; clic = null; return c; };
  // ---------------------------------------------------------------- v0.10: cartel grande en el medio (O10-06)
  // grande(texto, icono) como el ¡ESTATUA! (letra VCR), con un ícono arriba; grande(null) lo saca achicándose
  const gr = mk('cabGrande', '<div class="icono"></div><div class="txt"></div>');
  let grSale = 0;
  // v0.11 (R01-09): el texto y el ícono entran por escala 0→100 % (CSS); con maquina: true el texto se escribe letra a
  // letra (guion.auriculares.maquina). Después el ícono sigue flotando como antes.
  let grMaq = null;
  function grande(texto, icono, { maquina = false } = {}) {
    clearTimeout(grSale); clearInterval(grMaq);
    if (texto === null) { if (gr.classList.contains('visible')) { gr.classList.add('sale'); grSale = setTimeout(() => gr.classList.remove('visible', 'sale', 'maquina'), 350); } return; }
    q(gr, '.icono').innerHTML = icono ? dibujoIcono(icono) : '';
    const t = q(gr, '.txt'); t.textContent = maquina ? '' : texto;
    gr.classList.toggle('maquina', !!maquina);
    gr.classList.remove('sale', 'visible'); void gr.offsetWidth; gr.classList.add('visible');
    if (maquina) { let n = 0; grMaq = setInterval(() => { t.textContent = texto.slice(0, ++n); if (n >= texto.length) clearInterval(grMaq); }, 55); }
  }
  // ---------------------------------------------------------------- v0.10: durmiendo (O10-03)
  // zzz([{ x, y }, …]) pone unas "Zzz" que suben y bajan de opacidad sobre cada punto (0 a 1); zzz(null) las saca.
  // flecha({ x, y, texto }) una flecha que rebota apuntando a ese punto, con un cartelito; flecha(null) la saca.
  const zz = mk('cabZzz'), fl = mk('cabFlecha', '<div class="txt"></div><svg viewBox="0 0 40 52"><path d="M20 50 4 30h10V2h12v28h10z"/></svg>');
  function zzz(puntos) {
    zz.innerHTML = '';
    for (const [i, p] of (puntos || []).entries()) {
      const d = document.createElement('div'); d.className = 'z'; d.style.left = pct(p.x); d.style.top = pct(p.y); d.style.animationDelay = (i * 0.9) + 's';
      d.innerHTML = '<span>Z</span><span>z</span><span>z</span>'; zz.appendChild(d);
    }
  }
  // v0.12: mueve los Zzz que ya están (sin rearmarlos, así no se reinicia su animación)
  function zzzMover(puntos) { [...zz.children].forEach((d, i) => { const p = puntos?.[i]; if (p) { d.style.left = pct(p.x); d.style.top = pct(p.y); } }); }
  function flecha(o) {
    fl.classList.toggle('visible', !!o);
    if (!o) return;
    fl.style.left = pct(o.x); fl.style.top = pct(o.y); q(fl, '.txt').textContent = o.texto || '';
  }
  // v0.11 (R01-03): el puntero es la flecha pixelada (cursor1.png); sobre algo que se puede elegir pasa a la manito
  // (cursor2.png). sobre = true lo pide quien llama (con su propio margen: sobreR). Para que no titile en el borde, la
  // manito se queda 0,15 s más después de salir. Al entrar avisa alSobre (el sonido del hover, como mucho uno cada 0,4 s).
  // pulso() = al confirmar, sube un poco y vuelve, escalando desde la punta (no salta). gag(true) = cursor3 (sin uso todavía).
  let pSobre = false, pSobreHasta = 0, pHoverT = -9;
  const puntero = (x, y, ok, sobre = false) => {
    v2.puntero.classList.toggle('visible', !!ok);
    const t = performance.now() / 1000;
    if (!ok) { pSobre = false; pSobreHasta = 0; v2.puntero.classList.remove('sobre'); return; }
    Object.assign(v2.puntero.style, { left: (x * 100).toFixed(1) + '%', top: (y * 100).toFixed(1) + '%' });
    if (sobre) pSobreHasta = t + 0.15;
    const ahora = sobre || t < pSobreHasta;
    if (ahora && !pSobre && t - pHoverT > 0.4) { pHoverT = t; puntero.alSobre?.(); }
    pSobre = ahora; v2.puntero.classList.toggle('sobre', ahora);
  };
  const cursorSobre = () => pSobre;
  const sobreR = (d, r) => d < r * (pSobre ? 1.2 : 1); // distancia d dentro del radio r (con 20 % más de margen para salir)
  function pulso() { v2.puntero.classList.remove('pulso'); void v2.puntero.offsetWidth; v2.puntero.classList.add('pulso'); }
  const gag = on => v2.puntero.classList.toggle('gag', !!on);
  // críptico: { pista, ayuda, huecos: n } y después las piezas puestas
  function criptico(o) {
    if (!o) { v2.cript.classList.remove('visible'); return; }
    v2.cript.classList.add('visible');
    q(v2.cript, '.pista').innerHTML = o.pista + (o.ayuda ? `<em>${o.ayuda}</em>` : '');
    q(v2.cript, '.huecos').innerHTML = (o.puestas || []).concat(Array(Math.max(0, o.huecos - (o.puestas || []).length)).fill('')).map(p => `<span class="${p ? 'lleno' : ''}">${p || '?'}</span>`).join('');
  }
  function selfie(o) {
    if (!o) { v2.selfie.classList.remove('visible'); return; }
    v2.selfie.classList.add('visible');
    q(v2.selfie, '.txt').textContent = o.texto || ''; q(v2.selfie, '.arroba').textContent = o.arroba || '';
    q(v2.selfie, '.qr').innerHTML = o.qr ? `<img src="${o.qr}" alt="">` : ''; // v0.9: el código QR (B4)
    // v0.10 (O10-36): "sacate una selfie" arriba a la izquierda; el QR y el @ arriba a la derecha, y aparecen recién
    // cuando se llama con conQR: true (después de la frase de la selfie)
    v2.selfie.classList.toggle('conQR', !!o.conQR);
  }
  // pixelado rápido de toda la imagen (cartón: el de solo su cuerpo queda para después)
  const pixelar = (seg = 0.6) => { pixT0 = performance.now(); pixHasta = pixT0 + seg * 1000; };

  // estado limpio (al saltar de paso)
  function limpiar() {
    indicador(null); estatua(null, null); puntaje(null); sinVineta(); glitch(0); ojo(false); titulo(false);
    foco(null); medidor(null); anillo(null); botones(null); grande(null); zzz(null); flecha(null); criptico(null); selfie(null); puntero(0, 0, false); cajas(null); volando([]); estela(null);
  }

  return {
    titulo, indicador, marca, estatua, puntaje, vineta, sinVineta, negro, ojo, ojoX, temblor, glitch, panel, panelHTML, verPausa, sonidoAviso, cuadro, limpiar, hilosCanvas: el.hilos, dpr, romper,
    telon, cartel, foco, medidor, salio, golpe, anillo, botones, botonesSalir, botonEn, cargaBoton, tomarClic, grande, zzz, zzzMover, flecha, puntero, criptico, selfie, pixelar,
    cursorSobre, sobreR, pulso, gag, vinetaBloque, // v0.11 (R01-03, R01-05)
    grietas, reparar, estallar, puntosGrieta, marcoAtras, cajas, volando, estela, festejo, vidrio: () => vid.nivel,
    pixelando: () => performance.now() < pixHasta,
  };
}
