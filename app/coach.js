// Vista de coach: Hoy (pasar lista) · Equipo · Partidos · Playbook · Más.
// La cuenta de coach usa las mismas funciones que su portal. El admin la ve en solo lectura.
(function () {
  const { fila, caja, chips, nombre, corta, CATS } = window.ADM;
  const ICONO = {
    Hoy: 'M4 4h16v16H4zM8 12l3 3 5-6', Equipo: 'M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM2 21c0-7 14-7 14 0M17 11a3 3 0 0 0 0-6M22 20c0-4-2-5-4-6',
    Partidos: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4', Playbook: 'M4 5c3-2 6-2 8 0c2-2 5-2 8 0v14c-3-2-6-2-8 0c-2-2-5-2-8 0zM12 5v14', 'Más': 'M5 12h.01M12 12h.01M19 12h.01',
  };
  const TABS = Object.keys(ICONO);
  const QR = /^(?:WH:)?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
  let S = null;
  let lector = null, leidos = {};

  const llave = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const hoyMx = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Monterrey' });
  const hora = iso => iso ? new Date(iso).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Monterrey' }) : '';
  const ok = r => { if (r.error) throw r.error; return r.data; };
  const enCat = (j, c) => j.categoria === c || j.categoria_secundaria === c;
  const categorias = () => CATS.filter(c => S.jug.some(j => enCat(j, c)));

  async function cargar() {
    const orden = l => l.sort((a, b) => nombre(a).localeCompare(nombre(b), 'es'));
    if (S.real) {
      const [jug, juegos, rosters, anuncios, libros, esquemas] = await Promise.all([
        nube.from('jugadores').select('id,nombre,apellidos,categoria,categoria_secundaria,numero_jugador,tutor,telefono').eq('baja', false),
        nube.rpc('portal_list_juegos'),
        nube.rpc('mis_rosters_coach'),
        nube.from('anuncios').select('titulo,mensaje,created_at').order('created_at', { ascending: false }).limit(20),
        nube.from('jugadas_playbooks').select('nombre,equipo,jugadas_items(numero,nombre,tipo,diagrama)').order('equipo'),
        nube.from('esquemas').select('titulo,tipo,descripcion,archivo_url,link_externo,fecha').order('fecha', { ascending: false }).limit(30),
      ]);
      Object.assign(S, {
        jug: orden(ok(jug)), juegos: ok(juegos), rosters: ok(rosters), anuncios: ok(anuncios), esquemas: ok(esquemas),
        libros: ok(libros).map(p => ({ nombre: p.nombre, equipo: p.equipo, jugadas: p.jugadas_items.sort((a, b) => String(b.tipo).localeCompare(a.tipo) || a.numero - b.numero) })).filter(p => p.jugadas.length),
      });
      await asistencia();
    } else {
      const P = { p_pwd: '' };
      const [juegos, esquemas] = await Promise.all([window.ADM.rpc('admin_list_juegos', P), window.ADM.rpc('admin_list_esquemas', P)]);
      const jug = orden([...window.ADM.datos().jug]);
      // Las jugadas y avisos salen de un jugador por categoría.
      const uno = CATS.map(c => jug.find(j => enCat(j, c))).filter(Boolean);
      const vistas = await Promise.all(uno.map(j => window.ADM.rpc('app_vista_jugador', { p_jugador: j.id })));
      const libros = new Map();
      vistas.forEach(v => v.jugadas.forEach(p => libros.set(p.equipo + p.nombre, p)));
      Object.assign(S, {
        jug, esquemas, rosters: [], libros: [...libros.values()], anuncios: vistas[0]?.anuncios || [], lista: [],
        juegos: juegos.filter(j => j.publicado && !j.archivado),
      });
    }
  }

  async function asistencia() {
    if (!S.real) return;
    S.lista = ok(await nube.from('asistencia').select('jugador_id,hora_checkin,retardo').eq('fecha', hoyMx()).eq('tipo_evento', S.evento));
  }

  window.vistaCoach = async function (real, otra) {
    S = { real, otra, tab: 'Hoy', evento: 'Entreno', cat: null, q: '', sub: null, lista: [] };
    await cargar();
    if (!$('adm')) { const d = document.createElement('div'); d.id = 'adm'; document.body.appendChild(d); }
    document.body.style.overflow = 'hidden';
    pintar();
  };

  // ── Lector de credenciales ──
  function cargarLector() {
    if (window.Html5Qrcode) return Promise.resolve();
    return new Promise((si, no) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html5-qrcode/2.3.8/html5-qrcode.min.js';
      s.onload = si; s.onerror = no; document.head.appendChild(s);
    });
  }
  async function escanear() {
    $('coEscanear').hidden = true; $('coCamara').hidden = false;
    try {
      await cargarLector();
      lector = new Html5Qrcode('coLector');
      await lector.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 220, height: 220 } }, leido, () => {});
    } catch (e) {
      await detener();
      alert('No se pudo abrir la cámara. Revisa que la app tenga permiso de cámara.');
    }
  }
  async function detener() {
    const l = lector; lector = null;
    if ($('coCamara')) { $('coCamara').hidden = true; $('coEscanear').hidden = false; }
    if (l) { try { await l.stop(); l.clear(); } catch (e) {} }
  }
  function resultado(texto, clase) { const r = $('coResultado'); if (r) { r.textContent = texto; r.className = 'previa ' + (clase || ''); r.hidden = false; } }
  async function leido(texto) {
    const m = QR.exec(String(texto || '').trim());
    const id = m ? m[1].toLowerCase() : 'x', ahora = Date.now();
    if (leidos[id] && ahora - leidos[id] < 5000) return;
    leidos[id] = ahora;
    if (!m) return resultado('Ese QR no es de una credencial Wolverines.', 'mal');
    await registrar(id);
  }
  async function registrar(id) {
    const { data, error } = await nube.rpc('coach_registrar_asistencia', { p_jugador_id: id, p_tipo_evento: S.evento });
    if (error || !data) return resultado((error && error.message) || 'No se pudo registrar.', 'mal');
    if (!data.ok) return resultado(data.mensaje, 'mal');
    resultado(`${data.nombre}: ${data.ya_registrada ? 'ya estaba registrada' : data.retardo ? 'registrada con retardo' : 'asistencia registrada'}`, 'bien');
    if (navigator.vibrate) navigator.vibrate(80);
    await asistencia();
    listaHoy();
  }

  // ── Pantallas ──
  const selector = () => { const l = categorias(); if (!l.includes(S.cat)) S.cat = l[0] || null; return chips(l.map(corta), corta(S.cat)); };

  function listaHoy() {
    const c = $('coLista');
    if (!c) return;
    const presentes = new Map(S.lista.map(a => [a.jugador_id, a]));
    const equipo = S.jug.filter(j => enCat(j, S.cat));
    const n = equipo.filter(j => presentes.has(j.id)).length;
    c.innerHTML = `<h2>Lista de hoy · ${n} de ${equipo.length}</h2>` + caja(equipo.map(j => {
      const a = presentes.get(j.id);
      return a ? fila(esc(nombre(j)), hora(a.hora_checkin) + (a.retardo ? ' · retardo' : ''), '✓', '', a.retardo ? 'mal' : 'bien')
        : fila(esc(nombre(j)), '', 'Marcar', S.real ? `data-marcar="${j.id}"` : '');
    }));
    c.querySelectorAll('[data-marcar]').forEach(b => b.onclick = () => {
      const j = S.jug.find(x => x.id === b.dataset.marcar);
      if (!confirm(`¿Marcar asistencia de ${nombre(j)}?`)) return;
      b.disabled = true;
      registrar(j.id);
    });
  }

  function listaEquipo() {
    const q = llave(S.q);
    const l = S.jug.filter(j => q ? llave(nombre(j)).includes(q) : enCat(j, S.cat));
    $('coEquipo').innerHTML = caja(l.map(j => fila(esc(nombre(j)), esc(corta(j.categoria)), j.numero_jugador != null ? '#' + esc(j.numero_jugador) + ' ›' : '›', `data-jug="${j.id}"`)));
    $('coEquipo').querySelectorAll('[data-jug]').forEach(b => b.onclick = () => { S.sub = b.dataset.jug; pintar(); });
  }

  const PANTALLAS = {
    Hoy: () => UI.juego(S.juegos) + chips(['Entreno', 'Partido'], S.evento).replace(/data-chip/g, 'data-evento') + selector() +
      (S.real ? '<button type="button" class="ab" id="coEscanear">Escanear credencial</button><div id="coCamara" hidden><div id="coLector"></div><button type="button" class="ab sec" id="coParar">Cerrar cámara</button></div>'
        : '<button type="button" class="ab" disabled>Escanear credencial (apagado en vista previa)</button>') +
      '<p class="previa" id="coResultado" hidden></p><div id="coLista"></div>',

    Equipo() {
      if (S.sub) {
        const j = S.jug.find(x => x.id === S.sub), tel = String(j.telefono || '').replace(/\D/g, '');
        return `<button type="button" class="atras" data-volver>‹ Equipo</button><div class="ag"><strong style="font-size:20px">${esc(nombre(j))}</strong><span>${esc(corta(j.categoria))}${j.numero_jugador != null ? ' · #' + esc(j.numero_jugador) : ''}</span></div>` +
          '<h2>Contacto</h2>' + caja([fila(esc(j.tutor || 'Sin tutor registrado'), '', ''),
            ...(tel ? [`<a class="af" href="tel:${tel}"><span>Llamar<small>${esc(j.telefono)}</small></span><b>›</b></a>`, `<a class="af" href="https://wa.me/${tel.length === 10 ? '52' + tel : tel}" target="_blank" rel="noopener"><span>WhatsApp</span><b>›</b></a>`] : [])]);
      }
      return `<input type="search" id="coBuscar" placeholder="Buscar en todas las categorías" value="${esc(S.q)}">` + selector() + '<div id="coEquipo"></div>';
    },

    Partidos() {
      const orden = [...S.juegos].sort((a, b) => String(a.fecha || '9').localeCompare(String(b.fecha || '9')));
      const nuevo = S.real && S.rosters.length ? '<h2>Agregar partido</h2><div class="ac" style="padding:14px">' +
        `<label>Equipo<select id="paRoster">${S.rosters.map(r => `<option value="${r.roster_id}">${esc(r.nombre)}</option>`).join('')}</select></label>` +
        '<label>Rival<input id="paRival"></label><label>Fecha (viernes o sábado)<input id="paFecha" type="date"></label><label>Hora<input id="paHora" placeholder="10:00"></label><label>Sede<input id="paSede"></label><label>Torneo<input id="paTorneo"></label><button type="button" class="ab sec" id="paCrear">Agregar partido</button></div>' : '';
      return (orden.map(g => `<div class="ac">${fila(esc(g.partido), esc([g.dia, g.fecha ? fecha(g.fecha) : '', g.hora, g.campo, g.sede].filter(Boolean).join(' · ')), g.pospuesto ? 'Pospuesto' : g.marcador_propio != null ? `${g.marcador_propio}-${g.marcador_rival}` : '', '', g.pospuesto ? 'mal' : '')}` +
        (S.real && !g.pospuesto ? `<div class="marcador"><input type="number" inputmode="numeric" aria-label="Puntos nuestros" placeholder="Nosotros" value="${g.marcador_propio ?? ''}"><input type="number" inputmode="numeric" aria-label="Puntos del rival" placeholder="Rival" value="${g.marcador_rival ?? ''}"><button type="button" class="ab sec" data-marcador="${g.id}">Guardar</button></div>` : '') + '</div>').join('') || caja([])) + nuevo;
    },

    Playbook() {
      const esquemas = S.esquemas.map(e => {
        const url = e.tipo === 'Video' ? e.link_externo : e.archivo_url;
        return `<a class="af" href="${esc(url || '#')}" target="_blank" rel="noopener"><span>${esc(e.titulo)}<small>${esc([e.tipo, e.descripcion].filter(Boolean).join(' · '))}</small></span><b>Ver</b></a>`;
      });
      const crear = caja(['<a class="af" href="/jugadas-lista.html?app=1"><span>Crear o editar jugadas<small>Dibuja formaciones y rutas</small></span><b>›</b></a>']);
      return '<h2>Jugadas</h2>' + crear + (S.libros.map((p, i) => `<details class="ac" data-libro="${i}"><summary>${esc(p.nombre)} · ${esc(p.equipo)}</summary>` +
        p.jugadas.map((x, n) => `<p class="anada">${x.tipo === 'ofensiva' ? 'Ofensiva' : 'Defensiva'} ${x.numero ?? ''} · ${esc(x.nombre)}</p><div class="campo" id="co-campo-${i}-${n}"></div>`).join('') + '</details>').join('') || caja([])) +
        '<h2>Esquemas y videos</h2>' + caja(esquemas);
    },

    'Más'() {
      const lista = S.anuncios.map(a => fila(esc(a.titulo), esc(a.mensaje), ''));
      const publicar = S.real ? '<h2>Publicar aviso al equipo</h2><div class="ac" style="padding:14px"><label>Título<input id="avTitulo"></label><label>Mensaje<textarea id="avTexto" rows="4"></textarea></label><button type="button" class="ab sec" id="avPublicar">Publicar</button></div>' : '';
      return UI.apariencia() + caja(['<a class="af" href="/tienda.html?app=1"><span>Tienda<small>Uniformes y accesorios</small></span><b>›</b></a>']) + '<h2>Avisos</h2>' + caja(lista) + publicar +
        (S.otra ? caja([fila('Cambiar a ' + S.otra.texto.toLowerCase(), '', null, 'data-otra="1"')]) : '') +
        caja([`<a class="af" href="/wehunt/coach_login.html"><span>Portal completo<small>Depth chart, faltas, pólizas, evaluaciones y subir esquemas</small></span><b>›</b></a>`,
          fila(S.real ? 'Cerrar sesión' : 'Salir de la vista previa', '', null, 'data-fin="1"'), ...(S.real ? [fila('Eliminar mi cuenta', '', null, 'data-elim="1"')] : [])]);
    },
  };

  function montarJugadas(raiz) {
    if (!window.JugadasCanvas || !window.Konva) return;
    raiz.querySelectorAll('[data-libro]').forEach(det => det.ontoggle = () => {
      if (!det.open || det.dataset.listo) return;
      det.dataset.listo = 1;
      const i = det.dataset.libro;
      S.libros[i].jugadas.forEach((x, n) => {
        const c = $(`co-campo-${i}-${n}`), prueba = JugadasCanvas.crearCampo(c, { escala: 1 });
        const escala = Math.min(1, c.clientWidth / prueba.anchoLogico);
        prueba.stage.destroy();
        JugadasCanvas.dibujar(JugadasCanvas.crearCampo(c, { escala }), x.diagrama || { jugadores: [], rutas: [] }, {});
      });
    });
  }

  // Guarda un cambio y vuelve a leer los datos.
  async function guardar(boton, fn) {
    boton.disabled = true;
    try { ok(await fn()); await cargar(); pintar(); }
    catch (e) { alert('No se pudo guardar: ' + (e.message || e)); boton.disabled = false; }
  }

  function pintar() {
    detener();
    const raiz = $('adm');
    raiz.innerHTML = `<header>${UI.cabeza({ saludo: S.tab === 'Hoy' ? 'Hola,' : 'Wolverines', titulo: S.tab === 'Hoy' ? 'Coach' : S.tab, botones: `<button type="button" ${S.real ? 'data-recargar>Actualizar' : 'data-fin="1">Salir de la vista'}</button>` })}</header>
      <section>${S.real ? '' : '<p class="previa">Vista previa de coach (solo lectura)</p>'}${PANTALLAS[S.tab]()}</section>
      <nav>${TABS.map(t => `<button type="button" class="${t === S.tab ? 'on' : ''}" data-tabc="${t}"><svg viewBox="0 0 24 24"><path d="${ICONO[t]}"/></svg>${t}</button>`).join('')}</nav>`;
    const q = s => raiz.querySelectorAll(s);
    q('[data-tabc]').forEach(b => b.onclick = () => { S.tab = b.dataset.tabc; S.sub = null; S.q = ''; pintar(); });
    q('[data-chip]').forEach(b => b.onclick = () => { S.cat = categorias().find(c => corta(c) === b.dataset.chip); S.q = ''; pintar(); });
    q('[data-evento]').forEach(b => b.onclick = async () => { S.evento = b.dataset.evento; try { await asistencia(); } catch (e) { alert('No se pudo cargar la lista.'); } pintar(); });
    q('[data-volver]').forEach(b => b.onclick = () => { S.sub = null; pintar(); });
    q('[data-recargar]').forEach(b => b.onclick = async () => { b.disabled = true; try { await cargar(); pintar(); } catch (e) { alert('No se pudo actualizar.'); b.disabled = false; } });
    q('[data-fin]').forEach(b => b.onclick = async () => { await detener(); if (S.real) return $('bSalir').click(); S = null; window.ADM.pinta(); });
    q('[data-otra]').forEach(b => b.onclick = async () => { b.disabled = true; await detener(); await S.otra.ir(); });
    q('[data-marcador]').forEach(b => b.onclick = () => {
      const [a, r] = [...b.parentElement.querySelectorAll('input')].map(x => x.value);
      if (a === '' || r === '') { alert('Escribe los dos marcadores.'); return; }
      guardar(b, () => nube.rpc('coach_actualizar_marcador_juego', { p_id: b.dataset.marcador, p_marcador_propio: Number(a), p_marcador_rival: Number(r) }));
    });
    if ($('coEscanear') && S.real) { $('coEscanear').onclick = escanear; $('coParar').onclick = detener; }
    if (S.tab === 'Hoy') listaHoy();
    if ($('coEquipo')) { listaEquipo(); $('coBuscar').oninput = e => { S.q = e.target.value; listaEquipo(); }; }
    if ($('paCrear')) $('paCrear').onclick = () => {
      const rival = $('paRival').value.trim(), f = $('paFecha').value;
      if (!rival || !f) { alert('Falta el rival o la fecha.'); return; }
      if (!confirm('El partido se publica de inmediato. ¿Agregarlo?')) return;
      guardar($('paCrear'), () => nube.rpc('coach_crear_juego', { p_roster_id: $('paRoster').value, p_rival: rival, p_fecha: f, p_hora: $('paHora').value || null, p_sede: $('paSede').value || null, p_torneo: $('paTorneo').value || null }));
    };
    if ($('avPublicar')) $('avPublicar').onclick = () => {
      const titulo = $('avTitulo').value.trim(), mensaje = $('avTexto').value.trim();
      if (!titulo || !mensaje) { alert('Falta el título o el mensaje.'); return; }
      if (!confirm('Lo verán jugadoras y papás. ¿Publicar?')) return;
      guardar($('avPublicar'), async () => {
        const yo = await nube.from('coaches').select('id').limit(1).single();
        if (yo.error) return yo;
        return nube.from('anuncios').insert({ titulo, mensaje, coach_id: yo.data.id });
      });
    };
    montarJugadas(raiz);
  }
})();
