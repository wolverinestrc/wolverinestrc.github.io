// Vista de administrador de la app: Resumen, Jugadores, Cobranza, Tienda y Más.
// Usa nube, $, esc, dinero, fecha, verCredencial y avisar de index.html.
(function () {
  // ── Mismas reglas de cobro que el panel (temporada2026/admin_temporada.html) ──
  const MESES = ['Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo'];
  const NUEVOS = MESES.slice(5);
  const INFO = {
    Agosto: ['Inscripción', 1200, 8, 15], Septiembre: ['Pago 2', 950, 9, 15], Octubre: ['Pago 3', 950, 10, 15],
    Noviembre: ['Pago 4', 950, 11, 1], Diciembre: ['Pago 5', 950, 11, 15],
    Enero: ['Inscripción 2027', 0, 1, 11], Febrero: ['Feb 2027', 0, 2, 15], Marzo: ['Mar 2027', 0, 3, 15], Abril: ['Abr 2027', 0, 4, 15], Mayo: ['May 2027', 0, 5, 15],
  };
  const MOMS = 'Moms +30';
  // Enero a mayo solo aplican a quien confirmó la temporada 2027 (j.conf).
  const aplicables = j => (j.categoria === MOMS ? ['Agosto'] : MESES.slice(0, 5)).concat(j.conf && j.conf.continua ? (Number(j.conf.mensualidad) ? NUEVOS : ['Enero']) : []);
  const pagoDe = (j, m) => (j.pagos || []).find(p => p.periodo === m.toLowerCase());
  function monto(j, m) {
    if (NUEVOS.includes(m)) return j.conf && j.conf.continua ? Number(m === 'Enero' ? j.conf.inscripcion : j.conf.mensualidad) : 0;
    if (j.categoria === MOMS) return m === 'Agosto' ? 390 : 0;
    if (m === 'Agosto' && j.descuento && j.descuento.monto_inscripcion != null) return Number(j.descuento.monto_inscripcion);
    if (m !== 'Agosto' && j.descuento) return Number(j.descuento.monto_mensualidad);
    return INFO[m][1];
  }
  function resta(j, m) {
    const p = pagoDe(j, m), e = p ? p.estado : 'pendiente';
    if (e === 'pagado' || e === 'exento') return 0;
    return e === 'abono' ? Math.max(0, monto(j, m) - (parseFloat(p.monto_abono) || 0)) : monto(j, m);
  }
  function vencidos() {
    const hoy = new Date().toLocaleDateString('en-CA');
    // Agosto a diciembre son de 2026; enero a mayo, de 2027.
    return MESES.filter(m => `${NUEVOS.includes(m) ? 2027 : 2026}-${String(INFO[m][2]).padStart(2, '0')}-${String(INFO[m][3]).padStart(2, '0')}` < hoy);
  }
  const mesesDeuda = j => vencidos().filter(m => aplicables(j).includes(m) && resta(j, m) > 0);
  const deuda = j => mesesDeuda(j).reduce((s, m) => s + resta(j, m), 0);

  const DOCS = [['acta_nacimiento_url', 'Acta de nacimiento'], ['curp_documento_url', 'CURP'], ['seguro_medico_url', 'Seguro médico']];
  const faltan = j => DOCS.filter(([k]) => !j[k]).map(d => d[1]);

  const CATS = ['U6 (2020-2021)', 'U8 (2018-2019)', 'U10 (2016-2017)', 'U12 Femenil (2014-2015)', 'U12 Varonil (2014-2015)', 'U14 (2012-2013)', 'U16 (2010-2011)', 'U18 (2008-2009)', 'Libre', MOMS];
  const corta = c => (c || 'Sin categoría').replace(/ \(.*\)/, '');
  const nombre = j => `${j.nombre || ''} ${j.apellidos || ''}`.trim();
  const edad = f => f ? Math.floor((Date.now() - new Date(f + 'T12:00:00')) / 31557600000) : null;
  const llave = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  // ── Datos ──
  let D = null, yo = {}, correo = '';
  async function rpc(f, a) { const { data, error } = await nube.rpc(f, a); if (error) throw error; return data || []; }
  async function cargar() {
    const p = { p_pwd: '' }; // la base reconoce a la cuenta admin por su sesión
    const [jug, ped, pagos, sol, coach, conf] = await Promise.all([
      rpc('admin_list_jugadores', p), rpc('admin_list_pedidos_tienda', p), rpc('admin_list_pagos_historial', p), rpc('app_solicitudes_pendientes'), rpc('app_admin_coach_solicitudes'), nube.rpc('app_admin_confirmaciones').then(r => r.data || []),
    ]);
    D = { jug: jug.filter(j => !j.baja).sort((a, b) => nombre(a).localeCompare(nombre(b), 'es')), bajas: jug.filter(j => j.baja), ped, pagos, sol, coach, conf };
    const porId = new Map(conf.map(c => [c.jugador_id, c]));
    jug.forEach(j => { j.conf = porId.get(j.id); });
  }

  // ── Pantallas ──
  const ICONO = {
    Resumen: 'M3 11l9-8 9 8M5 10v10h14V10', Jugadores: 'M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM2 21c0-7 14-7 14 0M17 11a3 3 0 0 0 0-6M22 20c0-4-2-5-4-6',
    Cobranza: 'M3 6h18v12H3zM3 10h18', Tienda: 'M5 8h14l-1 13H6zM9 8a3 3 0 0 1 6 0', 'Más': 'M5 12h.01M12 12h.01M19 12h.01',
  };
  const TABS = Object.keys(ICONO);
  let pila = [{ v: 'Resumen' }], ultima = null;
  const MONTAR = {};
  const actual = () => pila[pila.length - 1];
  const ir = (v, extra) => { pila.push(Object.assign({ v }, extra)); pinta(); };

  const fila = (t, s, d, ir_, clase) => `<${ir_ ? 'button type="button"' : 'div'} class="af" ${ir_ || ''}><span>${t}${s ? `<small>${s}</small>` : ''}</span><b class="${clase || ''}">${d ?? (ir_ ? '›' : '')}</b></${ir_ ? 'button' : 'div'}>`;
  const caja = filas => `<div class="ac">${filas.join('') || '<p class="anada">Nada pendiente.</p>'}</div>`;
  const chips = (lista, sel) => `<div class="chips">${lista.map(x => `<button type="button" class="${x === sel ? 'on' : ''}" data-chip="${x}">${x}</button>`).join('')}</div>`;
  const filaJug = (j, sub, der, clase) => fila(esc(nombre(j)), esc(sub), der, `data-jug="${j.id}"`, clase);
  const resumenJug = j => `${corta(j.categoria)}${j.numero_jugador != null ? ' · #' + j.numero_jugador : ''}`;

  const VISTAS = {
    Resumen() {
      const atras = D.jug.filter(j => deuda(j) > 0);
      const entregar = D.ped.filter(p => (p.estado_surtido || 'sin_ordenar') !== 'entregado');
      const sinDocs = D.jug.filter(j => faltan(j).length);
      return UI.heroe({ etiqueta: 'COBRANZA VENCIDA', titulo: dinero(atras.reduce((s, j) => s + deuda(j), 0)), detalle: `${atras.length} de ${D.jug.length} jugadores`, pastilla: 'Ver atrasos', attr: 'data-tab="Cobranza"' }) +
        '<h2>Accesos</h2>' + UI.mosaicos([['Jugadores', `${D.jug.length} activos`, '#235498', 'equipo', 'data-tab="Jugadores"'], ['Cuentas', `${D.sol.length + D.coach.solicitudes.length} por aprobar`, '#7c3aed', 'cuentas', 'data-ver="Cuentas"'],
          ['Mandar aviso', 'A los teléfonos', '#be185d', 'aviso', 'data-aviso="1"'], ['Jugadas', 'Crear y editar', '#b45309', 'jugadas', 'href="/jugadas-lista.html?app=1"']]) + '<h2>Pendiente</h2>' +
        caja([
          fila('Pagos atrasados', `${atras.length} jugadores`, null, 'data-tab="Cobranza"'),
          fila('Pedidos por entregar', `${entregar.length}`, null, 'data-tab="Tienda"'),
          fila('Documentos faltantes', `${sinDocs.length} jugadores`, null, 'data-docs="1"'),
          fila('Cuentas por aprobar', `${D.sol.length + D.coach.solicitudes.length}`, null, 'data-ver="Cuentas"'),
        ]) + '<h2>Acciones</h2>' + caja([fila('Publicar aviso', '', null, 'data-ver="Avisos"')]);
    },

    Jugadores(e) {
      e.modo = e.modo || 'Por categoría';
      return `<input type="search" id="aBuscar" placeholder="Buscar por nombre" value="${esc(e.q || '')}">` + chips(['Por categoría', 'Con adeudo', 'Sin documentos'], e.modo) + '<div id="aLista"></div>';
    },

    Cobranza(e) {
      e.modo = e.modo || 'Atrasos';
      let cuerpo;
      if (e.modo === 'Atrasos') {
        const atras = D.jug.filter(j => deuda(j) > 0).sort((a, b) => deuda(b) - deuda(a));
        cuerpo = `<div class="ag"><strong class="mal">${dinero(atras.reduce((s, j) => s + deuda(j), 0))}</strong><span>vencido de ${atras.length} jugadores</span></div>` +
          caja(atras.map(j => filaJug(j, `${corta(j.categoria)} · ${mesesDeuda(j).map(m => INFO[m][0]).join(', ')}`, dinero(deuda(j)), 'mal'))) +
          '<button type="button" class="ab" data-panel="morosos">Enviar cobranza desde el panel</button>';
      } else {
        cuerpo = caja(D.pagos.slice(0, 60).map(h => fila(esc(h.jugador_nombre), `${esc((INFO[String(h.periodo).charAt(0).toUpperCase() + String(h.periodo).slice(1)] || [h.periodo])[0])} · ${h.fecha_pago ? fecha(h.fecha_pago) : ''}`, h.monto != null ? dinero(h.monto) : '', '', 'bien')));
      }
      return chips(['Atrasos', 'Pagos recibidos'], e.modo) + cuerpo;
    },

    Tienda(e) {
      e.modo = e.modo || 'Por entregar';
      const lista = D.ped.filter(p => ((p.estado_surtido || 'sin_ordenar') === 'entregado') === (e.modo === 'Entregados')).slice(0, 80);
      return '<a class="boton" style="margin-bottom:12px" href="/tienda.html?app=1">Comprar en la tienda</a>' + chips(['Por entregar', 'Entregados'], e.modo) + (lista.map(p => {
        const surtido = p.estado_surtido || 'sin_ordenar';
        return `<div class="ac"><div class="af"><span>${esc(p.jugador_nombre || '—')}<small>${(p.items || []).map(i => esc(`${i.cantidad}× ${i.producto} · ${i.talla}`)).join('<br>')}</small></span><b>${dinero(p.total || 0)}<small class="${p.estado === 'pagado' ? 'bien' : 'mal'}">${p.estado === 'pagado' ? 'Pagado' : p.estado === 'abono' ? 'Abonado' : 'Por pagar'}</small></b></div>` +
          (surtido === 'entregado' ? '' : `<button type="button" class="ab sec" data-surtir="${p.id}">Marcar como ${surtido === 'ordenado' ? 'entregado' : 'ordenado'}</button>`) + '</div>';
      }).join('') || caja([])) + '<button type="button" class="ab sec" data-panel="uniformes">Uniformes</button>';
    },

    'Más'() {
      return UI.apariencia() + caja(['Temporada 2027', 'Prospectos', 'Coaches', 'Accesos de jugadoras', 'Avisos', 'Rosters', 'Juegos', 'Bajas', 'Esquemas'].map(t => fila(t, '', null, `data-ver="${t}"`))) +
        '<h2>Ver como</h2>' + caja([fila('Papá o mamá', '', null, 'data-como="papas"'), fila('Jugadora', '', null, 'data-como="jugadora"'), fila('Coach', '', null, 'data-como="coach"')]) +
        caja([fila('Panel completo', 'El de la computadora', null, 'data-panel="jugadores"')]) +
        caja(['<a class="af" href="/jugadas-lista.html?app=1"><span>Jugadas<small>Crear y editar el playbook</small></span><b>›</b></a>', '<a class="af" href="/tienda.html?app=1"><span>Tienda<small>Lo que ven al comprar</small></span><b>›</b></a>', fila('Mandar aviso', 'Notificación a los teléfonos con la app', null, 'data-aviso="1"'), fila('Probar notificaciones', 'Marcador de prueba, solo a tu teléfono', null, 'data-prueba="1"'), ...(yo.jugadores?.length ? [fila('Mis hijos', 'Ver como papá o mamá', null, 'data-familia="1"')] : []), fila('Cerrar sesión', esc(correo), null, 'data-salir="1"'), fila('Eliminar mi cuenta', '', null, 'data-elim="1"')]);
    },

    Ficha(e) {
      const j = D.jug.find(x => x.id === e.id);
      if (!j) return '';
      const ini = esc((j.nombre || '?')[0] + (j.apellidos || '')[0]), a = edad(j.fecha_nacimiento), tel = String(j.telefono || '').replace(/\D/g, '');
      const ven = vencidos();
      return `<div class="ag persona"><div class="foto">${j.foto_url ? `<img src="${esc(j.foto_url)}" alt="">` : ini}</div><div><b>${esc(nombre(j))}</b><span>${esc(resumenJug(j))}${a != null ? ' · ' + a + ' años' : ''}</span></div></div>
        <button type="button" class="ab" data-cred="${j.id}">Ver credencial</button>
        <h2>Pagos</h2>` + caja(aplicables(j).map(m => {
        const p = pagoDe(j, m), r = resta(j, m), tarde = r > 0 && ven.includes(m);
        return fila(INFO[m][0], p && p.estado === 'exento' ? 'Exento' : r === 0 ? 'Pagado' : tarde ? 'Vencido' : 'Por vencer', r === 0 ? '✓' : dinero(r), '', r === 0 ? 'bien' : tarde ? 'mal' : '');
      })) + '<h2>Documentos</h2>' + caja(DOCS.map(([k, t]) => j[k] ? `<a class="af" href="${esc(j[k])}"><span>${t}</span><b>Ver</b></a>` : fila(t, '', 'Falta', '', 'mal'))) +
        ((j.uniformes || []).length ? '<h2>Uniforme</h2>' + caja(j.uniformes.map(u => fila(esc(({ jersey: 'Jersey', banderas: 'Banderas', playera_blanca: 'Jersey blanco' })[u.item] || u.item), esc(u.talla || ''), esc((u.estado || '').replace('_', ' '))))) : '') +
        '<h2>Contacto</h2>' + caja([
          fila(esc(j.tutor || 'Sin tutor registrado'), esc(j.email || ''), ''),
          ...(tel ? [`<a class="af" href="tel:${tel}"><span>Llamar<small>${esc(j.telefono)}</small></span><b>›</b></a>`, `<a class="af" href="https://wa.me/${tel.length === 10 ? '52' + tel : tel}" target="_blank" rel="noopener"><span>WhatsApp</span><b>›</b></a>`] : []),
        ]) + '<button type="button" class="ab sec" data-panel="jugadores">Editar en el panel</button>';
    },

    Cuentas() {
      const activos = D.jug.map(j => `<option value="${j.id}">${esc(nombre(j))} · ${esc(corta(j.categoria))}</option>`).join('');
      const coaches = x => D.coach.coaches.map(c => `<option value="${c.id}"${c.id === x.sugerido ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('');
      const deCoach = D.coach.solicitudes.map(x => `<div class="ac" data-solcoach="${x.user_id}"><div class="af"><span>${esc(x.nombre || 'Sin nombre')}<small>${esc(x.correo)}</small></span><b class="mal">Coach</b></div><select aria-label="Ficha de coach"><option value="">Elige la ficha del coach</option>${coaches(x)}</select><div class="dos"><button type="button" class="ab" data-ok>Aprobar</button><button type="button" class="ab sec" data-no>Rechazar</button></div></div>`).join('');
      const dePapas = D.sol.map(x => `<div class="ac" data-sol="${x.id}"><div class="af"><span>${esc(x.nombre_hijo)}<small>${esc(x.correo)}</small></span><b>Papá o mamá</b></div><select aria-label="Jugador"><option value="">Elige al jugador</option>${activos}</select><div class="dos"><button type="button" class="ab" data-ok>Aprobar</button><button type="button" class="ab sec" data-no>Rechazar</button></div></div>`).join('');
      return deCoach + dePapas || caja([]);
    },
  };

  function listaJugadores(e) {
    const c = $('aLista');
    const q = llave(e.q);
    let base = D.jug;
    if (e.modo === 'Con adeudo') base = base.filter(j => deuda(j) > 0);
    if (e.modo === 'Sin documentos') base = base.filter(j => faltan(j).length);
    if (e.cat) base = base.filter(j => (j.categoria || '') === e.cat || j.categoria_secundaria === e.cat);
    if (q) base = base.filter(j => llave(nombre(j)).includes(q));
    let html;
    if (e.modo === 'Por categoría' && !q && !e.cat) {
      const extra = D.jug.map(j => j.categoria || '').filter(x => !CATS.includes(x));
      html = caja([...CATS, ...new Set(extra)].map(cat => [cat, D.jug.filter(j => (j.categoria || '') === cat || j.categoria_secundaria === cat).length])
        .filter(x => x[1]).map(([cat, n]) => fila(esc(corta(cat)), '', n + ' ›', `data-cat="${esc(cat)}"`)));
    } else {
      html = (e.cat ? `<button type="button" class="atras" data-cat="">‹ Categorías · ${esc(corta(e.cat))}</button>` : '') + caja(base.map(j => e.modo === 'Con adeudo'
        ? filaJug(j, resumenJug(j), dinero(deuda(j)), 'mal')
        : e.modo === 'Sin documentos' ? filaJug(j, `${corta(j.categoria)} · falta ${faltan(j).join(', ')}`, '›')
          : filaJug(j, resumenJug(j) + (deuda(j) > 0 ? ' · debe ' + dinero(deuda(j)) : ''), '›')));
    }
    c.innerHTML = html;
    c.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { e.cat = b.dataset.cat || null; listaJugadores(e); });
    enlazarJugadores(c);
  }
  const enlazarJugadores = c => c.querySelectorAll('[data-jug]').forEach(b => b.onclick = () => ir('Ficha', { id: b.dataset.jug }));

  function pinta() {
    const e = actual(), raiz = $('adm');
    const alto = raiz.querySelector('section')?.scrollTop || 0;
    const tab = TABS.includes(pila[0].v) ? pila[0].v : 'Más', titulo = e.titulo || (e.v === 'Ficha' ? 'Jugador' : e.v === 'Cuentas' ? 'Cuentas por aprobar' : e.v);
    const inicio = e.v === 'Resumen' && pila.length === 1;
    raiz.innerHTML = `<header>${UI.cabeza({ saludo: inicio ? 'Hola,' : 'Administración', titulo: inicio ? 'Wolverines' : titulo, botones: pila.length > 1 ? '<button type="button" data-volver>‹ Regresar</button>' : '<button type="button" data-recargar>Actualizar</button>' })}</header>
      <section>${VISTAS[e.v](e)}</section>
      <nav>${TABS.map(t => `<button type="button" class="${t === tab ? 'on' : ''}" data-tab="${t}"><svg viewBox="0 0 24 24"><path d="${ICONO[t]}"/></svg>${t}</button>`).join('')}</nav>`;

    const q = s => raiz.querySelectorAll(s);
    q('[data-tab]').forEach(b => b.onclick = () => { pila = [{ v: b.dataset.tab }]; pinta(); });
    q('[data-docs]').forEach(b => b.onclick = () => { pila = [{ v: 'Jugadores', modo: 'Sin documentos' }]; pinta(); });
    q('[data-ver]').forEach(b => b.onclick = () => ir(b.dataset.ver));
    q('[data-como]').forEach(b => b.onclick = async () => {
      if (b.dataset.como !== 'coach') return ir('Elegir', { rol: b.dataset.como, titulo: 'Ver como' });
      b.disabled = true;
      try { await vistaCoach(false); } catch (x) { alert('No se pudo abrir la vista.'); b.disabled = false; }
    });
    q('[data-volver]').forEach(b => b.onclick = () => { pila.pop(); pinta(); });
    q('[data-recargar]').forEach(b => b.onclick = async () => { b.disabled = true; try { await cargar(); pinta(); } catch (x) { alert('No se pudo actualizar.'); b.disabled = false; } });
    q('[data-chip]').forEach(b => b.onclick = () => { e.modo = b.dataset.chip; e.cat = null; pinta(); });
    q('[data-panel]').forEach(b => b.onclick = () => { location.href = '/temporada2026/admin_temporada.html?tab=' + b.dataset.panel; });
    q('[data-cred]').forEach(b => b.onclick = () => { const j = D.jug.find(x => x.id === b.dataset.cred); verCredencial({ id: j.id, nombre: j.nombre, apellidos: j.apellidos, categoria: j.categoria, numero: j.numero_jugador, foto: j.foto_url }); });
    q('[data-familia]').forEach(b => b.onclick = () => mostrar(false));
    q('[data-salir]').forEach(b => b.onclick = () => $('bSalir').click());
    q('[data-surtir]').forEach(b => b.onclick = async () => {
      const p = D.ped.find(x => String(x.id) === b.dataset.surtir), sig = (p.estado_surtido || 'sin_ordenar') === 'ordenado' ? 'entregado' : 'ordenado';
      if (!confirm(`¿Marcar el pedido de ${p.jugador_nombre} como ${sig}?`)) return;
      b.disabled = true;
      const { error } = await nube.rpc('admin_update_pedido_surtido', { p_pwd: '', p_id: p.id, p_estado: sig });
      if (error) { alert('No se pudo guardar.'); b.disabled = false; return; }
      p.estado_surtido = sig; pinta();
    });
    q('[data-solcoach]').forEach(card => {
      const resolver = async (coach, aprobar) => {
        const { error } = await nube.rpc('app_admin_coach_resolver', { p_user: card.dataset.solcoach, p_coach: coach, p_aprobar: aprobar });
        if (error) { alert('No se pudo guardar.'); return; }
        D.coach.solicitudes = D.coach.solicitudes.filter(x => x.user_id !== card.dataset.solcoach); pinta();
      };
      card.querySelector('[data-ok]').onclick = () => {
        const s = card.querySelector('select'), v = s.value;
        if (!v) return alert('Elige la ficha del coach. Si no aparece, primero tiene que llenar el registro de coach.');
        if (confirm(`¿Dar acceso de coach a esta cuenta como ${s.options[s.selectedIndex].text}?`)) resolver(v, true);
      };
      card.querySelector('[data-no]').onclick = () => { if (confirm('¿Rechazar la solicitud?')) resolver(null, false); };
    });
    q('[data-sol]').forEach(card => {
      const resolver = async jugador => {
        const { error } = await nube.rpc('app_resolver_solicitud', { p_id: card.dataset.sol, p_jugador: jugador });
        if (error) { alert('No se pudo guardar.'); return; }
        D.sol = D.sol.filter(x => String(x.id) !== card.dataset.sol); pinta();
      };
      card.querySelector('[data-ok]').onclick = () => { const v = card.querySelector('select').value; v ? resolver(v) : alert('Elige al jugador antes de aprobar.'); };
      card.querySelector('[data-no]').onclick = () => { if (confirm('¿Rechazar la solicitud?')) resolver(null); };
    });
    if (e.v === 'Jugadores') {
      $('aBuscar').oninput = ev => { e.q = ev.target.value; listaJugadores(e); };
      listaJugadores(e);
    } else enlazarJugadores(raiz);
    if (MONTAR[e.v]) MONTAR[e.v](raiz, e);
    // Al repintar la misma pantalla se conserva el lugar.
    raiz.querySelector('section').scrollTop = e === ultima ? alto : 0;
    ultima = e;
  }

  // Para admin-mas.js (secciones de "Más").
  window.ADM = { VISTAS, MONTAR, fila, caja, chips, nombre, corta, rpc, ir, pinta, deuda, CATS, datos: () => D, volver: () => { if (pila.length > 1) pila.pop(); } };

  // Cambia entre la vista de admin y la de familia (si el admin también tiene hijos).
  function mostrar(admin) {
    $('adm').hidden = !admin;
    document.body.style.overflow = admin ? 'hidden' : '';
    let volver = $('bAdmin');
    if (!admin && !volver) {
      volver = document.createElement('button');
      volver.id = 'bAdmin'; volver.type = 'button'; volver.className = 'sec'; volver.textContent = '‹ Volver a administración'; volver.style.marginBottom = '12px';
      volver.onclick = () => mostrar(true);
      $('vInicio').prepend(volver);
    }
    if (volver) volver.hidden = admin;
    scrollTo(0, 0);
  }

  window.vistaAdmin = async function (acceso, email) {
    yo = acceso; correo = email;
    if (!$('adm')) { const d = document.createElement('div'); d.id = 'adm'; d.hidden = true; document.body.appendChild(d); }
    await cargar();
    pila = [{ v: 'Resumen' }];
    mostrar(true);
    pinta();
  };
  window.cerrarAdmin = function () { D = null; const a = $('adm'); if (a) a.remove(); const v = $('bAdmin'); if (v) v.remove(); document.body.style.overflow = ''; };
})();
