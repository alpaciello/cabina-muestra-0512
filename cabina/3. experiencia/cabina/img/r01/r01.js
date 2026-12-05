// R01 (05/12) — gráfica de la revisión 01: menú (R01-01), Zzz (R01-02), ícono de auriculares (R01-08), ¡SALIÓ! (R01-14).
// Arma el HTML de cada pieza; los estilos están en r01.css (al lado). Lo usan la maqueta
// (_herramientas/maqueta_grafica_r01.html) y la cabina (pantalla.js lo importa solo si guion.grafica.r01 está prendido).
// Las rutas salen de este archivo (import.meta.url), así andan igual desde la maqueta y desde 3actos.html.
// Material de las letras collage: recortes de las texturas de tiesme y Richie (materiales/mat_*.jpg).

const U = f => new URL(f, import.meta.url).href;
const MAT = n => `url("${U(`materiales/mat_${n}.jpg`)}")`;
export const CORTINA = { roja: U('cortina_roja.jpg'), azul: U('cortina_azul.jpg') };

export function cargarCSS() {
  if (document.getElementById('r01css')) return;
  const l = Object.assign(document.createElement('link'), { id: 'r01css', rel: 'stylesheet', href: U('r01.css') });
  document.head.appendChild(l);
}

function azar(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
// borde rasgado: un polígono con los lados un poco mordidos (en %)
function rasgado(r, n = 4, k = 5) {
  const p = [], j = () => (r() * k).toFixed(1);
  for (let i = 0; i < n; i++) p.push(`${(i * 100 / n).toFixed(0)}% ${j()}%`);
  for (let i = 0; i < n; i++) p.push(`${(100 - +j()).toFixed(1)}% ${(i * 100 / n).toFixed(0)}%`);
  for (let i = n; i > 0; i--) p.push(`${(i * 100 / n).toFixed(0)}% ${(100 - +j()).toFixed(1)}%`);
  for (let i = n; i > 0; i--) p.push(`${j()}% ${(i * 100 / n).toFixed(0)}%`);
  return p.join(', ');
}
const contorno = (c, g = .28) => [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]].map(([x, y]) => `calc(var(--u) * ${(x * g).toFixed(2)}) calc(var(--u) * ${(y * g).toFixed(2)}) 0 ${c}`).join(', ');

// estilos de papelito: fondo (tela o color), letra, color de letra, contorno. rec = la letra recortada de la tela.
const IMPACT = 'Impact, "Arial Black", sans-serif', GEORGIA = 'Georgia, "Times New Roman", serif', NEGRA = '"Arial Black", Impact, sans-serif';
export const ESTILOS = {
  amarillo: { bg: MAT('amarillo'), c: '#00164a', f: IMPACT, fs: 6.4 },
  rojo: { bg: MAT('tejido_rojo'), c: '#fff', f: GEORGIA, fw: 700, fs: 6.8, ts: contorno('#3a0010', .18) },
  cuadros: { rec: true, bg: MAT('cuadros'), f: NEGRA, fw: 900, fs: 7.6 },
  placa: { bg: 'linear-gradient(90deg, #0052cc, #00164a)', c: '#ffe14a', f: '"VCR", monospace', fs: 7.2 },
  dientes: { bg: MAT('dientes'), c: '#ffe14a', f: IMPACT, fs: 6.8, ts: contorno('#00164a', .32) },
  pelo: { bg: MAT('pelo'), c: '#fff6d0', f: '"Pixelify", sans-serif', fw: 700, fs: 7, ts: contorno('#1a0a40', .24) },
  labios: { rec: true, bg: MAT('labios'), f: GEORGIA, fw: 700, fs: 8, it: true },
  jean: { bg: MAT('jean'), c: '#ffe14a', f: '"Silkscreen", monospace', fw: 700, fs: 5.6, ts: contorno('#00164a', .26) },
  papel: { bg: '#ffe14a', c: '#b0182e', f: NEGRA, fw: 900, fs: 6.2 },
  negro: { bg: '#141414', c: '#fff', f: '"Times New Roman", serif', fw: 700, fs: 7.4 },
  rayas: { bg: MAT('rayas'), c: '#fff', f: '"VCR", monospace', fs: 7, ts: contorno('#00164a', .3) },
  piel: { rec: true, bg: MAT('piel'), f: IMPACT, fs: 7.8 },
  crema: { bg: '#fff6d0', c: '#00164a', f: '"Courier New", monospace', fw: 700, fs: 5 },
  amarilloAzul: { bg: MAT('amarillo'), c: '#00164a', f: '"VCR", monospace', fs: 4.4 },
};
// una letra: papelito (o recorte) con su giro y su "temblor" de stop-motion
export function letra(ch, est, r, extra = {}) {
  const e = typeof est === 'string' ? ESTILOS[est] : est;
  const v = { '--bg': e.bg, '--c': e.c || '#fff', '--f': e.f, '--fw': e.fw || 400, '--fs': e.fs || 6.6, '--fs-estilo': e.it ? 'italic' : 'normal',
    '--rot': ((r() - 0.5) * 12).toFixed(1) + 'deg', '--tw': ((r() < 0.5 ? -1 : 1) * (1 + r() * 1.6)).toFixed(1) + 'deg', '--dy': ((r() - 0.5) * 1.2).toFixed(2),
    '--td': (-r() * 1.1).toFixed(2) + 's', '--tt': (0.8 + r() * 0.7).toFixed(2) + 's', '--bp': `${(r() * 100).toFixed(0)}% ${(r() * 100).toFixed(0)}%`,
    '--clip': rasgado(r), '--ts': e.ts || 'none', ...extra };
  const st = Object.entries(v).map(([k, x]) => `${k}:${x}`).join(';');
  return e.rec ? `<b class="r01-l rec" style="${st}"><span>${ch}</span></b>` : `<b class="r01-l" style="${st}">${ch}</b>`;
}
const fila = (texto, estilos, r, extra) => `<div class="r01-fila">${[...texto].map((ch, i) => ch === ' ' ? '<i style="width:calc(var(--u)*2)"></i>' : letra(ch, estilos[i % estilos.length], r, extra)).join('')}</div>`;

