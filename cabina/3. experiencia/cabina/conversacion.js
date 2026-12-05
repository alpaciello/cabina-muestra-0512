// La conversación animada por Agustín en Blender (R01-17, muestra del 05/12). Archivo NUEVO: no cambia cuerpo.js.
//
// Clip: cabina/anim/conversacion.json, exportado de `entorno tiesme/animacion y entorno tiesme.blend` (ArmatureAction,
// cuadros 5010–6706 = 2:47–3:43 de la simulada v0.11 a 30 cps): festeja la V, toca el micrófono, discute muda, la charla,
// se pega al vidrio, "¿Hola?", el golpe (3:36–3:38) y apoya la mano en el vidrio ("¿y si salimos?").
//
// Las voces grabadas no duran lo mismo que las de la simulada vieja y el mute espera a la persona: por eso el clip no
// corre de punta a punta, sino por TRAMOS que manda el director, cada uno estirado al tiempo real de su frase:
//   C.empezar(f)            → entra (fundido) y queda quieta en el cuadro f
//   C.hasta(f, seg)         → del cuadro actual al f en seg segundos (sin seg: a velocidad normal, 30 cps) y se queda
//   C.ir(f0, f, seg)        → salta al f0 (fundido corto, sin salto) y va al f
//   C.loop(a, b)            → a velocidad normal de a a b y vuelve a a (fundido), hasta otra orden
//   C.cuadroActual()        → para sincronizar golpes: await hasta(() => C.cuadroActual() >= 6527)
//   C.soltar(seg)           → vuelve a lo que diga el motor (las poses por programa) en seg s
//   C.cuadro(dt)            → cada cuadro, DESPUÉS de cuerpo.cuadro (igual que despertar.js)
// Pone los huesos tal cual Blender (cadera, estirón de cabeza, piernas), mezclados con el motor según el dial "propio"
// de cada parte (todoDeElla = Blender exacto). La cara no la toca (sigue con caraForzada).
import { cargarAnimacion, crearAnimacion } from './animaciones.js';

const suave = k => k * k * (3 - 2 * k);
const parteDe = n => n === 'neck' || n === 'head' ? 'cabeza' : /^(hips|spine\d?)$/.test(n) ? 'torso'
  : (/hand/.test(n) ? 'mano' : 'brazo') + (n.startsWith('left') ? 'Izq' : 'Der');

