// v0.9 (04/12) MATERIALES de tiesme y Richie (no toca el motor: se cambian desde acá, una vez cargado el modelo).
// - Punto 3 "sin brillo" (ref 01): Richie y el cuerpo de ella rebotaban luz. Todos los materiales pasan a mate: rugosidad
//   1, nada de metal y SIN la parte especular del sombreado (en three.js un material "estándar" con rugosidad 1 igual
//   deja un brillo ancho; acá se le saca a mano al shader). Queda solo la luz difusa, como un render sin specular.
// - Punto 2 "Richie habla": la textura de la VISERA (material richiev1_uvtext_test03, la de la boca con dientes) se cambia
//   entre dos PNG de Agustín según el volumen de la voz de Richie: boca cerrada / boca en O. Las PNG están en
//   cabina/img/ achicadas a 1024 (richie_boca_cerrada_1k.png, richie_boca_O_1k.png); las originales de 1500 al lado.
//   04/12 (O10-05): antes se le ponía al material de la gorra entera (richiev1_uvtext_test02) y tapaba el ojo animado
//   (mp4). Las PNG de boca están armadas sobre las UV de la visera: van solo ahí; la gorra queda con su mp4.

const GORRO = 'richiev1_uvtext_test03'; // la visera (la boca); el ojo (test02) no se toca
const TEX = { cerrada: 'cabina/img/richie_boca_cerrada_1k.png', abierta: 'cabina/img/richie_boca_O_1k.png' };

export function crearMateriales(api) {
  const { THREE, holder } = api;
  const mats = new Set(), gorro = [];
  holder.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) mats.add(m); });

  // ---------------------------------------------------------------- mate
  const MATE = '#include <aomap_fragment>\n  reflectedLight.directSpecular = vec3(0.0); reflectedLight.indirectSpecular = vec3(0.0);';
  let mates = 0;
  for (const m of mats) {
    if (!m.isMeshStandardMaterial) continue;
    m.roughness = 1; m.metalness = 0; m.envMapIntensity = 0;
    const antes = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { antes?.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', MATE); };
    m.customProgramCacheKey = () => 'cabinaMate';
    m.needsUpdate = true; mates++;
    if (m.name.replace(/\.\d+$/, '') === GORRO) gorro.push(m);
  }

  // ---------------------------------------------------------------- la boca de Richie
  const carga = new THREE.TextureLoader();
  const tex = {};
  for (const [k, f] of Object.entries(TEX)) {
    tex[k] = carga.load(f, undefined, undefined, () => console.warn('[cabina] falta la textura de Richie', f));
    tex[k].colorSpace = THREE.SRGBColorSpace; tex[k].wrapS = tex[k].wrapT = THREE.RepeatWrapping;
    tex[k].flipY = gorro[0]?.map?.flipY ?? true;
  }
  for (const m of gorro) { m.map = tex.cerrada; m.needsUpdate = true; }
  if (!gorro.length) console.warn('[cabina] no encontré el material de la visera de Richie (' + GORRO + ')');

  // boca(n): n = volumen de la voz de Richie (0 a 1) o 0 si no habla. Con un poco de "histéresis" (abre arriba de 0,09 y
  // cierra abajo de 0,05) y un mínimo de 70 ms por estado, para que no parpadee entre sílabas.
  let abierta = false, desde = 0;
  function boca(n, ahoraMs = performance.now()) {
    const quiere = abierta ? n > 0.05 : n > 0.09;
    if (quiere === abierta || ahoraMs - desde < 70) return abierta;
    abierta = quiere; desde = ahoraMs;
    for (const m of gorro) m.map = abierta ? tex.abierta : tex.cerrada; // (misma clase de textura: no hace falta recompilar)
    return abierta;
  }
  // ---------------------------------------------------------------- v0.10 (O10-18): brillo sobre el cuerpo de ella
  // En la revelación, en vez de pixelar toda la pantalla, se ilumina SOLO tiesme (el brillo queda "enmascarado" en su
  // cuerpo porque es su propio material el que brilla). Richie (materiales richie*) no brilla. brillo(k, color), k de 0 a 1.
  const cuerpoMats = [...mats].filter(m => m.emissive && !/richie/i.test(m.name));
  const emiBase = new Map(cuerpoMats.map(m => [m, { c: m.emissive.clone(), i: m.emissiveIntensity ?? 1 }]));
  const cBrillo = new THREE.Color();
  function brillo(k, color = 0xbfe0ff) {
    cBrillo.set(color);
    for (const m of cuerpoMats) { const b = emiBase.get(m); m.emissive.copy(b.c).lerp(cBrillo, Math.min(1, k)); m.emissiveIntensity = b.i + k * 0.9; }
  }
  console.log(`[cabina] materiales mate: ${mates} · gorro de Richie: ${gorro.length} · cuerpo que brilla: ${cuerpoMats.length}`);
  return { boca, abierta: () => abierta, gorro, brillo };
}