// ---------------------------------------------------------------- R01-01 título
// A = collage (cada letra de otra tela de ellos dos); B = placa azul con letras amarillas y Richie asomado
export function titulo(tipo = 'A', t = {}) {
  const { linea1 = 'TIESME', y = 'y', linea2 = 'RICHIE', sub = 'amor-odio' } = t;
  if (tipo === 'B') {
    return `<div class="r01-tit r01-titB"><div class="placa"><img class="richie" src="${U('materiales/richie_cabeza.png')}" alt="">` +
      `<div class="l1" data-t="${linea1}">${linea1}</div><div class="l2" data-t="${y.toUpperCase()} ${linea2}">${y.toUpperCase()} ${linea2}</div></div><div class="sub">${sub}</div></div>`;
  }
  const r = azar(1205);
  const [s1, s2] = sub.split('-');
  const punto = '<svg class="punto" viewBox="0 0 42 20"><line x1="2" y1="10" x2="40" y2="10"/><path d="M2 4 8 16 14 4 20 16 26 4 32 16 38 4"/></svg>'; // costura en zigzag (como las de Richie)
  return `<div class="r01-tit r01-titA">` +
    fila(linea1, ['amarillo', 'rojo', 'cuadros', 'placa', 'dientes', 'pelo'], r) +
    `<div class="r01-fila y">${letra(y, 'crema', r, { '--w': 3.6, '--h': 4.2 })}</div>` +
    fila(linea2, ['labios', 'jean', 'papel', 'negro', 'rayas', 'piel'], r) +
    `<div class="r01-fila sub">${letra(s1, 'rojo', r, { '--fs': 3.3, '--ts': contorno('#3a0010', .14) })}` + (s2 ? punto + letra(s2, { bg: MAT('cuadros'), c: '#fff', f: '"VCR", monospace', fs: 3.3, ts: contorno('#0a1f0a', .16) }, r) : '') + `</div>` +
    `</div>`;
}

// ---------------------------------------------------------------- R01-02 Zzz
// devuelve { clase, html } para un grupo de Zzz (el que llama lo pone en su lugar). A = papelitos · B = pixel
let nZ = 0;
export function zzz(tipo = 'A') {
  const r = azar(77 + (nZ++) * 13);
  if (tipo === 'B') {
    const z = U('z_pixel.svg');
    return { clase: 'r01-zzz r01-zzzB', html: [0, 1, 2].map(i => `<img src="${z}" alt="" style="--i:${i}">`).join('') };
  }
  const est = ['amarilloAzul', { bg: MAT('cuadros'), c: '#fff', f: '"VCR", monospace', fs: 3.6, ts: contorno('#0a1f0a', .16) }, { bg: MAT('tejido_rojo'), c: '#ffe14a', f: '"VCR", monospace', fs: 3.6 }];
  return { clase: 'r01-zzz r01-zzzA', html: ['Z', 'z', 'z'].map((ch, i) => letra(ch, est[i], r, { '--i': i, '--r0': ((r() - .5) * 30).toFixed(0) + 'deg', '--r1': ((r() - .5) * 16).toFixed(0) + 'deg' })).join('') };
}

