// El despertar de Blender en la cabina (R01-07, muestra del 05/12). Archivo NUEVO: no cambia cuerpo.js.
//
// Cómo entra: cuerpo.reproducir(grabación) ya pone, hueso por hueso, una "grabación" como lo propio de ella (es lo que
// usa la repetición del gesto). Acá la animación de Blender (cabina/anim/<anim>.json, vía animaciones.js) se arma como
// esa grabación: el motor la recibe por el mismo lugar que todo lo de ella y el dial de partes la puede fundir con el
// tracking. Lo que cuerpo.js no hace lo pone cuadro(dt) directo en los huesos, con el mismo reloj:
//   - la POSICIÓN de la cadera (el motor nunca la corre),
//   - el ESTIRÓN de cabeza y cuello (escala animada de Ctrl_Head),
//   - las PIERNAS y demás huesos que el motor no maneja (no están en su rig),
//   - (exacta) los huesos del rig tal cual Blender: el motor les pone un tope de velocidad (12–14 rad/s) y un filtro que
//     achatan los movimientos rápidos de la animación (medido: hasta 26 % de la altura en la punta de un dedo). Se
//     mezclan con lo que dejó el motor según el dial de cada parte (propio 1 = Blender exacto), así el fundido al
//     tracking sigue andando.
//
// Uso (desde el director):
//   const D = crearDespertar({ THREE, cuerpo, rig: api.rig, bones: api.bones, fbx: window.__tiesme.fbx, guion });
//   D.listo()                       → true cuando cargó el clip (si no, usar lo de antes)
//   D.dormir()                      → durmiendo en loop (cuadros guion.despertarBlender.dormir) hasta que la toquen
//   await esperar(D.despertar())    → del final del loop al último cuadro; devuelve los segundos hasta que termina
//   D.cuadro(dt) en cada cuadro, DESPUÉS de cuerpo.cuadro(dt) (el motor ya movió los huesos; después se dibuja)
//
// Al terminar (guion.despertarBlender.alFinal):
//   'pose'     (por defecto) vuelve, en `fundido` s, a la pose propia que tenga cuerpo (la de la v0.11 después de
//              despertarse: reposo). Sigue siendo "de ella" (propio 1): el tracking se prende recién en la escena 2,
//              como en la v0.11 (en la escena 1 ella bosteza y posa sola).
//   'tracking' al llegar al último cuadro, dial de todo menos la cara a propio 0 en `fundido` s (te empieza a copiar).
// Si alguien corta la grabación (cuerpo.limpiar(), otra cuerpo.reproducir), suelta todo solo: cadera, escalas y piernas
// vuelven a como estaban.
import { cargarAnimacion, crearAnimacion } from './animaciones.js';

const SIN_CARA = ['cabeza', 'torso', 'brazoIzq', 'brazoDer', 'manoIzq', 'manoDer'];
const suave = k => k * k * (3 - 2 * k);
// parte del dial de cada hueso del rig (igual que cuerpo.js)
const parteDe = n => n === 'neck' || n === 'head' ? 'cabeza' : /^(hips|spine\d?)$/.test(n) ? 'torso'
  : (/hand/.test(n) ? 'mano' : 'brazo') + (n.startsWith('left') ? 'Izq' : 'Der');
const POR_DEFECTO = {
  anim: 'despertar',
  dormir: [1, 60],   // cuadros del loop "durmiendo" (Agustín, 05/12: "loop 1–60, después despierta")
  empalme: 0.3,      // s: el final del loop se funde con el principio (el 60 no es igual al 1: 18° en una pierna)
  vaiven: false,     // true: el loop va y vuelve (1→60→1…) en vez de empalmar
  entrada: 0.3,      // s: del cuadro del loop en que la tocan al primero del despertar (sin salto)
  fundido: 0.8,      // s: del último cuadro a la pose de después (o al tracking)
  quieta: 0.25,      // s: queda quieta en la pose de después antes de soltar la grabación
  alFinal: 'pose',   // 'pose' | 'tracking'
  exacta: true,      // los huesos del rig tal cual Blender (sin el tope de velocidad ni el filtro del motor)
};

