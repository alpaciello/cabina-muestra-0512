// Audio de la cabina (cartón): todo se genera por programa (Web Audio) y cada cosa se puede reemplazar por un archivo
// en "3. experiencia/audio/" con el mismo nombre (.wav, .mp3 u .ogg):
// - voces: <codigo>-<n>  (ej. R1-saludo-2.wav). Sin archivo: "sonidito" (un bla por sílaba, agudo y rápido para
//   Richie, grave y lento para tiesme) con la duración del texto.
// - efectos: fx-<nombre> · música: musica-<nombre> (en loop).
// El navegador no deja sonar nada hasta que alguien toca una tecla o hace clic: iniciar() se llama con eso.

const EXT = ['wav', 'mp3', 'ogg'];
const DIR = new URL('../audio/', import.meta.url).href;
const FX = ['asomada', 'fiuuu', 'inicio', 'bien', 'mal', 'estatua', 'tic', 'glitch', 'zumbido', 'hilo', 'toc', 'risa', 'apagar', 'aplausos', 'telon', 'foco',
  'vidrio', 'estalla', 'sella', 'click', 'festejo', 'corte', // v0.7: el vidrio se raja · estalla · una grieta se cierra · un clic · el festejo del final · un corte
  // v0.11 (R01-19): los que ya sonaban generados pero no buscaban archivo (buuu, despierta) y los nuevos de la revisión 01
  'buuu', 'despierta', 'sobresalto', 'placa', 'hover', 'confirma', 'auriculares', 'consigna', 'logro',
  // v0.12 (pedido 05/12 06:55, punto 4): los de la carpeta CABINA_audio_completo de Agustín (qué archivo es cada uno: LEEME_CABINA.md)
  'cortinaAbre', 'cortinaCierra', 'cede', 'reparar1', 'reparar2', 'reparar3', 'cuenta3', 'cuenta2', 'cuenta1', 'microCorte', 'microVuelve',
  'corte1', 'corte2', 'corte3', 'premio', 'encastre', 'ropa'];
const AMBIENTES = ['cuarto', 'pajaros']; // v0.12: amb-pajaros (22_pajaros_afuera_v02), por momentos // v0.11 (R01-19): amb-cuarto, en loop por debajo de la música desde que se abre la sábana
const MEZCLA = { musica: 0.32, voz: 0.9, fx: 0.7, amb: 0.22 }; // v0.11: amb = ambiente del cuarto
const MUSICAS = ['menu', 'juego', 'trabajo', 'libre', 'control', 'arriba', 'selfie']; // v0.12: selfie = 36_selfie_motivo_menu_loop (solo con archivo) // arriba (v0.7): la del juego de cortar, con pulso