// ---------------------------------------------------------------- R01-08 auriculares (el HTML del ícono)
// A = pixel art blanco y amarillo (la sombra azul la pone el .icono, como antes) · B = recorte de las telas de ellos
let nA = 0;
export function auriculares(tipo = 'A') {
  if (tipo !== 'B') return `<img class="ic r01-auri" src="${U('auriculares_pixel.svg')}" alt="">`;
  const id = 'r01a' + (nA++);
  const pat = (n, w, h) => `<pattern id="${id}${n}" patternUnits="userSpaceOnUse" width="${w}" height="${h}"><image href="${U(`materiales/mat_${n}.jpg`)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/></pattern>`;
  return `<svg class="ic r01-auri collage" viewBox="0 0 120 104" style="fill:none;stroke:none"><defs>${pat('cuadros', 60, 120)}${pat('tejido_rojo', 60, 40)}${pat('amarillo', 50, 30)}</defs>` +
    // vincha de cuadros (la tela de Richie) con borde de papel blanco
    `<path d="M16 64 C14 18 106 18 104 64" stroke="#fff" stroke-width="19" stroke-linecap="round"/><path d="M16 64 C14 18 106 18 104 64" stroke="url(#${id}cuadros)" stroke-width="12" stroke-linecap="round"/>` +
    // copas de tejido rojo (el buzo de ella) y almohadillas de tejido amarillo, un poco torcidas, como recortes pegados
    `<g transform="rotate(-6 22 76)"><rect x="4" y="52" width="34" height="46" rx="9" fill="#fff"/><rect x="8" y="56" width="26" height="38" rx="6" fill="url(#${id}tejido_rojo)"/><rect x="28" y="60" width="10" height="30" rx="4" fill="url(#${id}amarillo)" stroke="#fff" stroke-width="2.5"/></g>` +
    `<g transform="rotate(5 98 76)"><rect x="82" y="52" width="34" height="46" rx="9" fill="#fff"/><rect x="86" y="56" width="26" height="38" rx="6" fill="url(#${id}tejido_rojo)"/><rect x="82" y="60" width="10" height="30" rx="4" fill="url(#${id}amarillo)" stroke="#fff" stroke-width="2.5"/></g>` +
    // una costura en zigzag en la vincha
    `<path d="M44 26 49 31 54 25 59 31 64 25 69 31 74 26" stroke="#111" stroke-width="2" stroke-linejoin="round"/></svg>`;
}

// ---------------------------------------------------------------- R01-14 ¡SALIÓ!
// salio(m, tipo, texto): m es la placa (#cabMedidor en la cabina). Le pone la clase del festejo y lo que lleva adentro
// (rayos, focos o papelitos). El que llama agrega .salio como siempre. salioFuera(m) lo deja como estaba.
export function salio(m, tipo = 'A', texto = '¡SALIÓ!') {
  salioFuera(m);
  m.classList.add('r01-salio', 'r01-salio' + tipo);
  const g = m.querySelector('.gran');
  const extra = document.createElement('div'); extra.className = 'r01-extra';
  if (tipo === 'B') {
    const r = azar(5);
    const est = ['papel', 'amarillo', { bg: '#ffe14a', c: '#00164a', f: '"VCR", monospace', fs: 4.4 }, 'amarillo', { bg: '#fff6d0', c: '#00164a', f: IMPACT, fs: 4.6 }, 'papel', 'amarillo'];
    g.innerHTML = [...texto].map((ch, i) => letra(ch, { ...(typeof est[i % est.length] === 'string' ? ESTILOS[est[i % est.length]] : est[i % est.length]), fs: 4.4 }, r, { '--i': i })).join('');
    const mats = ['amarillo', 'tejido_rojo', 'cuadros', 'rayas', 'amarillo', 'jean'];
    extra.innerHTML = '<i class="r01-rayos"></i><div class="r01-papelitos">' + Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2 + r() * .4, d = 9 + r() * 7;
      return `<i style="--bg:${MAT(mats[i % mats.length])};--dx:${(Math.cos(a) * d * 1.3).toFixed(1)};--dy:${(Math.sin(a) * d * .55 + 2).toFixed(1)};--r:${((r() - .5) * 720).toFixed(0)}deg;--d:${(.15 + r() * .25).toFixed(2)}s"></i>`;
    }).join('') + '</div>';
  } else {
    g.textContent = texto; g.dataset.t = texto;
    extra.innerHTML = '<i class="r01-rayos"></i><div class="r01-focos"></div><div class="r01-chispas">' +
      [[-6, 10], [104, 20], [-3, 78], [101, 84], [30, -40], [72, 128]].map(([x, y], i) => `<i style="left:${x}%;top:${y}%;animation-delay:${(i * .17).toFixed(2)}s"></i>`).join('') + '</div>';
  }
  m.appendChild(extra);
}
export function salioFuera(m) {
  m.classList.remove('r01-salio', 'r01-salioA', 'r01-salioB');
  m.querySelectorAll('.r01-extra').forEach(e => e.remove());
}

// ---------------------------------------------------------------- R01-14 luces del escenario: un golpe corto
// luz(contenedor, tipo): A = dos cañones que se cruzan sobre la placa · B = golpe cenital que titila dos veces
export function luz(cont, tipo = 'A') {
  let l = cont.querySelector(':scope > .r01-luz');
  if (!l) { l = document.createElement('div'); l.innerHTML = '<i></i><i></i><b></b>'; cont.appendChild(l); }
  l.className = 'r01-luz ' + tipo; void l.offsetWidth; l.classList.add('va');
  return l;
}