export function crearDespertar({ THREE, cuerpo, rig, bones, fbx = window.__tiesme?.fbx, guion = {}, config = null, url = null }) {
  const cfg = { ...POR_DEFECTO, ...(config || guion.despertarBlender || {}) };
  let anim = null, error = null, fuera = [], dentro = [], q0 = {}, pose = null, tmp = null;
  const cargado = cargarAnimacion(url || new URL(`anim/${cfg.anim}.json`, import.meta.url).href)
    .then(d => {
      anim = crearAnimacion(d, { THREE, modelo: fbx, bones });
      fuera = anim.huesos.filter(k => !rig[k]);                       // los que el motor no mueve (piernas, puntas…)
      dentro = anim.huesos.filter(k => rig[k]).map(k => [k, parteDe(k)]);
      for (const k of fuera) q0[k] = bones[k].quaternion.clone();      // cómo los deja el FBX (para devolverlos)
      pose = anim.nuevaPose(); tmp = anim.nuevaPose();
      return true;
    })
    .catch(e => { error = e; console.error('[despertar] no se pudo cargar la animación:', e); return false; });

  // modo: null (suelto) | 'dormir' | 'despertar'
  const st = { modo: null, t: 0, cuadro: 0, durAnim: 0, durTotal: 0, dialHecho: false, desde: null, qA: null, qT: null };

  // a → b en k, todos los huesos (giros, posiciones, escalas). out puede ser b.
  const qx = new THREE.Quaternion();
  function mezclar(a, b, k, out) {
    for (const h of anim.huesos) out.q[h].copy(qx.copy(a.q[h]).slerp(b.q[h], k));
    for (const h of anim.mueven) out.pos[h].lerpVectors(a.pos[h], b.pos[h], k);
    for (const h of anim.estiran) out.esc[h].lerpVectors(a.esc[h], b.esc[h], k);
    return out;
  }

  // ---------------------------------------------------------------- durmiendo (loop)
  // largo del loop en cuadros: L (d0 → d1). Con empalme, los últimos F cuadros se funden con los primeros y el loop
  // dura L − F (sin salto); con vaivén, 2L (ida y vuelta).
  function rango() {
    const fps = anim.fps, d0 = Math.max(anim.desde, cfg.dormir[0]), d1 = Math.min(anim.hasta, Math.max(d0 + 6, cfg.dormir[1]));
    const L = d1 - d0, F = cfg.vaiven ? 0 : Math.min(Math.round(cfg.empalme * fps), Math.floor(L / 2));
    return { d0, d1, L, F, M: cfg.vaiven ? 2 * L : L - F };
  }
  function poseDormir(t, out) {
    const { d0, L, F, M } = rango(), x = ((t * anim.fps) % M + M) % M;
    if (cfg.vaiven) return anim.enCuadro(x > L ? d0 + 2 * L - x : d0 + x, out);
    anim.enCuadro(d0 + x, out);
    if (x < F) mezclar(anim.enCuadro(d0 + L - F + x, tmp), out, x / F, out);
    return out;
  }
  const marcar = (t, q, c) => ({ t, q, cara: null, desp: true, c });
  const copiaQ = q => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, v.clone()]));

  function dormir() {
    if (!anim) return 0;
    const { M } = rango(), cuadros = [];
    for (let i = 0; i < M; i++) { const p = poseDormir(i / anim.fps, anim.nuevaPose()); cuadros.push(marcar(i / anim.fps, p.q, p.cuadro)); }
    cuerpo.dial(SIN_CARA, { propio: 1 }, 0);
    cuerpo.reproducir({ dur: M / anim.fps, cuadros }, { vel: 1, exag: 1, veces: 1e6 });
    Object.assign(st, { modo: 'dormir', t: 0, dialHecho: false, desde: null, qA: null, qT: null });
    return 0; // (no termina: sigue hasta despertar() o hasta que corten la grabación)
  }

  // la pose propia de cuerpo ahora (sin la "vida"), como giro local de cada hueso del rig
  function poseDeCuerpo() {
    const qT = {};
    const deshacer = cuerpo.aplicarPose(JSON.parse(JSON.stringify(cuerpo.actual)));
    for (const [k, r] of Object.entries(rig)) if (r) qT[k] = r.bone.quaternion.clone();
    deshacer();
    return qT;
  }

  // ---------------------------------------------------------------- despertar (una vez) → segundos hasta que termina
  function poseDespertar(t, out) {
    anim.pose(t, { desde: inicioDesp(), hasta: anim.hasta }, out);
    if (st.desde && t < cfg.entrada) mezclar(st.desde, out, suave(t / cfg.entrada), out);
    return out;
  }
  // v0.12: cuadro donde arranca el despertar (guion.despertarBlender.desde; si no, el final del loop)
  function inicioDesp() { const d = +cfg.desde; return d > anim.desde && d < anim.hasta ? d : rango().d1; }
  function despertar() {
    if (!anim) return 0;
    const d1 = inicioDesp(), fps = anim.fps, N = anim.hasta - d1;
    // desde dónde: la pose del loop en que la tocaron (para entrar sin salto)
    st.desde = st.modo === 'dormir' ? poseDormir(st.t, anim.nuevaPose()) : null;
    const cuadros = [];
    for (let i = 0; i <= N; i++) { const p = poseDespertar(i / fps, anim.nuevaPose()); cuadros.push(marcar(i / fps, p.q, d1 + i)); }
    // cola: del último cuadro a la pose de después (alFinal 'pose') o quieta en el último (alFinal 'tracking')
    const durAnim = N / fps, qA = copiaQ(cuadros[cuadros.length - 1].q);
    const qT = cfg.alFinal === 'pose' ? poseDeCuerpo() : null;
    const nCola = Math.ceil((cfg.fundido + cfg.quieta) * fps);
    for (let j = 1; j <= nCola; j++) cuadros.push(marcar(durAnim + j / fps, cola(qA, qT, j / fps), anim.hasta));
    const dur = durAnim + nCola / fps;
    cuerpo.reproducir({ dur, cuadros }, { vel: 1, exag: 1, veces: 1 });
    Object.assign(st, { modo: 'despertar', t: 0, durAnim, durTotal: dur, dialHecho: false, qA, qT });
    return dur;
  }
  // giros de la cola a los tf segundos del último cuadro
  function cola(qA, qT, tf, out = {}) {
    const k = qT ? suave(Math.min(1, tf / cfg.fundido)) : 0;
    for (const h of Object.keys(qA)) (out[h] ||= new THREE.Quaternion()).copy(qA[h]).slerp(qT?.[h] || qA[h], k);
    return out;
  }

  // ---------------------------------------------------------------- soltar: todo como lo tenía el motor
  function soltar() {
    if (!anim) return;
    anim.soltar();
    for (const k of fuera) bones[k].quaternion.copy(q0[k]);
    Object.assign(st, { modo: null, desde: null, qA: null, qT: null });
  }
  function parar() { if (st.modo) { if (cuerpo.reproduciendo() && (cuerpo.cuadroRep()?.desp ?? true)) cuerpo.pararRepro(); soltar(); } }

  // ---------------------------------------------------------------- cada cuadro (después de cuerpo.cuadro)
  const qCola = {};
  function cuadro(dt) {
    if (!anim || !st.modo) return;
    // ¿cortaron la grabación? (cambio de escena, cuerpo.limpiar(), otra grabación)
    const rep = cuerpo.cuadroRep?.();
    if (!cuerpo.reproduciendo() || (st.t > 0 && rep && !rep.desp)) { soltar(); return; }
    st.t += dt;
    let k = 0, qRig = pose.q; // k = cuánto volvió a como lo tenía el motor (0 = la animación, 1 = suelto)
    if (st.modo === 'dormir') poseDormir(st.t, pose);
    else {
      poseDespertar(st.t, pose);
      const tf = st.t - st.durAnim;
      if (tf >= 0) {
        if (cfg.alFinal === 'tracking' && !st.dialHecho) { cuerpo.dial(SIN_CARA, { propio: 0 }, cfg.fundido); st.dialHecho = true; }
        k = suave(Math.min(1, tf / cfg.fundido));
        qRig = cola(st.qA, st.qT, tf, qCola);
      }
    }
    st.cuadro = pose.cuadro;
    for (const h of fuera) bones[h].quaternion.copy(qx.copy(pose.q[h]).slerp(q0[h], k));
    for (const h of anim.mueven) bones[h].position.lerpVectors(pose.pos[h], anim.posInicial[h], k);
    for (const h of anim.estiran) bones[h].scale.lerpVectors(pose.esc[h], anim.escInicial[h], k);
    // huesos del rig: Blender exacto, mezclado con lo del motor según el dial de su parte
    if (cfg.exacta) for (const [h, parte] of dentro) {
      const w = cuerpo.P[parte]?.propio ?? 0;
      if (w > 0.001 && qRig[h]) bones[h].quaternion.slerp(qRig[h], Math.min(1, w));
    }
    if (st.modo === 'despertar' && st.t >= st.durTotal) soltar();
  }

  return {
    cargado, listo: () => !!anim, error: () => error, cfg,
    dormir, despertar, cuadro, parar, soltar,
    durmiendo: () => st.modo === 'dormir', despertando: () => st.modo === 'despertar',
    estado: () => ({ modo: st.modo, t: st.t, cuadro: st.cuadro, durAnim: st.durAnim, durTotal: st.durTotal, dialHecho: st.dialHecho }),
    get anim() { return anim; }, get fuera() { return fuera; }, get pose() { return pose; }, // (para las pruebas)
  };
}
