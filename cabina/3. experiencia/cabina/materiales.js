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
// v0.11 (R01-06): tres bocas. dientes = la textura original de la visera (richiev1_uvtext_test04.png del modelo, la de
// los brackets; la test03 es la visera sin boca), achicada a 1024. Es la base despierto.
const TEX = { dientes: 'cabina/img/richie_boca_dientes_1k.png', cerrada: 'cabina/img/richie_boca_cerrada_1k.png', abierta: 'cabina/img/richie_boca_O_1k.png' };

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
  for (const m of gorro) { m.map = tex.dientes; m.needsUpdate = true; }
  if (!gorro.length) console.warn('[cabina] no encontré el material de la visera de Richie (' + GORRO + ')');

  // v0.11 (R01-06) boca(n, modo): n = volumen de la voz de Richie (0 a 1).
  // - 'habla': según el volumen, con histéresis (para subir o bajar hay que pasar el umbral con margen) y un mínimo de
  //   80 ms por estado: bajo = cerrada, medio = dientes, alto = O (UMBRAL).
  // - 'despierto' (no habla): dientes, quieta. Al terminar cada intervención vuelve sola acá.
  // - 'dormido': solo O y cerrada, siguiendo el ronquido (abre con el sonido, cierra en el silencio entre uno y otro).
  const UMBRAL = { dientes: [0.07, 0.04], abierta: [0.33, 0.24] }; // [para subir a ese estado, para bajar de él]
  let estado = 'dientes', desde = 0;
  function poner(e) { estado = e; for (const m of gorro) m.map = tex[e]; } // (misma clase de textura: no hace falta recompilar)
  function boca(n, modo = 'habla', ahoraMs = performance.now()) {
    let quiere;
    if (modo === 'v010') quiere = n > (estado === 'abierta' ? 0.05 : 0.09) ? 'abierta' : 'cerrada'; // guion.v011.boca = false: como la v0.10
    else if (modo === 'despierto') quiere = 'dientes';
    else if (modo === 'dormido') quiere = n > (estado === 'abierta' ? 0.05 : 0.1) ? 'abierta' : 'cerrada';
    else {
      const nivel = estado === 'abierta' ? 2 : estado === 'dientes' ? 1 : 0;
      let k = nivel;
      if (nivel < 2 && n > UMBRAL.abierta[0]) k = 2;
      else if (nivel === 2 && n < UMBRAL.abierta[1]) k = n > UMBRAL.dientes[1] ? 1 : 0;
      else if (nivel === 0 && n > UMBRAL.dientes[0]) k = 1;
      else if (nivel === 1 && n < UMBRAL.dientes[1]) k = 0;
      quiere = ['cerrada', 'dientes', 'abierta'][k];
    }
    if (quiere !== estado && ahoraMs - desde >= 80) { poner(quiere); desde = ahoraMs; }
    return estado;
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
  // ---------------------------------------------------------------- v0.12 (05/12, Agustín): ojo de Richie CERRADO mientras
  // duerme: se PAUSA el mismo mp4 del ojo en el cuadro 72 (ojo cerrado), así el color es idéntico (con una PNG aparte la
  // gorra se veía más oscura: "de repente cambia el color de Richie"). Al despertarse el mp4 vuelve a correr desde el
  // principio ("cuando aprieta, ya arranca la animación habitual").
  const OJO_CERRADO = (72 + 0.5) / 30; // s del mp4 (30 cps)
  const ojoVideos = [...new Set([...mats].filter(m => m.name === 'richiev1_uvtext_test02' && m.map?.image?.play).map(m => m.map.image))];
  let ojoCerrado = false;
  function ojoDormido(on) {
    on = !!on;
    for (const v of ojoVideos) {
      if (on && (!v.paused || !ojoCerrado)) { v.pause(); try { v.currentTime = OJO_CERRADO; } catch (e) {} }
      else if (!on && ojoCerrado) { try { v.currentTime = 0; } catch (e) {} v.play().catch(() => {}); }
    }
    ojoCerrado = on;
  }
  return { boca, abierta: () => estado === 'abierta', estadoBoca: () => estado, gorro, brillo, ojoDormido };
}
