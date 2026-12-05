// Animaciones de Blender en la cabina (R01-07; también la conversación de R01-17).
//
// El clip sale de _herramientas/exportar_animacion.py (cabina/anim/<nombre>.json): por hueso mixamorig, su giro,
// posición y escala respecto del padre, cuadro por cuadro, tal como quedan en Blender con controles, IK y
// restricciones. Acá se pasa al esqueleto del FBX que carga el motor y se entrega como "pose de ella" en el formato
// por hueso de cabina/cuerpo.js (el del grabador del gesto): { t, q: { hueso: Quaternion local }, cara: null }, más
// pos (huesos que además se corren: la cadera, la cabeza) y esc (huesos que se estiran: cabeza y cuello).
// Así, en la v0.12, la animación entra por el mismo lugar que lo "propio" de ella y el dial de partes la funde con el
// tracking (dial('todo', { propio: 0 }, 0.8)), sin dos sistemas peleando la pose.
//
// Conversión (sin adivinar ejes): el reposo de cada hueso en three.js se lee del "bind" del FBX (skeleton.boneInverses),
// que es el mismo reposo del .blend (medido: diferencia 0). Φ = mundo de Blender → modelo (un giro + escala, sacado de
// cadera, cabeza y brazos en reposo y controlado con todos los huesos). Por hueso, K = cómo están puestos los ejes del
// hueso en three.js respecto de Blender (fijo): K = reposoBlender⁻¹ · Φ⁻¹ · reposoThree.
//   local three (t) = K_padre⁻¹ · local Blender (t) · K_hueso        (la cadera: padre⁻¹ · Φ · mundo Blender · K)
// Ojo: el FBX arranca en una pose que NO es el reposo (el motor llama L0 a esa pose); la animación no depende de eso.
//
// Uso:
//   const datos = await cargarAnimacion('cabina/anim/despertar.json');
//   const anim = crearAnimacion(datos, { THREE, modelo: __tiesme.fbx, bones: __tiesme.bones });
//   anim.pose(t, { desde: 1, hasta: 60, loop: true })   // muestra pura en el segundo t (cuadros de Blender)
//   const rep = anim.reproductor({ tramos: { dormir: { desde: 1, hasta: 60, loop: true }, despertar: { desde: 60, hasta: 178 } } });
//   rep.ir('dormir'); ... rep.ir('despertar', { fundido: 0.3 }); cada cuadro: const p = rep.avanzar(dt)
//   anim.aplicar(p) pone los huesos directo (página de prueba, piernas) · anim.soltar() devuelve posiciones y escalas
//   anim.comoGrabacion(tramo) → cuerpo.reproducir(g, { vel: 1, exag: 1, veces: 1 }) (solo giros, ya anda hoy)

export async function cargarAnimacion(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`No se pudo cargar la animación ${url} (${r.status})`);
  const d = await r.json();
  if (d.formato !== 'tiesme-anim-2') throw new Error(`Formato desconocido en ${url}: ${d.formato} (volver a exportar)`);
  return d;
}

// mismo nombre de hueso que el motor (motor_v12/app.js, loadModel)
export const claveHueso = n => n.replace(/[^a-z0-9]/gi, '').toLowerCase().replace(/^mixamorig\d*/, '');