export function crearAudio(guion) {
  let ctx = null, master = null, analyser = null, buf = null;
  const bus = {};
  const archivos = {};           // nombre -> AudioBuffer (solo los que existen)
  const voces = new Set();       // fuentes de voz sonando (para callar al saltar de paso)
  let musica = null;             // { nombre, gain, stop() }
  let zumbido = null;
  let ambiente = null, ambPendiente = null; // v0.11: { nombre, stop() }
  let bajaHasta = 0;             // v0.11 (planilla C.1): hasta cuándo la música y el ambiente van a la mitad (habla alguien)

  // ---------------------------------------------------------------- arranque
  function iniciar() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    ctx = new AudioContext();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    for (const [k, v] of Object.entries(MEZCLA)) { bus[k] = ctx.createGain(); bus[k].gain.value = v; bus[k].connect(master); }
    analyser = ctx.createAnalyser(); analyser.fftSize = 512; buf = new Uint8Array(analyser.fftSize);
    bus.voz.connect(analyser);
    precargar();
    if (pendiente) { const p = pendiente; pendiente = null; ponerMusica(p); }
    if (ambPendiente) { const p = ambPendiente; ambPendiente = null; ponerAmbiente(p); }
  }
  const listo = () => !!ctx && ctx.state === 'running';

  // Busca en audio/ los archivos que existan (en segundo plano; los que no estan dan 404 y se usa lo generado).
  async function precargar() {
    const nombres = [];
    for (const [cod, lista] of Object.entries(guion.frases)) lista.forEach((_, i) => nombres.push(`${cod}-${i + 1}`));
    FX.forEach(n => nombres.push('fx-' + n)); MUSICAS.forEach(n => nombres.push('musica-' + n)); AMBIENTES.forEach(n => nombres.push('amb-' + n));
    for (const n of nombres) {
      for (const e of EXT) {
        try {
          const r = await fetch(DIR + encodeURIComponent(n) + '.' + e);
          if (!r.ok) continue;
          archivos[n] = await ctx.decodeAudioData(await r.arrayBuffer());
          break;
        } catch { /* no esta o no se pudo leer: se usa el generado */ }
      }
    }
    const n = Object.keys(archivos).length;
    if (n) console.log(`[cabina] audio grabado encontrado: ${n} archivos`, Object.keys(archivos));
  }

  function tocarArchivo(nombre, destino, { loop = false, vol = 1 } = {}) {
    const s = ctx.createBufferSource(); s.buffer = archivos[nombre]; s.loop = loop;
    const g = ctx.createGain(); g.gain.value = vol;
    s.connect(g).connect(destino); s.start();
    return { s, g, dur: s.buffer.duration };
  }

  // ---------------------------------------------------------------- piezas de sintesis
  const ahora = () => ctx.currentTime;
  function osc(tipo, f, t0, dur, vol, destino, { f1, ataque = 0.005, filtro } = {}) {
    const o = ctx.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t0);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let n = o;
    if (filtro) { const fl = ctx.createBiquadFilter(); fl.type = filtro.tipo; fl.frequency.value = filtro.f; fl.Q.value = filtro.q ?? 1; o.connect(fl); n = fl; }
    n.connect(g).connect(destino); o.start(t0); o.stop(t0 + dur + 0.05);
    return o;
  }
  let ruidoBuf = null;
  function ruido(t0, dur, vol, destino, { tipo = 'bandpass', f = 1000, q = 1, f1 } = {}) {
    if (!ruidoBuf) {
      ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource(); s.buffer = ruidoBuf; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = tipo; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q;
    if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(fl).connect(g).connect(destino); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }
  const midi = n => 440 * 2 ** ((n - 69) / 12);

  // ---------------------------------------------------------------- voces
  // Duracion del sonidito segun el texto: silabas aproximadas (grupos de vocales) y pausas en la puntuacion.
  function planSilabas(quien, texto) {
    const lento = quien === 'tiesme';
    const sil = lento ? 0.17 : 0.125, entrePal = lento ? 0.08 : 0.06; // v0.2: más lento, para que se pueda leer (~12 letras por segundo)
    const plan = []; let t = 0.04;
    for (const tok of texto.split(/(\s+)/)) {
      if (!tok.trim()) { t += entrePal; continue; }
      const limpia = tok.replace(/[^a-záéíóúüñ]/gi, '');
      const n = Math.max(limpia ? 1 : 0, (limpia.match(/[aeiouáéíóúü]+/gi) || []).length);
      for (let k = 0; k < n; k++) { plan.push(t); t += sil; }
      if (/[.!?]$/.test(tok)) t += lento ? 0.35 : 0.22;
      else if (/[,;:]$/.test(tok)) t += 0.14;
      else if (/…$/.test(tok)) t += 0.4;
      if (/^\(.*\)$/.test(tok)) t += 0.3;
    }
    return { plan, dur: Math.max(0.5, t + 0.1), pregunta: /\?\s*$/.test(texto) };
  }
  function sonidito(quien, texto, { susurro = false } = {}) {
    const { plan, dur, pregunta } = planSilabas(quien, texto);
    if (!listo()) return dur;
    const t0 = ahora() + 0.02, d = bus.voz;
    plan.forEach((ts, k) => {
      const t = t0 + ts, fin = k / Math.max(1, plan.length - 1);
      if (quien === 'tiesme') {
        const f = 205 * (0.92 + Math.random() * 0.14) * (pregunta ? 1 + 0.15 * fin : 1 - 0.08 * fin);
        if (susurro) ruido(t, 0.16, 0.18, d, { f: 900, q: 1.5 });
        else { osc('triangle', f, t, 0.15, 0.32, d, { f1: f * 0.92, ataque: 0.02, filtro: { tipo: 'lowpass', f: 1400 } }); ruido(t, 0.12, 0.04, d, { f: 2500, q: 0.7 }); }
      } else {
        const f = 470 * (0.82 + Math.random() * 0.4) * (pregunta ? 1 + 0.35 * fin * fin : 1);
        if (susurro) ruido(t, 0.08, 0.2, d, { f: 1800 + Math.random() * 800, q: 3 });
        else osc('square', f, t, 0.075, 0.13, d, { f1: f * 1.05, filtro: { tipo: 'bandpass', f: 1300, q: 1.2 } });
      }
    });
    return dur;
  }
  // Dice una frase: archivo grabado si existe, si no el sonidito. Devuelve la duracion (para la viñeta y los tiempos).
  function decir(quien, nombre, texto, opciones = {}) {
    if (listo() && archivos[nombre]) {
      const v = tocarArchivo(nombre, bus.voz);
      voces.add(v.s); v.s.onended = () => voces.delete(v.s);
      bajar(v.dur);
      return v.dur;
    }
    const d = sonidito(quien, texto, opciones);
    if (listo()) bajar(d);
    return d;
  }
  // v0.11 (planilla C.1): mientras suena una voz, la música y el ambiente bajan a la mitad en ~0,15 s y vuelven en ~0,5 s
  const v11 = () => guion.v011?.sonidos !== false; // false = como la v0.10: sin ambiente, sin bajar la música, efectos viejos
  function bajar(dur) {
    if (!v11()) return;
    const t = ahora(); bajaHasta = Math.max(bajaHasta, t + dur);
    for (const k of ['musica', 'amb']) {
      const g = bus[k].gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
      g.setTargetAtTime(MEZCLA[k] / 2, t, 0.05); g.setTargetAtTime(MEZCLA[k], bajaHasta, 0.17);
    }
  }
  function callar() {
    for (const s of voces) try { s.stop(); } catch { /* ya paro */ } voces.clear();
    if (listo() && bajaHasta > ahora()) {
      bajaHasta = 0;
      for (const k of ['musica', 'amb']) { const g = bus[k].gain; g.cancelScheduledValues(ahora()); g.setValueAtTime(g.value, ahora()); g.setTargetAtTime(MEZCLA[k], ahora(), 0.17); }
    }
  }
  const tieneVoz = nombre => !!archivos[nombre]; // v0.11 (planilla D): para no cortar T0B-voz si viene grabada
  // nivel de la voz que suena (0 a 1), para mover la boca
  function nivel() {
    if (!analyser) return 0;
    analyser.getByteTimeDomainData(buf);
    let s = 0; for (const v of buf) s += (v - 128) ** 2;
    return Math.min(1, Math.sqrt(s / buf.length) / 40);
  }

  // ---------------------------------------------------------------- efectos
  const VIEJOS = { sobresalto: 'despierta', confirma: 'bien', logro: 'bien', auriculares: 'inicio', placa: null, hover: null, consigna: null };
  // v0.12: el corte rota entre tres archivos (18–20); los nombres nuevos, si falta el archivo, suenan como el generado de antes
  const VARIANTES = { corte: ['corte1', 'corte2', 'corte3'] }, vuelta = {};
  const RESPALDO = { cortinaAbre: 'telon', cortinaCierra: 'telon', cede: 'toc', reparar1: 'sella', reparar2: 'sella', reparar3: 'sella', cuenta3: 'tic', cuenta2: 'tic', cuenta1: 'tic', encastre: 'click', premio: null, microCorte: null, microVuelve: null, ropa: null };
  function fx(nombre, { vol = 1, max = 0 } = {}) {
    if (!listo()) return;
    if (!v11() && nombre in VIEJOS) { nombre = VIEJOS[nombre]; if (!nombre) return; }
    const vs = VARIANTES[nombre]?.filter(n => archivos['fx-' + n]);
    if (vs?.length) { vuelta[nombre] = ((vuelta[nombre] ?? -1) + 1) % vs.length; nombre = vs[vuelta[nombre]]; }
    if (archivos['fx-' + nombre]) {
      const v = tocarArchivo('fx-' + nombre, bus.fx, { vol });
      if (max && v.dur > max) { v.g.gain.setValueAtTime(vol, ahora() + max - 0.8); v.g.gain.linearRampToValueAtTime(0.0001, ahora() + max); v.s.stop(ahora() + max + 0.05); } // v0.12: aplausos/abucheos largos, recortados con fundido
      return;
    }
    if (nombre in RESPALDO) { nombre = RESPALDO[nombre]; if (!nombre) return; }
    const t = ahora() + 0.01, d = bus.fx;
    switch (nombre) {
      case 'asomada': osc('sine', 700, t, 0.12, 0.25 * vol, d, { f1: 1100 }); osc('sine', 900, t + 0.14, 0.14, 0.2 * vol, d, { f1: 1500 }); break;
      case 'fiuuu': osc('sine', 220, t, 0.7, 0.35 * vol, d, { f1: 1600, ataque: 0.05 }); ruido(t, 0.7, 0.25 * vol, d, { f: 400, f1: 4000, q: 2 }); break;
      case 'inicio': [62, 69, 74, 77].forEach((n, i) => osc('sine', midi(n), t + i * 0.16, 1.1, 0.16 * vol, d, { ataque: 0.02 })); break; // v0.7: en re menor y más lento, para que no choque con la música de misterio (antes un arpegio alegre)
      case 'bien': osc('sine', midi(88), t, 0.25, 0.3 * vol, d); osc('sine', midi(93), t + 0.1, 0.5, 0.3 * vol, d); break;
      case 'mal': osc('square', 330, t, 0.35, 0.12 * vol, d, { f1: 140, filtro: { tipo: 'lowpass', f: 1200 } }); break;
      case 'estatua': ruido(t, 0.05, 0.5 * vol, d, { tipo: 'highpass', f: 2000 }); osc('sine', 110, t, 1.2, 0.45 * vol, d); osc('sine', 165, t, 0.9, 0.2 * vol, d); break;
      case 'tic': osc('square', 1500, t, 0.03, 0.12 * vol, d); break;
      case 'glitch':
        for (let i = 0; i < 7; i++) {
          const ti = t + i * (0.03 + Math.random() * 0.05);
          if (Math.random() < 0.5) osc('square', 80 + Math.random() * 2000, ti, 0.04 + Math.random() * 0.06, 0.12 * vol, d);
          else ruido(ti, 0.05, 0.3 * vol, d, { f: 300 + Math.random() * 5000, q: 8 });
        }
        break;
      case 'hilo': ruido(t, 0.03, 0.5 * vol, d, { tipo: 'highpass', f: 3000 }); osc('triangle', 1200, t, 0.45, 0.2 * vol, d, { f1: 260 }); break;
      case 'toc': ruido(t, 0.06, 0.9 * vol, d, { tipo: 'lowpass', f: 900, q: 0.8 }); osc('sine', 130, t, 0.14, 0.8 * vol, d, { f1: 70 }); break;
      case 'risa': [0, 0.17, 0.34, 0.5].forEach((dt, i) => osc('square', 520 - i * 50, t + dt, 0.12, 0.12 * vol, d, { f1: 430 - i * 50, filtro: { tipo: 'bandpass', f: 1300, q: 1.2 } })); break;
      case 'apagar': osc('sine', 420, t, 0.9, 0.3 * vol, d, { f1: 35 }); ruido(t, 0.9, 0.15 * vol, d, { tipo: 'lowpass', f: 3000, f1: 100 }); break;
      // v0.2
      // v0.10 (O10-21, PROVISORIOS hasta que Agustín pase archivos: fx-aplausos / fx-buuu / fx-despierta en audio/):
      // aplausos = un público chico (muchas palmas sueltas que se apagan + un colchón de ruido); buuu = tres voces graves
      // que bajan, filtradas como una "u"; despierta = un brillo que sube (ella interviene en la estatua, se "despierta")
      case 'aplausos': {
        const largo = 2.4;
        ruido(t, largo, 0.07 * vol, d, { tipo: 'bandpass', f: 2200, q: 0.6 });
        for (let i = 0; i < 90; i++) { const u = Math.random() ** 1.4, a = 1 - u * 0.75; ruido(t + u * largo, 0.022 + Math.random() * 0.02, (0.18 + Math.random() * 0.25) * a * vol, d, { tipo: 'bandpass', f: 900 + Math.random() * 2400, q: 1.2 }); }
        break;
      }
      case 'buuu':
        for (const [f, dt] of [[150, 0], [118, 0.06], [182, 0.12]]) osc('sawtooth', f, t + dt, 1.5, 0.07 * vol, d, { f1: f * 0.72, ataque: 0.18, filtro: { tipo: 'lowpass', f: 620 } });
        ruido(t, 1.4, 0.05 * vol, d, { tipo: 'bandpass', f: 380, q: 2 });
        break;
      case 'despierta':
        osc('sine', 260, t, 0.9, 0.22 * vol, d, { f1: 1320, ataque: 0.04 });
        [72, 76, 79, 84, 88].forEach((n, i) => osc('triangle', midi(n), t + 0.12 + i * 0.07, 0.5, 0.1 * vol, d, { ataque: 0.01 }));
        ruido(t, 0.8, 0.12 * vol, d, { tipo: 'bandpass', f: 600, f1: 6000, q: 3 });
        break;
      case 'telon': ruido(t, 1.4, 0.22 * vol, d, { tipo: 'lowpass', f: 700, f1: 300 }); break;
      case 'foco': osc('square', 90, t, 0.04, 0.3 * vol, d, { filtro: { tipo: 'lowpass', f: 800 } }); ruido(t, 0.05, 0.4 * vol, d, { tipo: 'highpass', f: 2500 }); osc('sine', 60, t, 1.2, 0.18 * vol, d); break;
      // v0.7: el vidrio
      case 'vidrio': // se raja: chasquido seco + astillas agudas
        ruido(t, 0.09, 0.9 * vol, d, { tipo: 'highpass', f: 2600 }); osc('sine', 150, t, 0.18, 0.6 * vol, d, { f1: 60 });
        for (let i = 0; i < 7; i++) osc('sine', 2400 + Math.random() * 4200, t + 0.02 + Math.random() * 0.4, 0.06 + Math.random() * 0.2, (0.05 + Math.random() * 0.09) * vol, d);
        break;
      case 'estalla': // estalla y caen los pedazos
        ruido(t, 0.55, 1.0 * vol, d, { tipo: 'highpass', f: 1700 }); ruido(t, 0.3, 0.8 * vol, d, { tipo: 'lowpass', f: 500 }); osc('sine', 110, t, 0.5, 0.7 * vol, d, { f1: 40 });
        for (let i = 0; i < 46; i++) { const r = Math.random(); osc(i % 3 ? 'sine' : 'triangle', 1700 + Math.random() * 6000, t + 0.05 + r * r * 2.2, 0.05 + Math.random() * 0.3, (0.04 + Math.random() * 0.1) * (1 - r * 0.7) * vol, d); }
        break;
      case 'sella': osc('sine', 520, t, 0.7, 0.2 * vol, d, { f1: 1040, ataque: 0.08 }); osc('sine', 1560, t + 0.25, 1.1, 0.07 * vol, d, { ataque: 0.05 }); break;
      case 'click': osc('square', 1900, t, 0.02, 0.16 * vol, d); ruido(t, 0.03, 0.3 * vol, d, { tipo: 'highpass', f: 3500 }); break;
      case 'corte': // el filo que pasa y el cuadrado que se parte
        ruido(t, 0.12, 0.5 * vol, d, { tipo: 'bandpass', f: 2200, f1: 7000, q: 1.2 });
        osc('triangle', midi(86 + (Math.random() * 5 | 0) * 2), t + 0.03, 0.22, 0.2 * vol, d); osc('sine', 190, t + 0.02, 0.1, 0.35 * vol, d, { f1: 90 });
        break;
      case 'festejo': // el cierre "arriba": un arpegio que sube y un brillo
        [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => { osc('triangle', midi(n), t + i * 0.07, 0.5, 0.22 * vol, d); osc('sine', midi(n + 12), t + i * 0.07, 0.35, 0.08 * vol, d); });
        [74, 78, 81, 86].forEach(n => osc('sine', midi(n), t + 0.55, 1.6, 0.14 * vol, d, { ataque: 0.02 }));
        ruido(t + 0.5, 1.2, 0.18 * vol, d, { tipo: 'highpass', f: 5000 }); osc('sine', 73.4, t + 0.5, 0.9, 0.5 * vol, d, { f1: 55 });
        break;
      // v0.11 (R01-19), PROVISORIOS hasta que Agustín pase los archivos (fx-<nombre> en audio/)
      case 'sobresalto': // se despiertan de golpe: un "boing" que sube rápido + un golpecito
        osc('triangle', 180, t, 0.35, 0.3 * vol, d, { f1: 720 }); osc('sine', 90, t, 0.12, 0.35 * vol, d, { f1: 60 });
        ruido(t, 0.05, 0.25 * vol, d, { tipo: 'highpass', f: 3000 });
        break;
      case 'placa': ruido(t, 0.28, 0.12 * vol, d, { tipo: 'bandpass', f: 500, f1: 2200, q: 1.5 }); break; // whoosh corto y suave
      case 'hover': osc('sine', 1800, t, 0.04, 0.035 * vol, d); break; // muy bajito y corto
      case 'confirma': osc('sine', midi(81), t, 0.12, 0.22 * vol, d); osc('sine', midi(88), t + 0.07, 0.3, 0.22 * vol, d); break;
      case 'auriculares': { // ping a la izquierda y después a la derecha (prueba de sonido)
        for (const [lado, dt] of [[-1, 0], [1, 0.45]]) {
          const p = ctx.createStereoPanner(); p.pan.value = lado; p.connect(d);
          osc('sine', midi(84), t + dt, 0.4, 0.28 * vol, p); osc('sine', midi(96), t + dt, 0.15, 0.06 * vol, p);
        }
        break;
      }
      case 'consigna': // cortina de concurso: tres notas que suben y un platillo suave
        [67, 71, 74].forEach((n, i) => osc('square', midi(n), t + i * 0.09, 0.14, 0.07 * vol, d, { filtro: { tipo: 'lowpass', f: 2500 } }));
        osc('triangle', midi(79), t + 0.27, 0.35, 0.18 * vol, d); ruido(t + 0.27, 0.4, 0.08 * vol, d, { tipo: 'highpass', f: 6000 });
        break;
      case 'logro': // fanfarria de logro: acorde que sube + brillo
        [[72, 0], [76, 0.1], [79, 0.2], [84, 0.32]].forEach(([n, dt]) => { osc('sawtooth', midi(n), t + dt, 0.9 - dt, 0.06 * vol, d, { filtro: { tipo: 'lowpass', f: 3000 } }); osc('triangle', midi(n), t + dt, 1.2 - dt, 0.12 * vol, d); });
        [84, 88, 91].forEach(n => osc('sine', midi(n), t + 0.45, 1.3, 0.1 * vol, d, { ataque: 0.02 }));
        ruido(t + 0.32, 1.4, 0.1 * vol, d, { tipo: 'highpass', f: 6500 });
        break;
    }
  }
  // v0.11 (R01-19): ambiente en loop (amb-<nombre>); sin archivo, un "room tone" generado: ruido grave filtrado muy bajito
  // v0.12 (pedido 05/12 06:55, punto 5): SIN el "aire de fondo" (el ruido marrón + 50 Hz generado de la v0.11, que
  // Agustín sacó: "ocupa demasiado"). El fondo del cuarto ahora son los pájaros de afuera (22_pajaros_afuera_v02 =
  // amb-pajaros) POR MOMENTOS: una pasada de ~9 s con fundido, la primera a los 6 s y después cada 25–45 s.
  // guion.sonidos.pajaros = false: sin pájaros.
  function ponerAmbiente(nombre = 'cuarto') {
    if (!v11()) return;
    if (!ctx) { ambPendiente = nombre; return; }
    if (ambiente?.nombre === nombre) return;
    pararAmbiente(0.5);
    const g = ctx.createGain(); g.gain.value = 1; g.connect(bus.amb);
    const fuentes = []; let timer = null, vivo = true;
    const pasada = () => {
      if (!vivo) return;
      if (archivos['amb-pajaros'] && guion.sonidos?.pajaros !== false) {
        const v = tocarArchivo('amb-pajaros', g, { vol: 0.0001 }), d = v.dur, t = ahora(), pico = guion.sonidos?.volPajaros ?? 0.7;
        v.g.gain.setValueAtTime(0.0001, t); v.g.gain.linearRampToValueAtTime(pico, t + 1.5); v.g.gain.setValueAtTime(pico, t + d - 2); v.g.gain.linearRampToValueAtTime(0.0001, t + d);
        fuentes.push(v.s); v.s.onended = () => { const i = fuentes.indexOf(v.s); if (i >= 0) fuentes.splice(i, 1); };
      }
      timer = setTimeout(pasada, (25 + Math.random() * 20) * 1000);
    };
    timer = setTimeout(pasada, 6000);
    ambiente = { nombre, stop: (fade = 1) => { vivo = false; clearTimeout(timer); g.gain.cancelScheduledValues(ahora()); g.gain.setTargetAtTime(0.0001, ahora(), fade / 4); setTimeout(() => { fuentes.forEach(f => { try { f.stop(); } catch { /* */ } }); g.disconnect(); }, fade * 1000 + 300); } };
  }
  function pararAmbiente(fade = 1) { ambPendiente = null; if (ambiente) { ambiente.stop(fade); ambiente = null; } }
  function zumbar(on) {
    if (!listo()) return;
    if (on && !zumbido) {
      if (archivos['fx-zumbido']) { const v = tocarArchivo('fx-zumbido', bus.fx, { loop: true, vol: 0.5 }); zumbido = { stop: () => v.s.stop() }; return; }
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ahora()); g.gain.exponentialRampToValueAtTime(0.09, ahora() + 0.6);
      const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 400;
      const os = [60, 120.5, 180.3].map((f, i) => { const o = ctx.createOscillator(); o.type = i ? 'sawtooth' : 'sine'; o.frequency.value = f; o.connect(fl); o.start(); return o; });
      fl.connect(g).connect(bus.fx);
      zumbido = { stop: () => { g.gain.setTargetAtTime(0.0001, ahora(), 0.15); os.forEach(o => o.stop(ahora() + 0.8)); } };
    } else if (!on && zumbido) { zumbido.stop(); zumbido = null; }
  }

  // ---------------------------------------------------------------- musica (loops generados por pasos)
  // v0.8 (04/12, pedido de Agustín): sin música de miedo ni de suspenso; una música por acto, para que sea más dinámico.
  //   menu    = la espera (tranquila, bajito)
  //   juego   = acto 1: presentación, Richie dice y estatuas (alegre, de juego; se corta en cada "¡estatua!")
  //   trabajo = acto 2: discusión, el espejo y la elección (graciosa y nerviosa, de puntillas; no da miedo)
  //   libre   = el final libre, cuando el vidrio estalla (se abre, liviana)
  //   control = el final de Richie: las cajas (arcade, de maquinita)
  //   arriba  = cortar, el último juego (la de la v0.7, con pulso)
  // Son borradores generados acá: si Agustín hace las suyas, alcanza con poner audio/musica-<nombre>.mp3 (o .wav/.ogg).
  // Cada tema: bpm, pasos (de a semicorcheas; 64 = 4 compases), eco (cuánto eco llevan las notas) y extra(i), que dice
  // qué suena en el paso i: [tipo, nota MIDI (o frecuencia del filtro si es 'ruido'), duración, volumen, ataque].
  // (Las de misterio de la v0.7 quedaron en _versiones/cabina_v0.7.)
  const campana = (n, v, largo = 2.6) => [['sine', n, largo, v, 0.02], ['sine', n + 12, largo * 0.6, v * 0.22, 0.02], ['triangle', n + 19, largo * 0.35, v * 0.06, 0.02]];
  const bombo = (v = 0.34) => ['sine', 33, 0.16, v, 0.003], plati = (v = 0.05) => ['ruido', 7500, 0.03, v], palma = (v = 0.11) => ['ruido', 1800, 0.07, v];
  const TEMAS = {
    menu: { bpm: 84, pasos: 64, vol: 0.8, eco: 0.4, colchon: [], filtro: 400, volColchon: 0,
      extra: i => { const bar = i >> 4, st = i & 15, raiz = [48, 41, 45, 43][bar], acorde = bar === 2 ? [0, 3, 7, 10] : [0, 4, 7, 11];
        const out = [];
        if (st === 0) out.push(['sine', raiz - 12, 1.6, 0.1, 0.02]);
        if (st % 4 === 0) out.push(['sine', raiz + 12 + acorde[(st / 4) % 4], 0.9, 0.055, 0.01], ['triangle', raiz + 24 + acorde[(st / 4) % 4], 0.4, 0.012, 0.01]);
        return out; } },
    juego: { bpm: 112, pasos: 64, vol: 1, eco: 0.12, colchon: [], filtro: 400, volColchon: 0,
      extra: i => {
        const bar = i >> 4, st = i & 15, raiz = [48, 45, 41, 43][bar], menor = bar === 1, ac = menor ? [0, 3, 7, 12] : [0, 4, 7, 12], out = [];
        if (st === 0 || st === 8) out.push(bombo());
        if (st === 4 || st === 12) out.push(palma());
        if (st % 4 === 2) out.push(plati());
        if ([0, 6, 8, 14].includes(st)) out.push(['triangle', raiz - 12 + (st === 6 || st === 14 ? 12 : 0), 0.18, 0.2, 0.004]);
        if (st % 2 === 0) { const n = raiz + 12 + ac[(st / 2) % 4]; out.push(['sine', n, 0.14, 0.085, 0.003], ['triangle', n + 12, 0.08, 0.02, 0.003]); }
        const mel = { 0: 76, 3: 79, 6: 81, 10: 79, 12: 76, 16: 72, 19: 76, 22: 79, 28: 76, 32: 77, 35: 81, 38: 84, 42: 81, 44: 77, 48: 79, 51: 83, 54: 86, 58: 83, 60: 79 }[i];
        if (mel) out.push(['square', mel, 0.2, 0.026, 0.004]);
        return out; } },
    trabajo: { bpm: 96, pasos: 64, vol: 1, eco: 0.15, colchon: [], filtro: 400, volColchon: 0,
      extra: i => {
        const bar = i >> 4, st = i & 15, out = [];
        const walk = bar < 2 ? { 0: 38, 3: 41, 6: 45, 8: 47, 11: 45, 14: 41 } : { 0: 43, 3: 47, 6: 50, 8: 52, 11: 50, 14: 47 };
        if (walk[st]) out.push(['triangle', walk[st], 0.11, 0.24, 0.002]);
        if (st % 4 === 0) out.push(['ruido', 9000, 0.02, 0.05]);
        if (st % 8 === 4) out.push(['ruido', 3200, 0.03, 0.05]);
        if ((bar === 1 || bar === 3) && (st === 2 || st === 10)) { const top = bar === 1 ? [74, 77, 81] : [74, 79, 83]; for (const n of top) out.push(['sine', n, 0.1, 0.045, 0.002]); }
        if (bar === 3 && st === 15) out.push(['sine', 86, 0.16, 0.05, 0.002]);
        return out; } },
    libre: { bpm: 118, pasos: 64, vol: 1, eco: 0.25, colchon: [], filtro: 400, volColchon: 0,
      extra: i => {
        const bar = i >> 4, st = i & 15, raiz = [53, 50, 46, 48][bar], ac = bar === 1 ? [0, 3, 7, 10, 12, 15] : [0, 4, 7, 11, 12, 16], out = [];
        if (st === 0) for (const k of [0, 4, 7]) out.push(['sine', raiz + (bar === 1 && k === 4 ? 3 : k), 2.1, 0.045, 0.35]);
        if (st === 0 || st === 8) out.push(bombo(0.26));
        if (st === 4 || st === 12) out.push(palma(0.09));
        if (st % 2 === 1) out.push(plati(0.035));
        out.push(['triangle', raiz + 12 + ac[st % 6], 0.12, 0.05, 0.003]);
        if (st === 0 || st === 10) out.push(['triangle', raiz - 12, 0.3, 0.2, 0.004]);
        return out; } },
    control: { bpm: 128, pasos: 32, vol: 1, eco: 0.1, colchon: [], filtro: 400, volColchon: 0,
      extra: i => {
        const st = i & 15, raiz = i < 16 ? 55 : 52, out = [];
        if (st % 4 === 0) out.push(bombo(0.3));
        if (st % 4 === 2) out.push(plati(0.05));
        if (st === 4 || st === 12) out.push(palma(0.1));
        if (st % 2 === 0) out.push(['triangle', raiz - 12 + (st % 4 ? 12 : 0), 0.12, 0.2, 0.003]);
        out.push(['square', raiz + 12 + [0, 4, 7, 12, 16, 12, 7, 4][st % 8], 0.07, 0.022, 0.002]);
        return out; } },
    // arriba: la del juego de cortar. El mismo re menor, pero con pulso: bombo, palmas y un arpegio que no para.
    arriba: { bpm: 126, pasos: 32, vol: 1, colchon: [73.42, 110], filtro: 420, volColchon: 0.05, notas: {},
      extra: i => {
        const out = [], arp = [62, 65, 69, 74, 69, 65, 62, 57, 60, 65, 69, 72, 69, 65, 60, 57][Math.floor(i / 2) % 16];
        if (i % 4 === 0) out.push(['sine', 38, 0.2, 0.5, 0.004]);          // bombo
        if (i % 4 === 2) out.push(['ruido', 6500, 0.04, 0.1]);              // platillo
        if (i % 8 === 4) out.push(['ruido', 1700, 0.08, 0.2]);              // palmas
        if (i % 2 === 0) out.push(['triangle', arp, 0.16, 0.11, 0.004], ['sine', arp - 24, 0.2, i % 8 === 0 ? 0.22 : 0.08, 0.004]);
        return out;
      } },
  };
  for (const t of Object.values(TEMAS)) t.nota = (i, vuelta) => {
    const n = ((vuelta % 2 && t.notasB ? t.notasB : t.notas) || {})[i];
    return [...(n ? campana(n[0], n[1]) : []), ...(t.extra ? t.extra(i) : [])];
  };
  let pendiente = null;
  function ponerMusica(nombre, { vol = 1 } = {}) {
    if (!ctx) { pendiente = nombre; return; }
    if (!TEMAS[nombre] && ctx && !archivos['musica-' + nombre]) return; // v0.12: las que son solo archivo (selfie) sin archivo no suenan
    if (musica?.nombre === nombre && !musica.cortada) return;
    pararMusica(0.6);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ahora()); g.gain.exponentialRampToValueAtTime(vol, ahora() + (vol < 1 ? 2.5 : 0.8)); // v0.12: vol < 1 = entra bajo y lento (la del QR)
    g.connect(bus.musica);
    const m = { nombre, gain: g, cortada: false, paso: 0, prox: ahora() + 0.1, timer: null, extra: [] };
    if (archivos['musica-' + nombre]) {
      const v = tocarArchivo('musica-' + nombre, g, { loop: true });
      m.extra.push(v.s);
    } else {
      const tema = TEMAS[nombre];
      // eco largo y apagado para las notas sueltas (da el espacio de "cuarto vacío")
      const eco = ctx.createDelay(1.5), vuelve = ctx.createGain(), apaga = ctx.createBiquadFilter(), mojado = ctx.createGain();
      eco.delayTime.value = 0.56; vuelve.gain.value = 0.46; apaga.type = 'lowpass'; apaga.frequency.value = 1500; mojado.gain.value = tema.eco ?? 0.55;
      const notas = ctx.createGain(); notas.connect(g); notas.connect(eco);
      eco.connect(apaga).connect(vuelve).connect(eco); apaga.connect(mojado).connect(g);
      m.nodos = [eco, vuelve, apaga, mojado, notas];
      // colchón: por cada frecuencia, dos senos apenas desafinados y un triángulo bajito; el filtro se abre y se cierra
      // muy despacio y el volumen "respira"
      const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = tema.filtro; fl.Q.value = 0.7;
      const resp = ctx.createGain(); resp.gain.value = 0.8; fl.connect(resp).connect(g);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.045; lg.gain.value = tema.filtro * 0.45; lfo.connect(lg).connect(fl.frequency); lfo.start();
      const lfo2 = ctx.createOscillator(), lg2 = ctx.createGain(); lfo2.frequency.value = 0.11; lg2.gain.value = 0.2; lfo2.connect(lg2).connect(resp.gain); lfo2.start();
      m.extra.push(lfo, lfo2); m.nodos.push(fl, resp);
      tema.colchon.forEach((f, k) => {
        for (const [tipo, des, v] of [['sine', -0.17, 1], ['sine', 0.21, 1], ['triangle', 0, 0.3]]) {
          const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f + des;
          const og = ctx.createGain(); og.gain.value = tema.volColchon * v * (k === 1 && tema === TEMAS.oscura ? 0.45 : 1);
          o.connect(og).connect(fl); o.start(); m.extra.push(o);
        }
      });
      const dur16 = 60 / tema.bpm / 4;
      m.timer = setInterval(() => {
        if (m.cortada) return;
        while (m.prox < ahora() + 0.15) {
          for (const [tipo, n, d, v, atq] of tema.nota(m.paso % tema.pasos, Math.floor(m.paso / tema.pasos))) {
            if (tipo === 'ruido') ruido(m.prox, d, v * tema.vol, notas, { tipo: 'highpass', f: n });
            else osc(tipo, midi(n), m.prox, d + 0.05, v * tema.vol, notas, { ataque: atq ?? (tipo === 'sine' && d > 1 ? 0.3 : 0.005) });
          }
          m.paso++; m.prox += dur16;
        }
      }, 40);
    }
    musica = m;
  }
  function pararMusica(fade = 0.8) {
    if (!musica || !ctx) { pendiente = null; return; }
    const m = musica; musica = null;
    m.gain.gain.cancelScheduledValues(ahora());
    m.gain.gain.setTargetAtTime(0.0001, ahora(), fade / 4);
    setTimeout(() => { clearInterval(m.timer); m.extra.forEach(s => { try { s.stop(); } catch { /* */ } }); m.gain.disconnect(); (m.nodos || []).forEach(n => { try { n.disconnect(); } catch { /* */ } }); }, fade * 1000 + 300);
  }
  // estatuas: la musica se corta de golpe y despues sigue donde estaba
  function cortarMusica() {
    if (!musica) return;
    musica.cortada = true;
    musica.gain.gain.cancelScheduledValues(ahora()); musica.gain.gain.setTargetAtTime(0.0001, ahora(), 0.01);
  }
  function seguirMusica() {
    if (!musica) return;
    musica.cortada = false; musica.prox = ahora() + 0.05;
    musica.gain.gain.cancelScheduledValues(ahora()); musica.gain.gain.setTargetAtTime(1, ahora(), 0.05);
  }

  return { iniciar, listo, decir, callar, nivel, fx, zumbar, ponerMusica, pararMusica, cortarMusica, seguirMusica, ponerAmbiente, pararAmbiente, tieneVoz, planSilabas, archivos };
}
