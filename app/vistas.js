// Vistas de papás y jugadora. Las usan sus cuentas, y el admin en "Ver como" (solo lectura).
(function () {
  const A = window.ADM, { VISTAS, MONTAR, fila, caja, chips, nombre, corta, rpc } = A;
  const ICONO = {
    Inicio: 'M3 11l9-8 9 8M5 10v10h14V10', Pagos: 'M3 6h18v12H3zM3 10h18', Calendario: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
    Playbook: 'M4 5c3-2 6-2 8 0c2-2 5-2 8 0v14c-3-2-6-2-8 0c-2-2-5-2-8 0zM12 5v14', Progreso: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    Credencial: 'M4 4h16v16H4zM9 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0M7 17c2-3 8-3 10 0', 'Más': 'M5 12h.01M12 12h.01M19 12h.01',
  };
  const MENUS = {
    papas: ['Inicio', 'Pagos', 'Credencial', 'Calendario', 'Más'],
    jugadora: ['Inicio', 'Calendario', 'Credencial', 'Playbook', 'Progreso'],
  };
  let S = null; // { real, rol, hijos, datos, tab, hijo, sub }
  // Se toma al usarlo: este archivo carga antes de que la página defina $.
  let cambio = null; // coach que además juega: regresa a su vista
  let formPago = null, casaPago = null, despues = null;
  const tomarForm = () => { if (formPago) return; formPago = document.getElementById('vPago'); casaPago = formPago.parentNode; despues = formPago.nextSibling; };
  const regresarForm = () => { if (!formPago) return; casaPago.insertBefore(formPago, despues); formPago.hidden = true; };

  // ── Elegir a quién ver ──
  const llave = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const esJugadora = j => j.genero === 'Femenino' && !/^U(6|8|10|12)\b/.test(j.categoria || '');
  VISTAS.Elegir = e => `<p class="anada">${e.rol === 'papas' ? 'Elige a un jugador: verás lo que vería su familia.' : 'Jugadoras de U14 en adelante.'}</p>
    <input type="search" id="vcBuscar" placeholder="Buscar por nombre"><div id="vcLista"></div>`;
  MONTAR.Elegir = (raiz, e) => {
    const pintar = () => {
      const q = llave($('vcBuscar').value);
      const base = A.datos().jug.filter(j => (e.rol === 'papas' || esJugadora(j)) && llave(nombre(j)).includes(q));
      $('vcLista').innerHTML = caja(base.map(j => fila(esc(nombre(j)), esc(corta(j.categoria)), null, `data-ver-como="${j.id}"`)));
      $('vcLista').querySelectorAll('[data-ver-como]').forEach(b => b.onclick = () => abrir(e.rol, b));
    };
    $('vcBuscar').oninput = pintar;
    pintar();
  };

  async function abrir(rol, boton) {
    const D = A.datos(), j = D.jug.find(x => x.id === boton.dataset.verComo);
    const correo = llave(j.email).trim();
    // Igual que la cuenta real: la familia ve a todos los hijos con el mismo correo.
    const hijos = rol === 'papas' && correo ? D.jug.filter(x => llave(x.email).trim() === correo) : [j];
    boton.disabled = true;
    try {
      await mostrar(rol, hijos.map(h => h.id), false, Math.max(0, hijos.indexOf(j)));
    } catch (x) {
      alert('No se pudo abrir la vista: ' + (x.message || x));
      boton.disabled = false;
    }
  }

  async function mostrar(rol, ids, real, hijo) {
    const datos = await Promise.all(ids.map(id => rpc('app_vista_jugador', { p_jugador: id })));
    const codigos = {};
    if (real && rol === 'papas') await Promise.all(ids.map(async id => {
      const { data } = await nube.rpc('app_codigo_jugadora', { p_jugador: id }); // falla en quien no es jugadora
      if (data?.codigo) codigos[id] = data;
    }));
    let conf = null;
    if (real && rol === 'papas') conf = (await nube.rpc('app_confirmacion')).data || null; // si falla, no se muestra la tarjeta
    S = { real, rol, conf, datos, codigos, hijos: datos.map(d => d.jugador), tab: 'Inicio', hijo: hijo || 0, sub: null };
    pintar();
  }

  // Cuenta real de papá o jugadora: la vista ocupa toda la pantalla.
  window.vistaCuenta = async function (rol, ids, volver) {
    if (!$('adm')) { const d = document.createElement('div'); d.id = 'adm'; document.body.appendChild(d); }
    cambio = volver || null;
    try { await mostrar(rol, ids, true); }
    catch (x) { cerrarVista(); throw x; }
    document.body.style.overflow = 'hidden';
  };
  window.cerrarVista = function () {
    regresarForm();
    $('adm')?.remove(); S = null; document.body.style.overflow = '';
  };

  // ── Piezas ──
  const hoy = () => new Date().toLocaleDateString('en-CA');
  const titulo = t => `<h2>${t}</h2>`;
  const grande = (n, t, clase) => `<div class="ag"><strong class="${clase || ''}">${n}</strong><span>${t}</span></div>`;
  const cuotas = d => (d.cuotas || []).filter(c => Number(c.esperado) > 0);
  const vence = c => PAGOS[c.periodo][1];
  const vencido = d => cuotas(d).filter(c => Number(c.saldo) > 0 && vence(c) < hoy()).reduce((s, c) => s + Number(c.saldo), 0);
  const chipsHijos = () => S.hijos.length > 1 ? chips(S.hijos.map(h => h.nombre), S.hijos[S.hijo].nombre) : '';

  function juegos(indices) {
    const vistos = new Map();
    indices.forEach(i => S.datos[i].juegos.forEach(g => vistos.set(g.partido + g.fecha + g.hora, g)));
    return [...vistos.values()].sort((a, b) => String(a.fecha || '9').localeCompare(String(b.fecha || '9')));
  }
  const filaJuego = g => fila(esc(g.partido), esc([g.dia, g.fecha ? fecha(g.fecha) : '', g.hora, g.campo, g.equipo].filter(Boolean).join(' · ')),
    g.pospuesto ? 'Pospuesto' : g.marcador_propio != null ? `${g.marcador_propio}-${g.marcador_rival}` : '', '', g.pospuesto ? 'mal' : '');
  const avisos = d => d.anuncios.length ? titulo('Avisos') + caja(d.anuncios.slice(0, 3).map(a => fila(esc(a.titulo), esc(a.mensaje), ''))) : '';
  const asistencia = d => `<div class="dos">${grande(d.asistencia.mes, 'este mes')}${grande(d.asistencia.total, 'en total')}</div>` +
    caja(d.asistencia.ultimas.map(a => fila(fecha(a.fecha), esc(a.tipo), (a.retardo ? 'Retardo' : 'Asistió') + (a.justificado ? ' (just.)' : ''), '', a.retardo ? 'mal' : 'bien')));

  function playbook(d) {
    const esquemas = d.esquemas.map(e => {
      const url = e.tipo === 'Video' ? e.link_externo : e.archivo_url;
      return `<a class="af" href="${esc(url || '#')}" target="_blank" rel="noopener"><span>${esc(e.titulo)}<small>${esc([e.tipo, e.descripcion].filter(Boolean).join(' · '))}</small></span><b>Ver</b></a>`;
    });
    return titulo('Jugadas') + (d.jugadas.map((p, i) => `<details class="ac" data-libro="${i}"><summary>${esc(p.nombre)} · ${esc(p.equipo)}</summary>` +
      p.jugadas.map((x, n) => `<p class="anada">${x.tipo === 'ofensiva' ? 'Ofensiva' : 'Defensiva'} ${x.numero ?? ''} · ${esc(x.nombre)}</p><div class="campo" id="vc-campo-${i}-${n}"></div>`).join('') + '</details>').join('') || caja([])) +
      titulo('Esquemas y videos') + caja(esquemas);
  }
  function montarJugadas(raiz, d) {
    if (!window.JugadasCanvas || !window.Konva) return;
    raiz.querySelectorAll('[data-libro]').forEach(det => det.ontoggle = () => {
      if (!det.open || det.dataset.listo) return;
      det.dataset.listo = 1;
      const i = det.dataset.libro;
      d.jugadas[i].jugadas.forEach((x, n) => {
        const c = $(`vc-campo-${i}-${n}`), prueba = JugadasCanvas.crearCampo(c, { escala: 1 });
        const escala = Math.min(1, c.clientWidth / prueba.anchoLogico);
        prueba.stage.destroy();
        JugadasCanvas.dibujar(JugadasCanvas.crearCampo(c, { escala }), x.diagrama || { jugadores: [], rutas: [] }, {});
      });
    });
  }

  function credencial(j) {
    const ini = esc((j.nombre || '?')[0] + (j.apellidos || '')[0]);
    return `<div class="credencial"><b>WOLVERINES</b><div class="foto">${j.foto_url ? `<img src="${esc(j.foto_url)}" alt="">` : ini}</div><b style="font-size:20px">${esc(nombre(j))}</b><small>CATEGORÍA</small>${esc(j.categoria)}${j.numero_jugador != null ? `<small>NÚMERO</small>#${esc(j.numero_jugador)}` : ''}<div class="qr" id="vcQr"></div></div>`;
  }

  // ── Confirmar temporada 2027 ──
  const anios = c => String(c || '').replace(/(20\d\d)-(20\d\d)/, (_, a, b) => `${+a + 1}-${+b + 1}`);
  function confirmacion() {
    const c = S.conf;
    if (!c || !c.hijos.length) return '';
    const debe = Number(c.adeudo);
    return titulo('Temporada Primavera 2027') +
      (debe && c.hijos.some(h => h.continua !== true) ? `<p class="nota">Para confirmar, primero liquida tu adeudo de <b class="mal">${dinero(debe)}</b>.</p><button type="button" class="ab" data-tabv="Pagos">Ver y pagar adeudo</button>` : '') +
      c.hijos.map(h => {
        const boton = h.continua === true ? '<b class="bien">Confirmado ✓</b>'
          : `<button type="button" class="ab" data-conf="${h.id}" ${debe ? 'disabled' : ''}>Confirmar</button>`;
        return `<div class="ac" style="padding:14px"><strong>${esc(h.nombre)}</strong><p class="nota">${esc(anios(h.categoria))} · ${plan(h)}</p>${boton}</div>`;
      }).join('');
  }
  const plan = h => Number(h.mensualidad) ? `Inscripción ${dinero(h.inscripcion)} el 11 de enero y 4 mensualidades de ${dinero(h.mensualidad)}`
    : `${dinero(h.inscripcion)} la temporada, se paga el 11 de enero`;
  async function confirmar(b) {
    const h = S.conf.hijos.find(x => x.id === b.dataset.conf);
    if (!confirm(`¿Confirmas que ${h.nombre} juega la temporada Primavera 2027? ${plan(h)}.`)) return;
    b.disabled = true;
    const { error } = await nube.rpc('app_confirmar_temporada', { p_jugador: h.id, p_continua: true });
    if (error) { alert(error.message); b.disabled = false; return; }
    try { await cargarSaldos(); await mostrar(S.rol, S.hijos.map(x => x.id), true, S.hijo); }
    catch (x) { alert('Guardado. Cierra y vuelve a abrir para verlo.'); return; }
    alert('¡Listo! Revisa en Más → Documentos que no falte nada. Si cambió tu teléfono o algún dato médico, avísanos.');
  }

  // ── Pantallas ──
  const PANTALLAS = {
    papas: {
      Inicio() {
        const total = S.datos.reduce((s, d) => s + vencido(d), 0);
        const sig = juegos(S.hijos.map((_, i) => i)).slice(0, 3);
        const sub = (t, s, c, i) => [t, s, c, i, `data-atajo="${t}"`];
        return UI.juego(juegos(S.hijos.map((_, i) => i)), 'data-tabv="Calendario"') + confirmacion() + grande(total ? dinero(total) : 'Al corriente', total ? 'saldo vencido' : 'sin pagos vencidos', total ? 'mal' : 'bien') +
          (total ? '<button type="button" class="ab" data-tabv="Pagos">Ver pagos</button>' : '') +
          titulo('Accesos') + UI.mosaicos([['Pagos', 'Saldo y temporada', '#1d9a55', 'pagos', 'data-tabv="Pagos"'], ['Credencial', 'Con QR y Wallet', '#235498', 'credencial', 'data-tabv="Credencial"'],
            sub('Asistencia', 'De este mes', '#7c3aed', 'asistencia'), sub('Documentos', 'Acta, CURP y seguro', '#0f766e', 'documentos'),
            ['Tienda', 'Comprar uniformes', '#be185d', 'tienda', 'href="/tienda.html?app=1"'], sub('Jugadas del equipo', 'Playbook', '#b45309', 'jugadas')]) +
          titulo('Mis hijos') + caja(S.hijos.map((h, i) => fila(esc(nombre(h)), esc(corta(h.categoria)), null, `data-hijo="${i}"`))) +
          avisos(S.datos[S.hijo]) + titulo('Lo que sigue') + caja(sig.map(filaJuego));
      },
      Pagos() {
        const d = S.datos[S.hijo], j = S.hijos[S.hijo], v = vencido(d);
        const pedidos = d.pedidos.filter(p => p.estado !== 'pagado');
        return chipsHijos() + grande(v ? dinero(v) : 'Al corriente', v ? 'vencido' : 'sin pagos vencidos', v ? 'mal' : 'bien') +
          titulo('Temporada') + caja(cuotas(d).map(c => {
            const s = Number(c.saldo), tarde = s > 0 && vence(c) < hoy();
            return fila(PAGOS[c.periodo][0], s ? (tarde ? 'Venció ' : 'Vence ') + fecha(vence(c)) : 'Pagado', s ? dinero(s) : '✓', '', s ? (tarde ? 'mal' : '') : 'bien');
          })) +
          (pedidos.length ? titulo('Tienda') + caja(pedidos.map(p => fila('Pedido', esc((p.items || []).map(i => i.producto).join(', ')), dinero(Math.max(0, (p.total || 0) - (p.pagado_monto || 0)))))) : '') +
          (!S.real ? '<button type="button" class="ab" disabled>Pagar (apagado en vista previa)</button>'
            : SALDOS.some(x => x.jugador_id === j.id) && CFG ? botonesPago(j) : '');
      },
      Calendario: () => titulo('Juegos') + caja(juegos(S.hijos.map((_, i) => i)).map(filaJuego)),
      Credencial: () => chipsHijos() + credencial(S.hijos[S.hijo]),
      'Más'() {
        if (!S.sub) return UI.apariencia() + caja(['Asistencia', 'Documentos', 'Tienda y pedidos', 'Jugadas del equipo'].map(t => fila(t, '', null, `data-sub="${t}"`))) +
          (S.real ? accesosDeHijas() : '') +
          caja([fila(S.real ? 'Cerrar sesión' : 'Salir de la vista previa', '', null, 'data-fin="1"'), ...(S.real ? [fila('Eliminar mi cuenta', '', null, 'data-elim="1"')] : [])]);
        const d = S.datos[S.hijo];
        const cuerpo = S.sub === 'Asistencia' ? asistencia(d)
          : S.sub === 'Documentos' ? caja([['acta_nacimiento_url', 'Acta de nacimiento'], ['curp_documento_url', 'CURP'], ['seguro_medico_url', 'Seguro médico']].map(([k, t]) => fila(t, '', d.documentos[k] ? 'Entregado' : 'Falta', '', d.documentos[k] ? 'bien' : 'mal')))
            : S.sub === 'Tienda y pedidos' ? '<a class="boton" style="margin-bottom:10px" href="/tienda.html?app=1">Comprar en la tienda</a>' + caja(d.pedidos.map(p => fila(esc((p.items || []).map(i => `${i.cantidad}× ${i.producto}`).join(', ')), esc(p.estado_surtido === 'entregado' ? 'Entregado' : 'En proceso'), dinero(p.total || 0))))
              : playbook(d);
        return `<button type="button" class="atras" data-sub="">‹ ${esc(S.sub)}</button>` + chipsHijos() + cuerpo;
      },
    },
    jugadora: {
      Inicio() {
        const d = S.datos[0], g = juegos([0]).find(x => !x.pospuesto && (!x.fecha || x.fecha >= hoy()));
        const n = d.jugadas.reduce((s, p) => s + p.jugadas.length, 0);
        return UI.juego(juegos([0]), 'data-tabv="Calendario"') +
          avisos(d) + titulo('Mi mes') + `<div class="dos">${grande(d.asistencia.mes, 'asistencias')}${grande(d.asistencia.retardos, 'retardos en total')}</div>` +
          titulo('Accesos') + UI.mosaicos([['Playbook', `${n} jugadas · ${d.esquemas.length} esquemas`, '#b45309', 'jugadas', 'data-tabv="Playbook"'], ['Progreso', 'Asistencia y físicas', '#7c3aed', 'progreso', 'data-tabv="Progreso"']]) + UI.apariencia();
      },
      Calendario: () => titulo('Juegos') + caja(juegos([0]).map(filaJuego)),
      Playbook: () => playbook(S.datos[0]),
      Progreso() {
        const d = S.datos[0];
        return titulo('Asistencia') + asistencia(d) +
          titulo('Evaluaciones físicas') + caja(d.evaluaciones.map(x => fila(esc(x.nombre), x.fecha ? fecha(x.fecha) : '', esc(`${x.valor} ${x.unidad || ''}`)))) +
          titulo('Pólizas') + caja(d.polizas.map(p => fila(esc(p.descripcion), fecha(p.fecha_inicio) + (p.fecha_fin ? ' al ' + fecha(p.fecha_fin) : ''), '')));
      },
      Credencial: () => credencial(S.hijos[0]),
    },
  };

  // El papá ve aquí el código para la cuenta de su hija (U14 en adelante).
  function accesosDeHijas() {
    const hijas = S.datos.map(d => d.jugador).filter(j => S.codigos?.[j.id]);
    return hijas.length ? titulo('Acceso de jugadora') + caja(hijas.map(j => {
      const c = S.codigos[j.id];
      return fila(esc(j.nombre), c.usado ? 'Ya tiene su cuenta' : 'Código para crear su cuenta', c.usado ? '✓' : esc(c.codigo), '', c.usado ? 'bien' : '');
    })) : '';
  }

  function botonesPago(j) {
    const s = SALDOS.find(x => x.jugador_id === j.id), mens = (s.cuotas || []).some(x => Number(x.saldo) > 0);
    return (mens ? `<button type="button" class="ab" data-pagar="${j.id}">Pagar mensualidad</button>` : '') +
      (s.pedidos || []).map(p => `<button type="button" class="ab sec" data-pagar="${j.id}" data-pedido="${p.pedido_id}">Pagar pedido ${dinero(p.saldo)}</button>`).join('');
  }

  function pintar() {
    const raiz = $('adm'), tabs = MENUS[S.rol];
    const yo = S.hijos[S.rol === 'papas' ? S.hijo : 0], inicio = S.tab === 'Inicio';
    const botones = `${S.real && cambio ? '<button type="button" data-cambio>Coach</button> ' : ''}<button type="button" ${S.real && S.rol === 'papas' ? 'data-recargar="1">Actualizar' : `data-fin="1">${S.real ? 'Cerrar sesión' : 'Salir de la vista'}`}</button>`;
    raiz.innerHTML = `<header>${UI.cabeza({ saludo: inicio ? 'Hola,' : 'Wolverines', titulo: !inicio ? S.tab : S.rol === 'papas' ? 'Familia ' + String(yo.apellidos || '').split(' ')[0] : yo.nombre, foto: yo.foto_url, botones: inicio || !S.real ? botones : '' })}</header>
      <section>${S.real ? '' : `<p class="previa">Vista previa de ${S.rol === 'papas' ? 'papás' : 'jugadora'} · ${esc(nombre(S.hijos[S.rol === 'papas' ? S.hijo : 0]))}</p>`}${PANTALLAS[S.rol][S.tab]()}</section>
      <nav>${tabs.map(t => { const svg = `<svg viewBox="0 0 24 24"><path d="${t === 'Credencial' ? 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z' : ICONO[t]}"/></svg>`; return `<button type="button" class="${t === S.tab ? 'on' : ''} ${t === 'Credencial' ? 'centro' : ''}" data-tabv="${t}">${t === 'Credencial' ? '<i>' + svg + '</i>' : svg}${t}</button>`; }).join('')}</nav>`;
    // El formulario de pago de la app se muda a esta pantalla.
    tomarForm();
    formPago.hidden = true;
    raiz.querySelector('section').appendChild(formPago);
    const q = s => raiz.querySelectorAll(s);
    q('[data-conf]').forEach(b => b.onclick = () => confirmar(b));
    q('[data-pagar]').forEach(b => b.onclick = () => abrirPago(b.dataset.pagar, b.dataset.pedido || null));
    q('[data-recargar]').forEach(b => b.onclick = async () => {
      b.disabled = true;
      const { tab, hijo } = S;
      try { await cargarSaldos(); await mostrar(S.rol, S.hijos.map(h => h.id), true, hijo); S.tab = tab; pintar(); }
      catch (x) { alert('No se pudo actualizar.'); b.disabled = false; }
    });
    q('[data-tabv]').forEach(b => b.onclick = () => { S.tab = b.dataset.tabv; S.sub = null; pintar(); });
    q('[data-atajo]').forEach(b => b.onclick = () => { S.tab = 'Más'; S.sub = b.dataset.atajo; pintar(); });
    q('[data-sub]').forEach(b => b.onclick = () => { S.sub = b.dataset.sub || null; pintar(); });
    q('[data-hijo]').forEach(b => b.onclick = () => { S.hijo = Number(b.dataset.hijo); S.tab = 'Pagos'; pintar(); });
    q('[data-chip]').forEach(b => b.onclick = () => { S.hijo = S.hijos.findIndex(h => h.nombre === b.dataset.chip); pintar(); });
    q('[data-cambio]').forEach(b => b.onclick = async () => {
      b.disabled = true;
      try { await cambio(); } catch (x) { alert('No se pudo cambiar de vista.'); }
    });
    q('[data-fin]').forEach(b => b.onclick = () => {
      if (S.real) return $('bSalir').click();
      regresarForm(); S = null; A.pinta();
    });
    if ($('vcQr') && window.QRCode) {
      const j = S.hijos[S.rol === 'papas' ? S.hijo : 0];
      new QRCode($('vcQr'), { text: j.id, width: 160, height: 160 });
      // Wallet solo para la familia, en iPhone.
      if (S.real && S.rol === 'papas' && /iPhone|iPad/.test(navigator.userAgent)) {
        $('vcQr').closest('.credencial').insertAdjacentHTML('afterend', '<button type="button" class="ab" id="vcWallet">Agregar a Apple Wallet</button>');
        $('vcWallet').onclick = async () => {
          const { data, error } = await nube.functions.invoke('credencial-wallet', { body: { id: j.id } });
          if (error || !data?.url) return alert('La credencial de Wallet todavía no está disponible.');
          window.open(data.url, '_blank');
        };
      }
    }
    montarJugadas(raiz, S.datos[S.rol === 'papas' ? S.hijo : 0]);
  }
})();