export function crearAnimacion(datos, { THREE, modelo, bones }) {
  const { Quaternion: Q, Vector3: V3, Matrix4: M4 } = THREE;
  const N = datos.cuadros, fps = datos.fps, primero = datos.desde;

  // ------------------------------------------------------------ reposo (bind) de cada hueso, en el espacio del modelo
  modelo.updateMatrixWorld(true);
  const raizInv = modelo.matrixWorld.clone().invert();
  const enModelo = o => raizInv.clone().multiply(o.matrixWorld);
  const bind = new Map();
  modelo.traverse(o => {
    if (!o.isSkinnedMesh || !o.skeleton) return;
    // three.js (modo "attached"): hueso en reposo = malla · bindMatrix⁻¹ · boneInverse⁻¹
    const base = enModelo(o).multiply(o.bindMatrix.clone().invert());
    o.skeleton.bones.forEach((b, i) => {
      const k = claveHueso(b.name);
      if (!bind.has(k)) bind.set(k, base.clone().multiply(o.skeleton.boneInverses[i].clone().invert()));
    });
  });
  const posDe = m => new V3().setFromMatrixPosition(m);

  // ------------------------------------------------------------ Φ: mundo de Blender → modelo (giro + escala)
  const pB = k => new V3(...datos.huesos[k].reposo);
  const marco = (up, lado) => {
    const y = up.clone().normalize();
    const x = lado.clone().sub(y.clone().multiplyScalar(lado.dot(y))).normalize();
    return new Q().setFromRotationMatrix(new M4().makeBasis(x, y, new V3().crossVectors(x, y)));
  };
  const p3 = k => posDe(bind.get(k));
  const upB = pB('head').sub(pB('hips')), ladoB = pB('leftarm').sub(pB('rightarm'));
  const up3 = p3('head').sub(p3('hips')), lado3 = p3('leftarm').sub(p3('rightarm'));
  const C = marco(up3, lado3).multiply(marco(upB, ladoB).invert()), Cinv = C.clone().invert();
  const esc = up3.length() / upB.length();
  const cadB0 = pB('hips'), cad30 = p3('hips');
  const PHI = new M4().makeTranslation(cad30.x, cad30.y, cad30.z)
    .multiply(new M4().makeScale(esc, esc, esc)).multiply(new M4().makeRotationFromQuaternion(C))
    .multiply(new M4().makeTranslation(-cadB0.x, -cadB0.y, -cadB0.z));
  const aModelo = v => new V3(...v).applyMatrix4(PHI);                                        // punto de Blender → modelo
  const aBlender = v => v.clone().sub(cad30).divideScalar(esc).applyQuaternion(Cinv).add(cadB0); // modelo → Blender

  // control: el reposo de Blender convertido tiene que caer sobre el reposo del FBX (en altura cadera–cabeza)
  let errorReposo = 0, peorHueso = '';
  const sinPar = [];
  for (const k of Object.keys(datos.huesos)) {
    if (!bind.has(k) || !bones[k]) { sinPar.push(k); continue; }
    const e = aModelo(datos.huesos[k].reposo).distanceTo(p3(k)) / up3.length();
    if (e > errorReposo) { errorReposo = e; peorHueso = k; }
  }

  // ------------------------------------------------------------ local three.js de cada hueso, cuadro por cuadro
  const claves = Object.keys(datos.huesos).filter(k => bind.has(k) && bones[k]);
  const K = {}, Kinv = {};
  for (const k of claves) {
    K[k] = new M4().fromArray(datos.huesos[k].reposoM).invert().multiply(PHI.clone().invert()).multiply(bind.get(k));
    Kinv[k] = K[k].clone().invert();
  }
  const pista = (arr, n, f) => (arr.length === n ? arr.slice(0, n) : arr.slice(f * n, f * n + n));
  const Q4 = {}, P3 = {}, S3 = {}; // por hueso: giro (todos), posición (los que se corren), escala (los que se estiran)
  const posInicial = {}, escInicial = {};
  let cizalla = 0, padresDistintos = [];
  const A = new M4(), L = new M4(), tq = new Q(), tp = new V3(), ts = new V3(), R = new M4();
  for (const k of claves) {
    const h = datos.huesos[k], kp = h.padre;
    const padre3 = bones[k].parent;
    const raiz = !kp || !K[kp];
    if (!raiz && padre3 !== bones[kp]) padresDistintos.push(k);
    const fija = raiz ? enModelo(padre3).invert().multiply(PHI) : Kinv[kp]; // lo que va a la izquierda
    const q = new Float32Array(N * 4), p = new Float32Array(N * 3), s = new Float32Array(N * 3);
    let prev = null;
    for (let f = 0; f < N; f++) {
      const lo = pista(h.loc, 3, f), ro = pista(h.rot, 4, f), es = pista(h.esc, 3, f);
      A.compose(tp.set(...lo), tq.set(...ro).normalize(), ts.set(...es));
      L.copy(fija).multiply(A).multiply(K[k]);
      L.decompose(tp, tq, ts);
      if (prev && prev.dot(tq) < 0) tq.set(-tq.x, -tq.y, -tq.z, -tq.w);
      (prev ||= new Q()).copy(tq);
      q.set([tq.x, tq.y, tq.z, tq.w], f * 4); p.set([tp.x, tp.y, tp.z], f * 3); s.set([ts.x, ts.y, ts.z], f * 3);
      // control: ¿se puede escribir como giro + posición + escala del hueso? (si no, hay "cizalla")
      R.compose(tp, tq, ts);
      for (let i = 0; i < 16; i++) cizalla = Math.max(cizalla, Math.abs(R.elements[i] - L.elements[i]) / Math.max(1e-9, ts.x));
    }
    Q4[k] = q;
    const varia = (arr, tol) => { for (let i = 3; i < arr.length; i++) if (Math.abs(arr[i] - arr[i % 3]) > tol * Math.max(1, Math.abs(arr[i % 3]))) return true; return false; };
    if (k === 'hips' || varia(p, 1e-3)) { P3[k] = p; posInicial[k] = bones[k].position.clone(); } // (1e-3: ruido de cuentas)
    if (varia(s, 1e-5)) { S3[k] = s; escInicial[k] = bones[k].scale.clone(); }
  }
  const mueven = Object.keys(P3), estiran = Object.keys(S3);
  const caderaInicial = posInicial.hips; // donde la deja el motor (para volver al tracking)

  // ------------------------------------------------------------ muestrear
  const lerp3 = (Arr, i, j, a, v) => v.set(Arr[i] + (Arr[j] - Arr[i]) * a, Arr[i + 1] + (Arr[j + 1] - Arr[i + 1]) * a, Arr[i + 2] + (Arr[j + 2] - Arr[i + 2]) * a);
  const nuevaPose = () => {
    const pos = Object.fromEntries(mueven.map(k => [k, new V3()]));
    return { t: 0, cuadro: primero, q: Object.fromEntries(claves.map(k => [k, new Q()])), pos, esc: Object.fromEntries(estiran.map(k => [k, new V3()])), cadera: pos.hips, cara: null };
  };
  const qa = new Q();
  // pose en un cuadro de Blender (con decimales: interpola entre cuadros)
  function enCuadro(cuadro, out = nuevaPose()) {
    const f = Math.max(0, Math.min(N - 1, cuadro - primero)), i = Math.max(0, Math.min(N - 2, Math.floor(f))), j = Math.min(N - 1, i + 1);
    const a = N > 1 ? f - i : 0;
    for (const k of claves) out.q[k].copy(qa.fromArray(Q4[k], i * 4).slerp(out.q[k].fromArray(Q4[k], j * 4), a));
    for (const k of mueven) lerp3(P3[k], i * 3, j * 3, a, out.pos[k]);
    for (const k of estiran) lerp3(S3[k], i * 3, j * 3, a, out.esc[k]);
    out.cuadro = cuadro;
    return out;
  }
  // cuadro de Blender en el segundo t de un tramo. loop: hasta = desde (el último cuadro vuelve al primero)
  function cuadroEn(t, { desde = primero, hasta = primero + N - 1, loop = false } = {}) {
    const largo = hasta - desde, c = t * fps;
    if (largo <= 0) return { cuadro: desde, fin: true };
    if (loop) return { cuadro: desde + (((c % largo) + largo) % largo), fin: false };
    return { cuadro: desde + Math.min(largo, Math.max(0, c)), fin: c >= largo };
  }
  function pose(t, tramo, out) {
    const { cuadro, fin } = cuadroEn(t, tramo);
    const p = enCuadro(cuadro, out);
    p.t = t; p.fin = fin;
    return p;
  }

  // ------------------------------------------------------------ reproductor: tramos en loop o de una vez, con fundido
  function reproductor({ tramos = { todo: {} }, fundido = 0.3 } = {}) {
    const p = nuevaPose(), antes = nuevaPose();
    const st = { tramo: null, nombre: null, t: 0, fin: false, fun: 1, funDur: 0, alTerminar: null };
    function ir(nombre, { fundido: fd = fundido, alTerminar = null } = {}) {
      if (!tramos[nombre]) throw new Error('No hay tramo ' + nombre);
      if (st.tramo && fd > 0) {
        for (const k of claves) antes.q[k].copy(p.q[k]);
        for (const k of mueven) antes.pos[k].copy(p.pos[k]);
        for (const k of estiran) antes.esc[k].copy(p.esc[k]);
        st.funDur = fd; st.fun = 0;
      } else st.fun = 1;
      Object.assign(st, { tramo: tramos[nombre], nombre, t: 0, fin: false, alTerminar });
    }
    function avanzar(dt) {
      if (!st.tramo) return null;
      st.t += dt;
      pose(st.t, st.tramo, p);
      if (st.fun < 1) {
        st.fun = Math.min(1, st.fun + dt / st.funDur);
        const k = st.fun * st.fun * (3 - 2 * st.fun);
        for (const h of claves) p.q[h].copy(qa.copy(antes.q[h]).slerp(p.q[h], k));
        for (const h of mueven) p.pos[h].lerpVectors(antes.pos[h], p.pos[h], k);
        for (const h of estiran) p.esc[h].lerpVectors(antes.esc[h], p.esc[h], k);
      }
      if (p.fin && !st.fin) { st.fin = true; st.alTerminar?.(st.nombre); }
      p.tramo = st.nombre;
      return p;
    }
    return { ir, avanzar, estado: st, pose: p, tramos };
  }

  // ------------------------------------------------------------ poner la pose en los huesos (directo, sin el motor)
  // peso 0–1 (mezcla con lo que tengan), solo = lista de claves, cadera/posiciones/escalas = si se aplican
  function aplicar(pq, { peso = 1, solo = null, posiciones = true, escalas = true } = {}) {
    const usa = k => !solo || solo.includes(k);
    for (const k of claves) if (usa(k)) { if (peso >= 1) bones[k].quaternion.copy(pq.q[k]); else bones[k].quaternion.slerp(pq.q[k], peso); }
    if (posiciones) for (const k of mueven) if (usa(k)) bones[k].position.lerp(pq.pos[k], peso);
    if (escalas) for (const k of estiran) if (usa(k)) bones[k].scale.lerp(pq.esc[k], peso);
  }
  // devolver posiciones y escalas a como las tenía el motor (al volver al tracking)
  function soltar() {
    for (const k of mueven) bones[k].position.copy(posInicial[k]);
    for (const k of estiran) bones[k].scale.copy(escInicial[k]);
  }

  // el tramo como grabación de cabina/cuerpo.js: cuerpo.reproducir(anim.comoGrabacion(tramo), { vel: 1, exag: 1, veces: 1 })
  // (así ya se puede ver hoy, sin cambiar cuerpo.js: solo giros de los huesos del tracking; sin cadera, escalas ni loop)
  function comoGrabacion({ desde = primero, hasta = primero + N - 1 } = {}) {
    const cuadros = [];
    for (let c = desde; c <= hasta; c++) cuadros.push({ t: (c - desde) / fps, q: enCuadro(c).q, cara: null });
    return { dur: (hasta - desde) / fps, cuadros };
  }

  return {
    nombre: datos.nombre, fps, cuadros: N, desde: primero, hasta: primero + N - 1, dur: (N - 1) / fps,
    huesos: claves, mueven, estiran, enCuadro, cuadroEn, pose, reproductor, aplicar, soltar, comoGrabacion, nuevaPose,
    aModelo, aBlender, caderaInicial, posInicial, escInicial,
    giroBlender: C.clone(), escala: esc,
    altoBlender: upB.length(), // cadera → cabeza en reposo, en unidades de Blender (para medir errores en %)
    diagnostico: { errorReposo, peorHueso, sinPar, huesos: claves.length, escala: esc, cizalla, padresDistintos, mueven, estiran },
  };
}
