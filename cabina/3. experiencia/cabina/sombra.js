// v0.2 SOMBRA en la pared del teatrito y FIGURA del número.
// - La sombra es tiesme dibujada de negro desde una cámara aparte (la "luz"), en cada cuadro, en una textura que se
//   muestra en un plano detrás de ella. Si gira o mueve los brazos, la sombra cambia de verdad.
// - La figura es la misma silueta pero de tiesme puesta en la pose de la figura (se "hornea" una vez al empezar el
//   ensayo): así la figura siempre es una sombra posible y, si la pose encaja, se tapan exacto.
// - El encaje compara la dirección de brazos y antebrazos (en ejes de ella) y el giro del cuerpo con los de la figura.
// Dónde y de qué tamaño se ve la sombra, y la figura, están en guion.js (sombra, figura).

export function crearSombra(api, cuerpo, guion) {
  const { THREE, scene, renderer, holder, rig } = api;
  const V3 = THREE.Vector3, DEG = Math.PI / 180;
  const CAPA = 5, W = 704, H = 768; // ancho: que entren los brazos en V (con 512 se cortaban)
  // samples: bordes suavizados (sin eso el contorno de la sombra se veía en escalera)
  const rtS = new THREE.WebGLRenderTarget(W, H, { samples: 4 }), rtF = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
  for (const rt of [rtS, rtF]) rt.texture.colorSpace = THREE.SRGBColorSpace;
  holder.traverse(o => { if (o.isMesh) o.layers.enable(CAPA); });

  // la "luz": cámara ortogonal de frente, encuadrando de la cadera hasta arriba de la cabeza (con brazos arriba)
  const pos = n => rig[n]?.bone.getWorldPosition(new V3());
  holder.updateMatrixWorld(true);
  const cabeza = pos('head') || new V3(0, 1.6, 0), cadera = pos('hips') || pos('spine') || new V3(0, 1, 0);
  const torso = Math.max(0.2, cabeza.y - cadera.y);
  const alto = torso * 2.1, ancho = alto * W / H;
  const centro = new V3(cabeza.x, cadera.y + alto * 0.4, cabeza.z);
  // la profundidad tiene que abarcar todo el cuerpo girado con los brazos estirados (el modelo mide ~1600 unidades):
  // antes la cámara estaba a 20 unidades y cortaba el cuerpo (sombra hueca, figura girada sin brazos)
  const cam = new THREE.OrthographicCamera(-ancho / 2, ancho / 2, alto / 2, -alto / 2, torso * 0.1, torso * 12);
  cam.position.set(centro.x, centro.y, centro.z + torso * 6); cam.lookAt(centro); cam.layers.set(CAPA);
  // de los dos lados, como los materiales de ella (todos son DoubleSide)
  const negro = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }), blanco = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });

  // los dos planos en la pared (detrás de ella): primero la sombra y, encima, la figura (contorno dorado + relleno
  // suave, para que se lea aunque la sombra la tape; cuando "sale", el relleno se enciende)
  const plano = (material, orden) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), material);
    m.renderOrder = orden; m.visible = false; scene.add(m);
    return m;
  };
  const cfg = guion.sombra;
  // abajo se desvanece (el cuadro de la luz corta a la altura de la cadera)
  const fundido = document.createElement('canvas'); fundido.width = 4; fundido.height = 64;
  { const g = fundido.getContext('2d'), gr = g.createLinearGradient(0, 64, 0, 0); gr.addColorStop(0, '#000'); gr.addColorStop(cfg.fundido ?? 0.16, '#fff'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); }
  const pSom = plano(new THREE.MeshBasicMaterial({ map: rtS.texture, alphaMap: new THREE.CanvasTexture(fundido), color: new THREE.Color(cfg.colorSombra), transparent: true, opacity: cfg.opSombra, depthWrite: false }), -2);
  const matFig = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    // v0.8: figura como la de Agustín (After): relleno caqui, contorno fino amarillo, se esfuma hacia abajo; brillo = cuando sale
    uniforms: { opac: { value: 1 }, map: { value: rtF.texture }, color: { value: new THREE.Color(cfg.colorFigura) }, colorBorde: { value: new THREE.Color(cfg.colorBorde || cfg.colorFigura) }, relleno: { value: cfg.opFigura }, brillo: { value: 0 },
      fundido: { value: cfg.fundido ?? 0.16 }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, grosor: { value: cfg.borde ?? 4 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float opac; uniform sampler2D map; uniform vec3 color; uniform vec3 colorBorde; uniform float relleno; uniform float brillo; uniform float fundido; uniform vec2 px; uniform float grosor; varying vec2 vUv;
      void main() {
        float a = texture2D(map, vUv).a, m = 0.0;
        for (int i = 0; i < 12; i++) { float ang = float(i) * 0.5236; m = max(m, texture2D(map, vUv + vec2(cos(ang), sin(ang)) * px * grosor).a); }
        float borde = clamp(m - a, 0.0, 1.0);
        vec3 c = mix(mix(color, vec3(1.0), brillo * 0.55), colorBorde, borde);
        gl_FragColor = vec4(c, max(borde, a * relleno) * smoothstep(0.0, fundido, vUv.y) * opac);
        #include <colorspace_fragment>
      }`,
  });
  const pFig = plano(matFig, -1);
  // dónde está en la pared (se puede volver a llamar después de cambiar guion.sombra, para probar valores)
  let baseY = 0;
  function ubicar() {
    for (const [m, dz] of [[pSom, 0], [pFig, 0.002]]) {
      m.position.set(centro.x + cfg.x * torso, centro.y + cfg.y * torso, centro.z - cfg.atras * torso + dz);
      m.scale.setScalar(cfg.escala);
    }
    baseY = pFig.position.y;
    pSom.material.opacity = cfg.opSombra;
    matFig.uniforms.grosor.value = cfg.borde ?? 4;
  }
  ubicar();

  function pasada(rt, mat) {
    const prevRT = renderer.getRenderTarget(), col = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha();
    const bg = scene.background, ov = scene.overrideMaterial;
    scene.background = null; scene.overrideMaterial = mat;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, cam);
    renderer.setRenderTarget(prevRT); renderer.setClearColor(col, a);
    scene.background = bg; scene.overrideMaterial = ov;
  }

  // ---------------------------------------------------------------- la figura
  // se hornea siempre con ella en su lugar (si la escena arranca mientras sube desde abajo, la figura salía corrida)
  let fig = guion.figura, horneada = false;
  const lugar = holder.position.clone();
  function hornear(f = guion.figura) {
    fig = f;
    const restaurar = cuerpo.aplicarPose(f.pose);
    const ry = holder.rotation.y, p0 = holder.position.clone();
    holder.rotation.y = ry + ((f.giro || 0) - cuerpo.giro()) * DEG;
    holder.position.copy(lugar).add(cuerpo.corrimientoGiro(f.giro || 0)); // v0.2.1: girada sobre su eje, como en vivo
    holder.updateMatrixWorld(true);
    pasada(rtF, blanco);
    holder.rotation.y = ry; holder.position.copy(p0);
    restaurar();
    horneada = true;
  }

  // ---------------------------------------------------------------- cuánto encaja (0 a 1)
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  // v0.5.1: los brazos se comparan como SOMBRA: de frente (afuera y arriba), sin la profundidad, que en la pared no se
  // ve y es lo más ruidoso de la cámara. Antes se comparaba en 3D con 45° de tolerancia lineal y la V no llegaba nunca.
  // Si el brazo apunta casi todo hacia la cámara (su sombra es corta), no cuenta.
  function encaje() {
    const d = cuerpo.dirBrazos(), e = guion.ensayo || {};
    const bien = e.tolBien ?? 15, nada = e.tolNada ?? 50;
    let suma = 0, n = 0;
    for (const lado of ['brazoIzq', 'brazoDer']) for (const s of ['brazo', 'ante']) {
      const a = d[lado]?.[s], b = fig.pose[lado]?.[s];
      if (!a || !b) continue;
      n++;
      const la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]);
      if (la < 0.4 * Math.hypot(...a) || !lb) continue; // sombra corta: el brazo va hacia la cámara
      const cos = clamp((a[0] * b[0] + a[1] * b[1]) / (la * lb), -1, 1), grados = Math.acos(cos) / DEG;
      suma += clamp((nada - grados) / (nada - bien));
    }
    const brazos = n ? suma / n : 0;
    const giro = clamp(1 - Math.abs(cuerpo.giro() - (fig.giro || 0)) / 40);
    // v0.8: con la figura de frente (giro 0) cuenta solo la pose de los brazos (antes el giro lo ponía ella)
    if (!(fig.giro || 0)) return { brazos, giro, total: brazos };
    return { brazos, giro, total: brazos * 0.6 + giro * 0.4 };
  }

  // ---------------------------------------------------------------- cada cuadro
  let visible = false, brillo = 0, brilloObj = 0, figOn = false;
  // v0.9 (punto 4, como el After de Agustín): la silueta tiene su propia entrada, separada de tiesme. caer() la esconde
  // "espera" segundos (mientras ella se achica y baja), después la deja caer desde arriba con un rebote y, cuando
  // aterriza, aparecen por tramos las manos negras (tu sombra).
  // v0.11 (R01-13, medido cuadro por cuadro en "coord estatua explicado.mp4"): sin rebote. La silueta asoma arriba y
  // baja en caida.seg (0,45 s) frenando al final, de casi transparente a opaca; cuando se apoya, las manos (tu sombra)
  // aparecen en gris y se oscurecen hasta negro (manos: [desde, hasta] s después de apoyarse).
  const caida = { t: Infinity, espera: 0, seg: 0.45, alto: cfg.caeAlto ?? 1.6, manos: cfg.manos ?? [0.15, 0.55] };
  const gris = new THREE.Color(cfg.grisManos ?? '#8a8a8a'), negroSom = new THREE.Color(cfg.colorSombra);
  const rebote = k => { const n = 7.5625, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + 0.75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + 0.9375 : n * (k -= 2.625 / d) * k + 0.984375; };
  function caer({ espera = 0.65, seg = 0.45, viejo = false } = {}) { Object.assign(caida, { t: -espera, seg, viejo }); cuadroCaida(0); }
  function cuadroCaida(dt) {
    caida.t += dt;
    if (caida.viejo) { // guion.v011.estatua = false: como la v0.10 (cae 3,2 torsos con rebote; manos por tramos)
      const k = clamp(caida.t / caida.seg);
      pFig.position.y = baseY + (1 - rebote(k)) * 3.2 * torso; pFig.visible = figOn && caida.t > 0;
      const som = clamp((caida.t - caida.seg) / 0.36);
      pSom.material.color.copy(negroSom); pSom.material.opacity = cfg.opSombra * (Math.floor(som * 3) / 3) * fade.k;
      matFig.uniforms.opac.value = fade.k; return;
    }
    const k = clamp(caida.t / caida.seg), e = 1 - (1 - k) ** 3; // baja parejo y frena al final
    pFig.position.y = baseY + (1 - e) * caida.alto * torso;
    pFig.visible = figOn && caida.t > 0;
    const [m0, m1] = caida.manos, tm = caida.t - caida.seg;
    const km = tm < m0 ? -1 : clamp((tm - m0) / Math.max(0.01, m1 - m0));
    pSom.material.color.copy(gris).lerp(negroSom, Math.max(0, km));
    pSom.material.opacity = (km < 0 ? 0 : cfg.opSombra) * fade.k;
    matFig.uniforms.opac.value = (0.15 + 0.85 * k * k) * fade.k; // de casi transparente a opaca mientras cae
  }
  // v0.10 (O10-22): desvanecer(seg) = la silueta y la sombra se esfuman en su lugar (sin achicarse ni volver arriba);
  // al terminar se esconden. Cualquier mostrar() vuelve a la opacidad entera.
  const fade = { k: 1, vel: 0 };
  function desvanecer(seg = 0.5) { fade.vel = 1 / Math.max(0.05, seg); }
  function cuadro(dt) {
    if (!visible) return;
    if (fade.vel) { fade.k = Math.max(0, fade.k - fade.vel * dt); if (fade.k <= 0) { mostrar(false); return; } }
    cuadroCaida(dt);
    pasada(rtS, negro);
    brillo += (brilloObj - brillo) * Math.min(1, dt * 6);
    matFig.uniforms.relleno.value = cfg.opFigura + (1 - cfg.opFigura) * brillo; matFig.uniforms.brillo.value = brillo;
  }
  function mostrar(on, { figura = true } = {}) {
    fade.k = 1; fade.vel = 0; matFig.uniforms.opac.value = 1;
    visible = on; pSom.visible = on; figOn = on && figura && horneada; pFig.visible = figOn && caida.t > 0;
    if (!on) caida.t = Infinity;
  }

  return {
    hornear, encaje, cuadro, mostrar, ubicar,
    figura: on => { figOn = on && visible && horneada; pFig.visible = figOn && caida.t > 0; },
    desvanecer, caer, cayo: () => caida.t >= caida.seg,
    brillar: k => { brilloObj = k; },
    visible: () => visible,
    _prueba: { rtS, rtF, cam, renderer, pasada }, // para revisar desde la consola
  };
}