export function crearConversacion({ THREE, cuerpo, rig, bones, fbx = window.__tiesme?.fbx, anim: nombre = 'conversacion', activa = () => true }) {
  let anim = null, fuera = [], dentro = [], q0 = {}, pose = null, antes = null;
  const cargado = cargarAnimacion(new URL(`anim/${nombre}.json`, import.meta.url).href)
    .then(d => {
      anim = crearAnimacion(d, { THREE, modelo: fbx, bones });
      fuera = anim.huesos.filter(k => !rig[k]);
      dentro = anim.huesos.filter(k => rig[k]).map(k => [k, parteDe(k)]);
      for (const k of fuera) q0[k] = bones[k].quaternion.clone();
      pose = anim.nuevaPose(); antes = anim.nuevaPose();
      return true;
    })
    .catch(e => { console.error('[conversacion] no se pudo cargar la animación:', e); return false; });

  // modo: 'quieta' | 'va' (de f0 a f1 en dur) | 'loop' (a → b y vuelve)
  const st = { on: false, modo: 'quieta', f: 0, f0: 0, f1: 0, t: 0, dur: 0, la: 0, lb: 0, mez: 1, mezDur: 0, sal: -1, salDur: 0 };
  const qx = new THREE.Quaternion();

  function guardarAntes(desdeHuesos) {
    for (const k of anim.huesos) antes.q[k].copy(desdeHuesos ? bones[k].quaternion : pose.q[k]);
    for (const k of anim.mueven) antes.pos[k].copy(desdeHuesos ? bones[k].position : pose.pos[k]);
    for (const k of anim.estiran) antes.esc[k].copy(desdeHuesos ? bones[k].scale : pose.esc[k]);
  }
  const fundir = seg => { st.mez = seg > 0 ? 0 : 1; st.mezDur = seg; };
  const acotar = f => Math.max(anim.desde, Math.min(anim.hasta, f));

  function empezar(f, { entrada = 0.4 } = {}) {
    if (!anim) return false;
    guardarAntes(!st.on || st.sal >= 0); // si no estaba, desde cómo están los huesos ahora (lo del motor)
    Object.assign(st, { on: true, modo: 'quieta', f: acotar(f), sal: -1 });
    fundir(entrada);
    return true;
  }
  function hasta(f, seg = null) {
    if (!anim || !st.on) return 0;
    f = acotar(f);
    const dur = seg ?? Math.abs(f - st.f) / anim.fps;
    Object.assign(st, { modo: dur > 0 ? 'va' : 'quieta', f0: st.f, f1: f, t: 0, dur });
    if (dur <= 0) st.f = f;
    return dur;
  }
  function ir(f0, f, seg = null, { mezcla = 0.3 } = {}) {
    if (!anim) return 0;
    if (!st.on || st.sal >= 0) empezar(f0, { entrada: mezcla });
    else { guardarAntes(false); st.f = acotar(f0); fundir(mezcla); }
    if (f == null) { st.modo = 'quieta'; return 0; }
    return hasta(f, seg);
  }
  function loop(a, b) {
    if (!anim || !st.on) return;
    Object.assign(st, { modo: 'loop', la: acotar(a), lb: acotar(b) });
    if (st.f < st.la || st.f > st.lb) { guardarAntes(false); st.f = st.la; fundir(0.3); }
  }
  function soltar(seg = 0.8) {
    if (!anim || !st.on) return;
    if (seg <= 0) return apagar();
    if (st.sal < 0) { st.sal = 0; st.salDur = seg; }
  }
  function apagar() {
    if (!anim || !st.on) return;
    anim.soltar();
    for (const k of fuera) bones[k].quaternion.copy(q0[k]);
    st.on = false; st.sal = -1;
  }

  function cuadro(dt) {
    if (!anim || !st.on) return;
    if (!activa()) { apagar(); return; } // cambiaron de escena: todo como lo tenía el motor
    // avanzar el cuadro
    if (st.modo === 'va') {
      st.t += dt;
      const u = Math.min(1, st.t / st.dur);
      st.f = st.f0 + (st.f1 - st.f0) * u;
      if (u >= 1) st.modo = 'quieta';
    } else if (st.modo === 'loop') {
      st.f += dt * anim.fps;
      if (st.f >= st.lb) { guardarAntes(false); st.f = st.la; fundir(0.4); }
    }
    anim.enCuadro(st.f, pose);
    if (st.mez < 1) {
      st.mez = Math.min(1, st.mez + dt / st.mezDur);
      const k = suave(st.mez);
      for (const h of anim.huesos) pose.q[h].copy(qx.copy(antes.q[h]).slerp(pose.q[h], k));
      for (const h of anim.mueven) pose.pos[h].lerpVectors(antes.pos[h], pose.pos[h], k);
      for (const h of anim.estiran) pose.esc[h].lerpVectors(antes.esc[h], pose.esc[h], k);
    }
    // k = cuánto volvió a lo del motor (0 = Blender, 1 = suelto)
    let k = 0;
    if (st.sal >= 0) {
      st.sal += dt; k = suave(Math.min(1, st.sal / st.salDur));
      if (st.sal >= st.salDur) { apagar(); return; }
    }
    for (const h of fuera) bones[h].quaternion.copy(qx.copy(pose.q[h]).slerp(q0[h], k));
    for (const h of anim.mueven) bones[h].position.lerpVectors(pose.pos[h], anim.posInicial[h], k);
    for (const h of anim.estiran) bones[h].scale.lerpVectors(pose.esc[h], anim.escInicial[h], k);
    for (const [h, parte] of dentro) {
      const w = (cuerpo.P[parte]?.propio ?? 0) * (1 - k);
      if (w > 0.001) bones[h].quaternion.slerp(pose.q[h], Math.min(1, w));
    }
  }

  return {
    cargado, listo: () => !!anim, empezar, hasta, ir, loop, soltar, apagar, cuadro,
    activo: () => st.on, cuadroActual: () => (st.on ? st.f : -1),
    estado: () => ({ on: st.on, modo: st.modo, cuadro: +st.f.toFixed(1), f1: st.f1, sal: st.sal }),
    get anim() { return anim; },
  };
}
