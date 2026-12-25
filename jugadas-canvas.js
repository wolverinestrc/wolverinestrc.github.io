// Campo de flag football dibujado con Konva (vanilla, sin React). Puerto del
// canvas de Borregos Laguna — ver PLAYBOOKS_CONTEXT.md. Requiere que Konva ya
// esté cargado en la página (CDN) antes de este script.
window.JugadasCanvas = (function () {
  const CAMPO_ANCHO = 400;
  const CAMPO_ALTO = 560;
  const LINEA_GOLPEO = 320;
  const ESPACIADO_YARDA = 80;
  const TIPOS_FINAL_RUTA = ['flecha', 'bloqueo', 'ninguno'];

  function lineasDeYarda() {
    const lineas = [];
    for (let y = LINEA_GOLPEO - ESPACIADO_YARDA; y > 0; y -= ESPACIADO_YARDA) lineas.push(y);
    for (let y = LINEA_GOLPEO + ESPACIADO_YARDA; y < CAMPO_ALTO; y += ESPACIADO_YARDA) lineas.push(y);
    return lineas;
  }

  function puntoFinalYAngulo(puntos) {
    const [x2, y2] = puntos[puntos.length - 1];
    const [x1, y1] = puntos[puntos.length - 2] || puntos[puntos.length - 1];
    return { x: x2, y: y2, angulo: Math.atan2(y2 - y1, x2 - x1) };
  }

  // El "final" de una ruta que no es flecha se dibuja a mano: una rayita
  // perpendicular al último tramo (bloqueo) o nada (ninguno).
  function agregarTerminalRuta(grupo, puntos, color, tipo) {
    if (!tipo || tipo === 'flecha' || puntos.length < 2 || tipo === 'ninguno') return;
    const { x, y, angulo } = puntoFinalYAngulo(puntos);
    const largo = 9;
    const dx = Math.cos(angulo + Math.PI / 2) * largo;
    const dy = Math.sin(angulo + Math.PI / 2) * largo;
    grupo.add(new Konva.Line({ points: [x - dx, y - dy, x + dx, y + dy], stroke: color, strokeWidth: 3, lineCap: 'round' }));
  }

  function aplanar(puntos) {
    const out = [];
    for (const p of puntos) { out.push(p[0], p[1]); }
    return out;
  }

  function agregarRuta(grupo, r, enProgreso) {
    const esFlecha = !r.final || r.final === 'flecha';
    const base = {
      points: aplanar(r.puntos),
      stroke: r.color,
      strokeWidth: 3,
      lineCap: 'round',
      lineJoin: 'round',
      tension: r.curva ? 0.4 : 0,
    };
    if (enProgreso) base.dash = [6, 4];
    if (esFlecha) {
      grupo.add(new Konva.Arrow(Object.assign({ fill: r.color, pointerLength: 10, pointerWidth: 10 }, base)));
    } else {
      grupo.add(new Konva.Line(base));
      agregarTerminalRuta(grupo, r.puntos, r.color, r.final);
    }
  }

  // Crea el Stage+Layer. `opciones.onClickCampo(x,y)` recibe coordenadas en el
  // espacio lógico del campo (0-400 x 0-560); `onMoverJugador`/`onSeleccionarJugador`
  // solo se activan si `editable` es true.
  function crearCampo(contenedorDom, opciones) {
    opciones = opciones || {};
    const escala = opciones.escala || 1;
    const anchoLogico = opciones.anchoLogico || CAMPO_ANCHO;
    const stage = new Konva.Stage({
      container: contenedorDom,
      width: anchoLogico * escala,
      height: CAMPO_ALTO * escala,
      scaleX: escala,
      scaleY: escala,
    });
    const layer = new Konva.Layer();
    stage.add(layer);
    if (opciones.onClickCampo) {
      stage.on('click tap', () => {
        const punto = stage.getPointerPosition();
        if (!punto) return;
        const offsetX = (anchoLogico - CAMPO_ANCHO) / 2;
        opciones.onClickCampo(punto.x / stage.scaleX() - offsetX, punto.y / stage.scaleY());
      });
    }
    return { stage, layer, anchoLogico, escala };
  }

  function redimensionar(campo, anchoLogico, escala) {
    campo.anchoLogico = anchoLogico;
    campo.escala = escala;
    campo.stage.width(anchoLogico * escala);
    campo.stage.height(CAMPO_ALTO * escala);
    campo.stage.scale({ x: escala, y: escala });
  }

  // Redibuja todo el campo. `extras`: { editable, fondoClaro, rutaEnProgreso,
  // jugadorSeleccionado, onMoverJugador, onSeleccionarJugador }.
  function dibujar(campo, diagrama, extras) {
    extras = extras || {};
    const { layer, anchoLogico } = campo;
    const jugadores = (diagrama && diagrama.jugadores) || [];
    const rutas = (diagrama && diagrama.rutas) || [];
    const colorFondo = extras.fondoClaro ? '#2e3a4a' : '#141a22';
    const colorLinea = extras.fondoClaro ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.18)';
    const offsetX = (anchoLogico - CAMPO_ANCHO) / 2;

    layer.destroyChildren();
    layer.add(new Konva.Rect({ x: 0, y: 0, width: anchoLogico, height: CAMPO_ALTO, fill: colorFondo }));

    const grupo = new Konva.Group({ x: offsetX });
    layer.add(grupo);

    lineasDeYarda().forEach((y) => {
      grupo.add(new Konva.Line({ points: [0, y, CAMPO_ANCHO, y], stroke: colorLinea, strokeWidth: 1, dash: [8, 6] }));
      grupo.add(new Konva.Line({ points: [CAMPO_ANCHO * 0.33 - 6, y, CAMPO_ANCHO * 0.33 + 6, y], stroke: colorLinea, strokeWidth: 2 }));
      grupo.add(new Konva.Line({ points: [CAMPO_ANCHO * 0.67 - 6, y, CAMPO_ANCHO * 0.67 + 6, y], stroke: colorLinea, strokeWidth: 2 }));
    });
    grupo.add(new Konva.Line({ points: [0, LINEA_GOLPEO, CAMPO_ANCHO, LINEA_GOLPEO], stroke: '#ffffff', strokeWidth: 2 }));
    grupo.add(new Konva.Line({ points: [CAMPO_ANCHO * 0.33 - 8, LINEA_GOLPEO, CAMPO_ANCHO * 0.33 + 8, LINEA_GOLPEO], stroke: '#ffffff', strokeWidth: 3 }));
    grupo.add(new Konva.Line({ points: [CAMPO_ANCHO * 0.67 - 8, LINEA_GOLPEO, CAMPO_ANCHO * 0.67 + 8, LINEA_GOLPEO], stroke: '#ffffff', strokeWidth: 3 }));

    const rutaEnProgreso = extras.rutaEnProgreso;
    const rutasFijas = rutaEnProgreso ? rutas.filter((r) => r.jugadorId !== rutaEnProgreso.jugadorId) : rutas;
    rutasFijas.forEach((r) => agregarRuta(grupo, r, false));
    if (rutaEnProgreso && rutaEnProgreso.puntos.length > 0) agregarRuta(grupo, rutaEnProgreso, true);

    jugadores.forEach((j) => {
      const resaltado = (rutaEnProgreso && rutaEnProgreso.jugadorId === j.id) || extras.jugadorSeleccionado === j.id;
      const g = new Konva.Group({ x: j.x, y: j.y, draggable: !!extras.editable });
      g.add(new Konva.Circle({ radius: 16, fill: j.color, stroke: resaltado ? '#ffffff' : undefined, strokeWidth: resaltado ? 3 : 0 }));
      g.add(new Konva.Text({ text: j.label, fontSize: 13, fontStyle: 'bold', fill: '#fff', width: 32, align: 'center', offsetX: 16, offsetY: 6 }));
      if (extras.editable && extras.onMoverJugador) {
        g.on('dragend', () => extras.onMoverJugador(j.id, g.x(), g.y()));
      }
      if (extras.onSeleccionarJugador) {
        g.on('click tap', (e) => { e.cancelBubble = true; extras.onSeleccionarJugador(j.id); });
      }
      grupo.add(g);
    });

    layer.batchDraw();
  }

  // Interpolación lineal por segmentos, ponderada por longitud — igual que el editor de Borregos.
  function puntoEnRuta(puntos, t) {
    if (puntos.length < 2) return puntos[0];
    const segmentos = [];
    let total = 0;
    for (let i = 0; i < puntos.length - 1; i++) {
      const [x1, y1] = puntos[i];
      const [x2, y2] = puntos[i + 1];
      const d = Math.hypot(x2 - x1, y2 - y1);
      segmentos.push({ x1, y1, x2, y2, d });
      total += d;
    }
    let objetivo = t * total;
    for (const s of segmentos) {
      if (objetivo <= s.d || s === segmentos[segmentos.length - 1]) {
        const frac = s.d === 0 ? 0 : Math.min(objetivo / s.d, 1);
        return [s.x1 + (s.x2 - s.x1) * frac, s.y1 + (s.y2 - s.y1) * frac];
      }
      objetivo -= s.d;
    }
    return puntos[puntos.length - 1];
  }

  // Anima la jugada moviendo cada jugador a lo largo de su ruta. `onCuadro(diagramaAnimado)`
  // se llama en cada frame; el llamador decide cuándo redibujar.
  function animar(diagrama, onCuadro, duracionMs) {
    const duracion = duracionMs || 1400;
    const inicio = performance.now();
    function cuadro(ahora) {
      const t = Math.min((ahora - inicio) / duracion, 1);
      const jugadores = diagrama.jugadores.map((j) => {
        const ruta = diagrama.rutas.find((r) => r.jugadorId === j.id);
        if (!ruta) return j;
        const [x, y] = puntoEnRuta(ruta.puntos, t);
        return Object.assign({}, j, { x, y });
      });
      onCuadro({ jugadores, rutas: diagrama.rutas }, t);
      if (t < 1) requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
  }

  function formacionDefault() {
    const yLinea = LINEA_GOLPEO;
    const yQ = LINEA_GOLPEO + 70;
    return {
      jugadores: [
        { id: 'q', x: CAMPO_ANCHO * 0.5, y: yQ, label: 'Q', color: '#c0392b' },
        { id: 'c', x: CAMPO_ANCHO * 0.5, y: yLinea, label: 'C', color: '#6b7280' },
        { id: 'x', x: CAMPO_ANCHO * 0.15, y: yLinea, label: 'X', color: '#f2b705' },
        { id: 'y', x: CAMPO_ANCHO * 0.65, y: yLinea, label: 'Y', color: '#9b30d9' },
        { id: 'z', x: CAMPO_ANCHO * 0.85, y: yLinea, label: 'Z', color: '#1a73e8' },
      ],
      rutas: [],
    };
  }

  return {
    CAMPO_ANCHO, CAMPO_ALTO, LINEA_GOLPEO, TIPOS_FINAL_RUTA,
    crearCampo, redimensionar, dibujar, animar, puntoEnRuta, formacionDefault,
  };
})();
