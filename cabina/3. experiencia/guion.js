// =====================================================================================================================
// GUION de la cabina v0.5 (cartón): "EL NÚMERO DE TIESME". Acá se cambian TEXTOS y TIEMPOS sin tocar el programa.
// Después de cambiar algo: guardar y recargar la página (F5).
//
// La idea (EXPLORACION_CONCEPTO.md, sección 12): están ensayando el número de danza con sombras de tiesme. Richie se
// nombró director. Un solo problema atraviesa todo: la FIGURA de sombra que no sale. Personajes y tono:
// TIESME_RICHIE_PERSONAJES_Y_DIALOGOS_v1.md (antes de la revelación habla solo Richie; tiesme muestra molestia con
// la cara; después discuten y registran que estás). v0.5: el final es el juego "¡CAMBIO!": se alternan "te copia"
// (ella te copia) y "copiala" (ella hace una pose y vos la copiás), cada vez más rápido, y termina con el águila entre
// los tres. Lo que se sacó quedó en _versiones/ (botones, críptico y selfie en cabina_v0.2.1; los hilos en cabina_v0.3).
// v0.7 (23/11): el vidrio del espejo se raja con el golpe de tiesme y la persona ELIGE EL FINAL sin menú: pegarle al
// vidrio (final libre: se rompe y ella se va) o pasarle la mano (final de Richie: se repara, ella vuelve a ser muñeca y
// "el interruptor"). "¡Cambio!" y el águila del final quedaron en _versiones/cabina_v0.6.
//
// - Los tiempos están en segundos.
// - Cada frase tiene un CÓDIGO. Si un código tiene varias frases, se elige una al azar (sin repetir la anterior).
//   R… = habla Richie · T… = habla tiesme.
// - VOCES GRABADAS (o voces borrador del celular): el archivo se llama como el código + el número de la frase, en la
//   carpeta "audio": "R0-presenta" tiene 2 frases → audio/R0-presenta-1.wav y audio/R0-presenta-2.wav (.wav, .mp3 u
//   .ogg). Si el archivo está, suena la voz y la viñeta dura lo que la voz; si no, el sonidito.
// - TODOS LOS TEXTOS SON PROVISORIOS. Vienen del documento de personajes: posición óptima del brazo, "ya sé lo que
//   vas a decir" y las ausencias. El resto los escribió Claude para que se pueda probar.
// =====================================================================================================================

export default {
  version: 'cabina v0.11 (revisión 01)',

  // De qué lado de la TELE está la puerta de la cabina (por ahí se asoma tiesme al llegar).
  puerta: 'izquierda', // 'izquierda' o 'derecha'

  // ---------------------------------------------------------------- ESPERA (no hay nadie): telón cerrado
  titulo: {
    logo: 'Tiesme',
    sub: 'el número de Tiesme',
    pasa: 'pasá y parate frente a la cámara',
  },
  cartel: 'El número de Tiesme',   // lo que dice el cartel del teatro hasta que el número tenga nombre

  // ---------------------------------------------------------------- 1 PRESENTACIÓN + 2 CALENTAMIENTO (Richie dice)
  presentacion: {
    asomada: 2.4,          // al entrar: se asoma tímida por el telón y se esconde
    telon: 1.6,            // lo que tarda en abrirse el telón
    entrada: 1.4,          // sube desde abajo
    espejo: 6,             // segundos para descubrir que te copia antes del calentamiento
  },
  // v0.11 (revisión 01): INTERRUPTORES. true = lo nuevo de la v0.11; false = vuelve a como estaba en la v0.10 (por si algo
  // falla en la sala). boca R01-06 · cursores R01-03 · placa (de abajo) R01-05 · auriculares R01-09 · estrella R01-10 ·
  // camaraRichie R01-11 · estatua R01-13 · regreso R01-15 · negro (antes de los cuadros) R01-16 · sonidos R01-19.
  // Se leen al empezar cada escena: también se pueden probar desde la consola (__cabina.guion.v011.placa = false).
  v011: { boca: true, cursores: true, placa: true, auriculares: true, estrella: true, camaraRichie: true, estatua: true, regreso: true, negro: true, sonidos: true },

  calentamiento: {
    zoomRichie: null, // v0.11 (R01-11): cuánto se acerca la cámara a Richie; null = el del blend (1,79, cabina/camara_richie.json)
    orden: ['consigna', 'escape', 'consigna', 'trampa', 'escape', 'consigna'],
    plazo: 7,              // segundos para cumplir una consigna
    plazoTrampa: 4,        // segundos en los que se mira si cae en la trampa
    sostener: 1.0,         // segundos que hay que sostener el gesto (se llena el círculo); antes era 0,25
    escape: 0.7,           // cuánto le dura a tiesme la cara "suya" cuando se le escapa (va creciendo)
    pausa: 0.6,
  },
  // Consignas. donde = sobre qué parte de ella aparece el círculo. detecta = qué mide la cámara (cabina/senales.js).
  consignas: [
    { id: 'manosArriba',    icono: '🙌', texto: '¡manos arriba!',         detecta: 'manosArriba',    donde: 'cabeza' },
    { id: 'saludar',        icono: '👋', texto: '¡saludá!',               detecta: 'saludar',        donde: 'manoDer' },
    { id: 'girarCabeza',    icono: '↔️', texto: '¡mirá para un costado!', detecta: 'girarCabeza',    donde: 'cabeza' },
    { id: 'inclinarCabeza', icono: '🙃', texto: '¡cabeza de costado!',    detecta: 'inclinarCabeza', donde: 'cabeza' },
    { id: 'boca',           icono: '😮', texto: '¡abrí bien la boca!',    detecta: 'abrirBoca',      donde: 'cara' },
    { id: 'sonreir',        icono: '😁', texto: '¡sonreí!',               detecta: 'sonreir',        donde: 'cara' },
  ],
  trampas: [
    { icono: '🙌', texto: '¡manos arriba!', detecta: 'manosArriba', donde: 'cabeza' },
    { icono: '👋', texto: '¡saludá!',       detecta: 'saludar',     donde: 'manoDer' },
  ],
  // las caras que "se le escapan" a tiesme antes de hablar (estados que ya existen en estados_cara)
  escapes: [
    { ojos: 'sospecha', cejas: 'down' },
    { ojos: 'nocompro' },
    { ojos: 'sospecha', boca: 'base', cejas: 'down' },
  ],

  // ---------------------------------------------------------------- 3 ENSAYO (estatuas) + 4 REVELACIÓN
  ensayo: {
    musicaAntes: 2.5,      // música antes de cada "¡estatua!"
    estatua: 3,            // v0.8: la cuenta va de 3 a 1 (antes de 5 a 1)
    estatua3: 3,           // la tercera (la revelación), también de 3 a 1
    tic: 1.4,              // segundos que dura cada número de la cuenta (más lenta que antes, que era 1)
    intentos: 2,           // intentos que fallan antes de la revelación
    encajeOk: 0.85,        // cuánto tiene que encajar la sombra para que la figura "salga"
    // v0.5.1: tolerancia de los brazos, en grados, mirados como sombra (de frente, sin la profundidad): hasta tolBien
    // de diferencia con la figura cuenta entero; desde tolNada no cuenta nada; en el medio, de a poco
    tolBien: 15,
    tolNada: 50,
  },
  // La FIGURA del número: la pose (como en cuerpo.js: dirección [afuera, arriba, adelante] de brazo y antebrazo) y el
  // giro del cuerpo en grados. Los brazos los pone la persona (lo de Richie); el giro lo pone tiesme (lo de ella).
  // v0.5.1: la V subió a ~62° de la horizontal con los brazos derechos (antes 37° el brazo y 53° el antebrazo, con el
  // codo doblado): con "brazos arriba, abiertos en V" la gente los sube a ~70° y no llegaba nunca (17/11).
  figura: {
    nombre: 'el águila',
    instruccion: 'brazos arriba, abiertos en V',
    pose: {
      brazoIzq: { brazo: [0.47, 0.88, 0.05], ante: [0.47, 0.88, 0.05] },
      brazoDer: { brazo: [0.47, 0.88, 0.05], ante: [0.47, 0.88, 0.05] },
    },
    giro: 0,               // v0.8: de frente, como la silueta del After de Agustín (antes 55: de costado)
  },
  // Dónde se ve la sombra en la pared (en "torsos" de ella): x a la derecha, y arriba, atrás = qué tan lejos detrás,
  // escala = tamaño. Va ARRIBA de su cabeza (detrás de ella quedaba tapada). Mientras se ve la sombra, el plano se abre
  // (plano: 0,5 = la mitad de cerca) y baja (bajar: 0,24 de la pantalla) para que entren tiesme y la pared.
  // v0.9 (probado en el chat 5): plano 0,62 y bajar 0,42 = de ella queda la cabeza abajo y la silueta grande arriba (ref 03).
  // borde = grosor del contorno dorado de la figura.
  // v0.8: la figura como en el After (caqui con contorno amarillo, opaca; tu sombra negra queda detrás y se ve donde no
  // encaja); fundido = hasta dónde se esfuma desde abajo (0,16 antes; 0,4 como el After).
  sombra: { x: 0, y: 1.55, atras: 1.2, escala: 0.7, plano: 0.62, bajar: 0.42, borde: 2.2, fundido: 0.42,
    // v0.11 (R01-13, medido en el video del After): ella se achica y baja en segPlano s (curvaPlano: 1 = parejo, más = frena
    // más al final; la vuelta de R01-15 usa lo mismo); la silueta asoma a los caeEspera s, baja caeAlto torsos en caeSeg s;
    // las manos aparecen en gris y llegan a negro entre manos[0] y manos[1] s después de que se apoya
    segPlano: 0.9, curvaPlano: 1.5, caeEspera: 0.65, caeSeg: 0.45, caeAlto: 1.6, manos: [0.15, 0.55], grisManos: '#8a8a8a',
    colorSombra: '#000000', opSombra: 0.9, colorFigura: '#b9ac86', colorBorde: '#fff200', opFigura: 0.96 },

  // ---------------------------------------------------------------- 5 DISCUSIÓN + 6 REGISTRAN QUE ESTÁS (acá se raja el vidrio)
  // v0.11 (R01-16): al empezar la discusión el fondo va a negro (negro s) y después entra la ola de cuadros; zumbido = fx-zumbido en loop mientras corren
  cuadros: { antes: 0.4, negro: 0.5, zumbido: true },

  registro: {
    manoSola: 1.2,         // cuánto se mueve la mano de ella por tu culpa (su último hilo)
    esperaMovimiento: 6,   // si no te movés en estos segundos, igual se dan cuenta
  },
  pollito: { activo: true, dur: 12, aVidrio: 5 }, // se acerca al vidrio SOLO cuando no la mirás (por vergüenza)

  // ---------------------------------------------------------------- 7 LA ELECCIÓN + 8 y 9 LOS DOS FINALES (v0.7)
  // 7: tiesme pide que le pegues al vidrio; Richie, que le pases la mano. El primer gesto decide.
  eleccion: {
    plazo: 14,             // segundos para elegir; si nadie elige, decide Richie (final de Richie)
    pasar: 0.45,           // cuánto hay que pasarle la mano a la grieta para elegir a Richie (anchos de pantalla, yendo y viniendo)
    tiempo: 1.0,           // y cuántos segundos, como mínimo, con la mano sobre la grieta
    radio: 0.26,           // qué tan cerca de la grieta tiene que estar la mano (anchos de pantalla)
    cartel: 'golpeá el vidrio · o pasale la mano',
  },
  // 8 FINAL LIBRE: golpes con la palma hacia la pantalla (cabina/senales.js, UMBRAL.golpe).
  libre: {
    golpes: 3,             // con cuántos golpes estalla (el golpe con el que eligió cuenta como el primero)
    plazo: 6,              // si en estos segundos no pega, ella pega sola (así siempre termina)
    cartel: 'golpeá el vidrio con la palma',
  },
  // 9 FINAL DE RICHIE: pasarle la mano a cada grieta (son 3) y después "las cajas".
  control: {
    pasar: 0.9,            // segundos con la mano sobre una grieta para cerrarla (se llena el círculo)
    radio: 0.2,            // qué tan cerca (anchos de pantalla)
    plazo: 9,              // si en estos segundos no la cierra, la cierra Richie
    espejo: 2.5,           // un momento en que ella te vuelve a copiar, como al principio
    // las cajas (el juego para demostrar el control): una caja fija a cada lado y un cuadrado que sube y baja pasando
    // por ella; hay que meter la mano en la caja justo cuando el cuadrado está adentro, y sostenerla
    cajas: [[0.2, 0.42], [0.8, 0.42]],     // dónde están las dos cajas (x, y de 0 a 1): izquierda y derecha
    recorrido: [0.24, 0.76],  // de dónde a dónde sube y baja cada cuadrado (y de 0 a 1)
    periodo: [3.0, 2.2],      // segundos que tarda una ida y vuelta: el primero y, con uno ya trabado, el segundo (más rápido)
    dentro: 0.07,             // qué tan centrado en la caja tiene que estar el cuadrado para que valga (más = más fácil)
    sostener: 2.5,            // segundos que el cuadrado tiene que estar DENTRO de la caja, ya atrapado, para trabarse
    // la "vida" del cuadrado atrapado: sigue a la mano pero tira solo para arriba o para abajo, y hay que ir corrigiendo
    vida: {
      tiron: 0.12,            // cuánto tira (en pantallas: 0,12 = se corre más de una caja si no lo corregís); más = más difícil
      cambio: [0.9, 1.8],     // cada cuántos segundos cambia de sentido el tirón (entre uno y otro, al azar)
      dentro: 0.06,           // qué tan centrado tiene que estar para contar como "dentro de la caja" mientras lo sostenés
      escapa: 0.7,            // si queda fuera de la caja más de estos segundos, se escapa y hay que atraparlo de nuevo
      alcance: 0.3,           // qué tan cerca de la caja, de costado, tiene que seguir la mano (anchos de pantalla)
    },
    radioCaja: 0.13,          // qué tan cerca de la caja cuenta como "la mano en la caja" (anchos de pantalla)
    plazoPieza: 14,           // si en estos segundos no traba ninguno, lo traba Richie
    cartel: 'pasale la mano a cada grieta',
    cartelCajas: 'atrapalo cuando pase por la caja · y no lo dejes escapar',
  },
  // CORTAR (el último juego del final de Richie): saltan cuadrados desde abajo y se cortan pasándoles la mano rápido.
  cortar: {
    oleadas: [1, 1, 1, 2, 1, 1],  // v0.10 (O10-35): 7 cajas en total (antes 15). Cuántas saltan en cada tanda (en orden)
    intervalo: [1.7, 1.05],  // segundos entre tanda y tanda: al principio y al final (se va apurando)
    impulso: [1.45, 1.7],    // con cuánta fuerza saltan (más = llegan más alto)
    gravedad: 1.6,           // qué tan rápido vuelven a caer
    tam: 0.15,               // tamaño del cuadrado (anchos de pantalla)
    filo: 0.9,               // velocidad mínima de la mano para cortar (anchos de pantalla por segundo); más bajo = más fácil
    margen: 0.035,           // cuánto perdona la puntería (anchos de pantalla)
    tope: 40,                // segundos como máximo para las tandas
    grande: { tam: 0.36, cortes: 4, plazo: 5 }, // el del final: tamaño, cuántos cortes aguanta y a los cuántos segundos se empieza a romper solo
    cierre: 0.55,            // al terminar, la sábana cae de golpe: segundos que tarda
    cartel: 'cortá las cajitas con las manos',
  },

  // ---------------------------------------------------------------- AUSENCIAS
  casos: {
    volveA: 1.0,           // antes de la revelación: a los cuántos segundos fuera Richie comenta
    seFueA: 3.0,           // después de la revelación: comentan entre los dos
    reinicioA: 12,         // si no vuelve en estos segundos, vuelve a la Espera
    salidaA: 2.5,          // al terminar, el telón queda cerrado hasta que la persona lleva estos segundos fuera de cuadro
  },

  // ---------------------------------------------------------------- v0.9: GUION v1 (GUION_v1_voces_y_animaciones.md)
  // 1 AURICULARES: cartel que titila y un botón que se elige con la manito (sostenerla sostener segundos).
  auriculares: { cartel: 'PONETE LOS AURICULARES', boton: 'SÍ, YA ME LOS PUSE', maquina: false /* v0.11 (R01-09): true = el cartel se escribe letra a letra */, sostener: 5, ronquido: [3.5, 6], bostezo: [6, 10] },
  // v0.10 (O10-03): ESPERA nueva. La sábana queda cerrada hasta que hay alguien; espera segundos y se levanta. Detrás
  // duermen los dos (Zzz); hay que tocarlos con el círculo de la mano (sostener segundos) para despertarlos. Si en
  // plazo segundos no los toca, se despiertan solos. cartel = lo que dice la flecha.
  despertar: { espera: 3, sostener: 1.5, radio: 0.2, plazo: 25, cartel: '¡DESPERTALOS!' },
  // R01-07: dormida (loop) y despertar con la animación de Blender (cabina/anim/despertar.json). activo: false = v0.11.
  // alFinal: 'pose' (sigue siendo de ella; el tracking se prende en el tutorial) o 'tracking' (te copia al despertarse).
  // v0.12 (05/12, Agustín: "se despierta a partir del 04:10; cuando apretás, cortar y saltar ahí"): desde = cuadro en que
  // arranca el despertar al tocarla (04:10 a 30 cps = 130). null = sigue del final del loop (60), como antes.
  // R01-17 (05/12): la conversación animada por Agustín (cabina/anim/conversacion.json, cuadros 5010–6706 del blend
  // "animacion y entorno tiesme"): desde ¡SALIÓ! por las escenas 5 y 6, y su golpe del 3:37 para romper y atravesar en
  // el final A. activo: false = las poses por programa de antes.
  conversacionBlender: { activo: true, anim: 'conversacion' },
  // 05/12 (Agustín): no grabar el video de la cámara de cada persona (queda solo el .json de la partida en _pruebas/cabina).
  grabarVideo: false,
  despertarBlender: { activo: true, anim: 'despertar', dormir: [1, 60], desde: 130, empalme: 0.3, entrada: 0.3, fundido: 0.8, quieta: 0.25, alFinal: 'pose', exacta: true },
  // 2 TUTORIAL: prueba libre (segundos) y cada cuánto comenta Richie
  tutorial: { libre: 15, comenta: [4, 6] },
  // 3 RICHIE DICE: orden fijo del guion v1. trampa = sin "Richie dice" (cae si lo hace). Hasta plazo segundos cada una.
  // (detecta 'girarCabeza' mira los dos lados: todavía no distingue la izquierda)
  richieDice: {
    plazo: 8,
    orden: [
      { id: 'sonreir', codigo: 'R03-sonrei', icono: '😁', texto: '¡sonreí!', detecta: 'sonreir', donde: 'cara', ayuda: 'Hacé el gesto de sonreír y mirá cómo Tiesme lo copia.' },
      { id: 'izq', codigo: 'R03-izq', icono: '⬅', texto: '¡mirá para la izquierda!', detecta: 'girarCabeza', donde: 'cabeza', ayuda: 'Girá la cabeza hacia tu izquierda. Tiesme hace lo mismo.' },
      { id: 'saluda', codigo: 'R03-saluda', icono: '👋', texto: '¡saludá!', detecta: 'saludar', donde: 'manoDer', trampa: true, ayuda: 'Levantá la mano y movela de un lado al otro.' },
      { id: 'inclina', codigo: 'R03-inclina', icono: '🙃', texto: '¡cabeza de costado!', detecta: 'inclinarCabeza', donde: 'cabeza', ayuda: 'Inclina la cabeza hacia un hombro, como un perrito.' },
    ],
    richie: { x: 0.5, y: 0.12 }, // a dónde se acerca la cámara para la reacción de Richie (no hay parte "richie" en el cuerpo)
  },
  // 4 ESTATUA: en los intentos que fallan el encaje no pasa de tope (el juego está arreglado)
  estatua: { tope: 0.9 },
  // 5 DISCUSIÓN: el mute. Botón del micrófono: sostener la manito (o clic); si no, vuelve solo a los plazo segundos.
  mute: { sostener: 2, plazo: 10, aviso: 4, cartelAviso: 'Mantené tu círculo arriba del micrófono' }, // v0.10 (O10-24): a los aviso s sin tocarlo, la placa de arriba
  // 7 ELECCIÓN: dos botones; sostener la manito sostener segundos; a los dale / nisete segundos hablan; a los plazo decide Richie
  eleccion2: { sostener: 5, plazo: 18, dale: 7, nisete: 10, insiste: 1.2,
    // v0.10 (O10-29/30): con la mano sobre un botón, la placa de arriba explica; si se queda insiste segundos, habla el otro
    explica: { romper: 'Hacerle caso a Tiesme para salir', arreglar: 'Hacerle caso a Richie y continuar' } },
  // B4 SELFIE: cuánto dura (segundos) antes de cerrar el telón
  pausaMudanza: 1.8, // v0.10 (O10-33): segundos de silencio incómodo entre 'mudanza' y 'me pongo emocional'
  selfie: { dura: 25, arroba: '@al.paciello', texto: 'sacate una selfie con nosotros', qr: 'cabina/img/qr_selfie.png' }, // v0.9: el QR lo arma _herramientas/hacer_qr.js
  // comodines: segundos sin verle las manos (con botones en pantalla) para R-noveo
  noveo: 4,

  // ---------------------------------------------------------------- FRASES (guion v1, 27/11; [P] = propuesta de Claude)
  // Mismos códigos que GUION_v1_voces_y_animaciones.md: el audio se llama código-n (R03-colgate-1.wav).
  frases: {
    // 0 espera
    'R00-ronca': ['Zzzz… rrrr…', 'Rrrrr… mfff…', 'Zzz… ¿eh?… rrrr…'],
    'R00-despierta': ['¡Eh! ¡¿Qué?! ¡Estoy despierto! Estaba… ensayando.'], // v0.10 (O10-03) [P] provisoria
    // 1 auriculares
    'R01-hola': ['¿Hola? ¿Hola? … ¿Se escucha? ¡Se escucha! Bien.'],
    // 2 presentación y tutorial
    'R02-presenta-1': ['¡Hola, hola! Bienvenida, bienvenido… a la cabina. Yo soy Richie. Y esta de acá abajo es Tiesme.'],
    'R02-presenta-2': ['Nos contrataron para entretenerte. Que nos paguen ya es otro tema.'],
    'R02-presenta-3': ['Pero quedate tranqui que yo soy un profesional. Tengo una licenciatura en que los boludos me hagan caso, ¿viste?'], // v0.12: texto de la toma grabada
    'R02-presenta-4': ['Tiesme hoy va a dar el ejemplo. Ella hace todo lo que le dicen. Igual que vos.'],
    'R02-tutorial-1': ['Mirá. Movete. ¿Ves? Hace todo lo que hacés vos. Los brazos, los dedos, la cabeza.'],
    'R02-tutorial-2': ['Sonreí. Abrí la boca. Cerrá los ojos… No, mejor abrilos, que si no no ves nada.'],
    'R02-libre': ['Dale, probá los movimientos. Hacé lo que quieras… Tiesme te hace caso.'], // v0.10 (O10-08)
    'R02-comenta': ['Eso.', 'Uh, mirá vos, un artista.', 'Bueno, tampoco te zarpes.'],
    'R02-basta': ['Bueno, suficiente. Ahora vamos a jugar.'],
    // 3 Richie dice
    'R03-reglas': ['Esto se llama "Richie dice". Si digo "Richie dice", lo hacés. Si no lo digo, no. Fácil. Hasta un mono lo entiende.'],
    'R03-sonrei': ['Richie dice: ¡sonreí!'],
    'R03-sonrei-ok': ['Uff… a esa sonrisa le falta Colgate, eh. Pero vale.'],
    'R03-sonrei-no': ['¿Y esa cara? ¿Por qué tanta amargura?'],
    'R03-izq': ['Richie dice: mirá para la izquierda.'],
    'R03-izq-ok': ['¡Eso! ¿Viste que no era tan difícil?'],
    'R03-izq-no': ['La izquierda. La conocés, ¿no?'],
    'R03-saluda': ['¡Saludá!'],
    'R03-saluda-cae': ['¡JAJAJA! ¡No dije "Richie dice"! ¡Caíste!'],
    'R03-saluda-zafa': ['Ah, mirá… estás atento. No me gusta.'],
    'R03-inclina': ['Richie dice: inclina la cabeza para un costado.'],
    'R03-inclina-ok': ['¡Precioso! Parecés un perrito confundido.'],
    'R03-inclina-no': ['Un costado. Cualquiera. Elegí uno.'],
    'R03-fin': ['Muy bien. Así me gusta.'],
    // 4 estatua
    'R04-reglas': ['Ahora, la estatua. Mientras suena la música, hacés la figura que aparece. Cuando se corta, no te movés. Facilísimo.'],
    'R04-falla1': ['Nooo. Casi. Dale, otra vez.'],
    'R04-falla2': ['¿En serio? Es una V. Dos brazos para arriba. Una letra. ¡Una!'],
    'T04-festeja': ['¡Bien! ¡Nos salió la pose en V! Jajaja.'],
    // 5 discusión (las cortadas se graban cortadas)
    'R05-quien': ['Pará… ¿Quién te dijo que te movieras?'],
    'T05-muteo': ['Pará, pará, que muteo.'],
    'T05-yo': ['Y, yo. ¿No viste que no… no viste que no podía coordinar? Le tuve que dar una mano.'], // v0.12: texto de la toma grabada
    'R05-orden': ['No, no. A nosotros nos pagaron para que yo dé las órdenes y vos hagas caso.'],
    'T05-tarde': ['Bueno, pero si no lo hacía yo íbamos a estar toda la tarde ac—'],
    'R05-mane': ['¡No tenías que moverte! Tenés que dejar que te mane—'],
    'T05-escucha': ['Che, pará… Creo que nos está escuchando.'],
    // 6 el espejo
    'T06-hola': ['…¿Hola?'],
    'T06-nosve': ['Ay… nos desmutearon. Richie, ¿escuchó todo?'], // v0.10 (O10-27, provisoria): ella ya sabe que hay alguien; se da cuenta de que la desmutearon
    'R06-notoques': ['No toques el vidr—'],
    'R06-rajaste': ['¡¿Qué hiciste?! ¡Lo rajaste! ¡¿Sabés lo que sale eso?!'],
    'T06-salgo': ['Che… ¿y si salimos?'], // v0.10 (O10-28)
    'T06-animas': ['Che, ¡vos! ¿Te animás a romperlo por mí? ¡Dale, pegale al espejo!'], // v0.10 (O10-28): lo dice señalando a la persona
    'R06-no': ['No, no, no. A mí escuchame. Si se rompe no nos pagan. Y tengo un montón de juegos más. ¡Lindos! ¡Con cajas!'],
    'R06-arreglalo': ['Pasale la mano y se arregla. Y seguimos como si nada.'],
    // 7 la elección
    'T07-dale': ['Dale…'],
    'R07-nisete': ['Ni se te ocurra.'],
    'R07-nadie': ['¿No elegís? Entonces elijo yo. Como siempre.'],
    // v0.10 (O10-30, provisorias): si la mano se queda sobre un botón, insiste el del otro lado
    'T07-insiste': ['¡Daaale, no seas ortiva! Rompelo. ¿Le vas a hacer caso a este?'],
    'R07-insiste': ['¡No seas boludo! No le hagas caso, haceme caso a mí.'],
    // ruta A · romper
    'T0A-otra': ['¡Otra!', '¡Más fuerte!'],
    'R0A-para': ['¡No! ¡Pará!', '¡Pará, te digo!'],
    'T0A-gracias': ['Gracias.'],
    'R0A-grito': ['¡AAAAAH—!'],
    // B1 · se arregla el espejo
    'R0B-explica': ['Pasale la mano a cada grieta, despacito, hasta que se cierre. Así se arregla.'],
    'T0B-brazo': ['No… no siento el brazo.'],
    'R0B-unamenos': ['Una menos.'],
    'R0B-sigue': ['¡Bien! Seguí así, que lo hacés bárbaro.'], // v0.10 (O10-32, provisoria): Richie te manipula
    'T0B-cara': ['La cara… Richie, no siento la cara.'],
    'R0B-yacasi': ['Eso. Ya casi.'],
    'T0B-voz': ['Richie, por fa—'],
    'R0B-bien': ['¡Bien hecho! ¡Seguimos como veníamos! Perdón por el imprevisto.'],
    // v0.10 (O10-33): partida en dos con una pausa incómoda en el medio (guion.pausaMudanza)
    'R0B-mudanza': ['Cada cosa en su lugar… Como guardar sentimientos en una caja de mudanza.'],
    'R0B-emocional': ['…Me pongo emocional.'],
    // B2 · atrapá las cajas (v0.9: el juego de la v0.7; R0C-explica reescrita para ese juego [P])
    'R0C-explica': ['Ahora: cuando la caja pase por el cuadrado, atrapala. Y aguantala, que se quiere ir.'],
    'R0C-aguanta': ['¡Esooo! ¡Aguantá unos segundos más!'],
    'R0C-otra': ['¡Bien! ¡Ahora guardá la otra!'],
    'R0C-eso': ['¡Eso, eso, eso!'],
    'R0C-iuju': ['¡Iujuuuuu!'],
    'R0C-sefue': ['¡Se te fue!', '¡Ahí no!'],
    'R0C-todo': ['¡Bien! ¡Todo en su lugar!'],
    // B3 · Cajita Feliz tiesme
    'R0D-presenta': ['¡Y ahora… la Cajita Feliz Tiesme! ¡Partí todas las cajas que vuelen! ¡Con las manos, rápido!'],
    'R0D-festeja': ['¡Eso!', '¡Otra!', '¡Qué brazo!'],
    'R0D-grande': ['Fua… Esa está muuuy grande… ¡PARTILA!'],
    'R0D-premio': ['¡Te ganaste una selfie con Richie y Tiesme! ¡Aplausos!'],
    // B4 · premio y despedida
    'R0E-selfie': ['Sacá el celu. Sacate una con nosotros y etiquetá a @al.paciello. O escaneá el código, ahí arriba.'],
    'T0E-broma': ['¡Gracias por venir! Era todo una broma, por las dudaaas.'],
    'R0E-callate': ['Callate vos.'],
    'T0E-callatevos': ['No, callate vos, boludo.'],
    'R0E-noempecemos': ['No empecemos, eh.'],
    // comodines
    'R-nada': ['¿Hola? ¿Te dormiste?', 'Dale, que no tenemos todo el día.'],
    'R-noveo': ['No te veo las manos. ¿Sos vampiro?'],
    'R-teva': ['¿Ya te vas? Bueno. Igual no nos pagan.'],
  },
};
