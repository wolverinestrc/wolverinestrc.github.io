// Secciones de "Más": Coaches, Avisos, Rosters, Juegos, Bajas y Esquemas.
// Hacen lo mismo que el panel, con las mismas funciones de la base.
(function () {
  const A = window.ADM, { VISTAS, MONTAR, fila, caja, chips, nombre, corta, rpc } = A;
  const P = { p_pwd: '' };
  const SB = 'https://xaawoqyjavqcybafirri.supabase.co';
  const LISTAS = {
    coaches: 'admin_list_coaches', staff: 'admin_list_staff_avisos', rosters: 'admin_list_rosters',
    accesos: 'app_admin_accesos', prospectos: 'app_admin_prospectos', miembros: 'admin_list_roster_miembros', rcoaches: 'admin_list_roster_coaches', juegos: 'admin_list_juegos', esquemas: 'admin_list_esquemas',
  };

  // Las funciones app_ reconocen al admin por su sesión y no llevan contraseña.
  const leer = k => rpc(LISTAS[k], LISTAS[k].startsWith('app_') ? undefined : P);

  // Carga lo que la pantalla necesita la primera vez que se abre.
  function con(claves, pintar) {
    return e => {
      const D = A.datos(), faltan = claves.filter(k => !D[k]);
      if (!faltan.length) return pintar(e, D);
      if (!e.cargando) {
        e.cargando = true;
        Promise.all(faltan.map(async k => { D[k] = await leer(k); }))
          .then(() => { e.cargando = false; A.pinta(); })
          .catch(() => alert('No se pudo cargar. Toca Regresar e inténtalo de nuevo.'));
      }
      return '<p class="anada">Cargando…</p>';
    };
  }

  // Ejecuta un cambio, vuelve a leer las listas afectadas y repinta.
  async function hacer(boton, fn, releer) {
    if (boton) boton.disabled = true;
    try {
      await fn();
      const D = A.datos();
      for (const k of releer || []) D[k] = await leer(k);
      A.pinta();
    } catch (x) {
      alert('No se pudo: ' + (x.message || x));
      if (boton) boton.disabled = false;
    }
  }
  async function cambio(f, a) { const { error } = await nube.rpc(f, Object.assign({}, P, a)); if (error) throw error; }
  async function servicio(url, cuerpo) {
    const t = (await nube.auth.getSession()).data.session?.access_token;
    const r = await fetch(url, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, url.startsWith(SB) ? { apikey: ANON } : {}), body: JSON.stringify(cuerpo) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.error) throw new Error(d.error || 'sin respuesta');
    return d;
  }

  const v = id => ($(id)?.value || '').trim();
  const campo = (id, etiqueta, valor, tipo, extra) => `<label>${etiqueta}<input id="${id}" type="${tipo || 'text'}" value="${esc(valor || '')}" ${extra || ''}></label>`;
  const lista = (id, etiqueta, opciones, sel) => `<label>${etiqueta}<select id="${id}">${opciones.map(([val, t]) => `<option value="${esc(val)}" ${String(val) === String(sel ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const boton = (accion, texto, sec, extra) => `<button type="button" class="ab ${sec || ''}" data-a="${accion}" ${extra || ''}>${texto}</button>`;
  const abrir = (vista, titulo, extra) => `data-abrir='${esc(JSON.stringify(Object.assign({ v: vista, titulo }, extra)))}'`;
  const al = (raiz, accion, fn) => raiz.querySelectorAll(`[data-a="${accion}"]`).forEach(b => b.onclick = () => fn(b));
  const enlazar = raiz => raiz.querySelectorAll('[data-abrir]').forEach(b => b.onclick = () => { const d = JSON.parse(b.dataset.abrir); A.ir(d.v, d); });
  const completo = c => `${c.nombre || ''} ${c.apellidos || ''}`.trim();

  // ── Prospectos (página de inscripciones) ──
  const ETAPAS = [['nuevo', 'Nuevo'], ['confirmado', 'Confirmó'], ['asistio', 'Asistió'], ['inscrito', 'Se inscribió'], ['descartado', 'Descartado']];
  const etapa = k => (ETAPAS.find(x => x[0] === k) || [k, k])[1];
  const queQuiere = p => p.tipo === 'prueba' ? 'Prueba ' + (p.fecha_prueba ? fecha(p.fecha_prueba) : '') : 'Inscripción';
  VISTAS.Prospectos = con(['prospectos'], (e, D) => caja(D.prospectos.map(p =>
    fila(esc(p.tutor), esc([p.ninos.map(n => n.nombre).join(', '), queQuiere(p), p.origen].filter(Boolean).join(' · ')), esc(etapa(p.estado)), abrir('Prospecto', 'Prospecto', { id: p.id }), p.estado === 'nuevo' ? 'mal' : ''))));
  MONTAR.Prospectos = enlazar;
  VISTAS.Prospecto = con(['prospectos'], (e, D) => {
    const p = D.prospectos.find(x => x.id === e.id);
    if (!p) return caja([]);
    const tel = p.telefono.length === 10 ? '52' + p.telefono : p.telefono;
    const hola = `Hola ${p.tutor.split(' ')[0]}, te escribimos de Wolverines sobre tu ${p.tipo === 'prueba' ? 'clase prueba' : 'inscripción'}.`;
    return `<div class="ag"><strong style="font-size:20px">${esc(p.tutor)}</strong><span>${esc(queQuiere(p))} · ${esc(p.correo || '')}</span></div>` +
      caja(p.ninos.map(n => fila(esc(n.nombre), esc(n.genero), n.nacimiento ? fecha(n.nacimiento) + ' ' + n.nacimiento.slice(0, 4) : ''))) +
      caja([`<a class="af" href="https://wa.me/${tel}?text=${encodeURIComponent(hola)}" target="_blank" rel="noopener"><span>WhatsApp<small>${esc(p.telefono)}</small></span><b>›</b></a>`, `<a class="af" href="tel:${esc(p.telefono)}"><span>Llamar</span><b>›</b></a>`]) +
      '<div class="ac" style="padding:14px">' + lista('prEstado', 'En qué va', ETAPAS, p.estado) + boton('guardar', 'Guardar') + '</div>';
  });
  MONTAR.Prospecto = (raiz, e) => al(raiz, 'guardar', b => hacer(b, async () => {
    const { error } = await nube.rpc('app_admin_prospecto_estado', { p_id: e.id, p_estado: v('prEstado') });
    if (error) throw error;
    A.volver();
  }, ['prospectos']));

  // ── Temporada 2027: quién confirmó ──
  VISTAS['Temporada 2027'] = e => {
    const D = A.datos();
    e.modo = e.modo || 'Sin confirmar';
    const estado = j => j.conf && j.conf.continua ? 'Confirmados' : 'Sin confirmar';
    const lista3 = D.jug.filter(j => estado(j) === e.modo);
    const cuantos = k => D.jug.filter(j => estado(j) === k).length;
    return `<div class="ag"><strong>${cuantos('Confirmados')} de ${D.jug.length}</strong><span>confirmados</span></div>` +
      chips(['Sin confirmar', 'Confirmados'], e.modo) +
      (e.modo === 'Sin confirmar' && lista3.length ? boton('recordar', 'Recordar por correo') : '') +
      (e.resultado ? `<p class="nota">${esc(e.resultado)}</p>` : '') +
      caja(lista3.map(j => {
        const tel = String(j.telefono || '').replace(/\D/g, '');
        const msg = `Hola, ya puedes confirmar la temporada Primavera 2027 de ${j.nombre} en wolverines.mx/app`;
        const wa = tel && e.modo === 'Sin confirmar' ? `<a href="https://wa.me/${tel.length === 10 ? '52' + tel : tel}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a>` : '';
        return `<div class="af"><span>${esc(nombre(j))}<small>${esc(corta(j.categoria))}</small></span>${wa}</div>`;
      }));
  };
  MONTAR['Temporada 2027'] = (raiz, e) => {
    raiz.querySelectorAll('[data-chip]').forEach(b => b.onclick = () => { e.modo = b.dataset.chip; e.resultado = ''; A.pinta(); });
    al(raiz, 'recordar', async b => {
      // Un correo por familia.
      const familias = new Map();
      A.datos().jug.filter(j => !(j.conf && j.conf.continua) && j.email).forEach(j => { const k = j.email.trim().toLowerCase(); familias.set(k, (familias.get(k) || []).concat(j.nombre)); });
      if (!familias.size || !confirm(`¿Enviar el recordatorio a ${familias.size} familias?`)) return;
      b.disabled = true;
      let ok = 0, n = 0;
      for (const [to, hijos] of familias) {
        b.textContent = `Enviando ${++n} de ${familias.size}…`;
        const mensaje = `Ya puedes confirmar la temporada Primavera 2027 de ${hijos.join(' y ')}.\n\n1. Entra a wolverines.mx/app\n2. Crea tu cuenta o inicia sesión con este mismo correo.\n3. Toca "Confirmar".\n\nArrancamos el 11 de enero.`;
        try { const r = await servicio(SB + '/functions/v1/send-email', { tipo: 'aviso', pwd: '', to, data: { nombre: 'Papá/Mamá', asunto: 'Confirma la temporada 2027', mensaje, categorias_label: 'Primavera 2027' } }); if (r.ok) ok++; } catch (x) { }
      }
      e.resultado = `Enviado a ${ok} de ${familias.size} familias.`;
      A.pinta();
    });
  };

  // ── Coaches ──
  VISTAS.Coaches = con(['coaches', 'rosters', 'rcoaches'], (e, D) => caja(D.coaches.map(c => {
    const equipos = D.rcoaches.filter(r => r.coach_id === c.id).map(r => D.rosters.find(x => x.id === r.roster_id)?.nombre).filter(Boolean);
    return fila(esc(completo(c)), esc(equipos.join(', ') || 'Sin roster') + (c.cuenta_creada ? '' : ' · sin acceso'), null, abrir('Coach', 'Coach', { id: c.id }));
  })));
  MONTAR.Coaches = enlazar;

  VISTAS.Coach = con(['coaches', 'rosters', 'rcoaches'], (e, D) => {
    const c = D.coaches.find(x => x.id === e.id);
    if (!c) return caja([]);
    const tel = String(c.telefono || '').replace(/\D/g, '');
    const equipos = D.rcoaches.filter(r => r.coach_id === c.id).map(r => fila(esc(D.rosters.find(x => x.id === r.roster_id)?.nombre || ''), '', esc(r.rol)));
    const docs = [['acta_nacimiento_url', 'Acta o identificación'], ['curp_documento_url', 'CURP'], ['seguro_medico_url', 'Seguro médico']]
      .map(([k, t]) => c[k] ? `<a class="af" href="${esc(c[k])}"><span>${t}</span><b>Ver</b></a>` : fila(t, '', 'Falta', '', 'mal'));
    return `<div class="ag"><strong style="font-size:20px">${esc(completo(c))}</strong><span>${esc(c.telefono || '')} ${esc(c.email || '')}</span></div>` +
      boton('cred', 'Ver credencial') +
      (tel ? caja([`<a class="af" href="tel:${tel}"><span>Llamar</span><b>›</b></a>`, `<a class="af" href="https://wa.me/${tel.length === 10 ? '52' + tel : tel}" target="_blank" rel="noopener"><span>WhatsApp</span><b>›</b></a>`]) : '') +
      '<h2>Equipos</h2>' + caja(equipos) + '<h2>Documentos</h2>' + caja(docs) +
      '<h2>Acceso de coach</h2><div class="ac" style="padding:14px">' + campo('cUsuario', 'Usuario (mínimo 3, sin espacios)', c.usuario, 'text', 'autocapitalize="none" autocorrect="off"') +
      campo('cClave', 'Contraseña nueva (mínimo 6)', '', 'text', 'autocapitalize="none" autocorrect="off"') + boton('acceso', c.cuenta_creada ? 'Cambiar acceso' : 'Crear acceso') + '</div>' +
      boton('borrar', 'Eliminar coach', 'sec peligro');
  });
  MONTAR.Coach = (raiz, e) => {
    const c = A.datos().coaches?.find(x => x.id === e.id);
    if (!c) return;
    al(raiz, 'cred', () => verCredencial({ id: c.id, nombre: c.nombre, apellidos: c.apellidos, categoria: 'Coach', foto: c.foto_url, sinWallet: true }));
    al(raiz, 'acceso', b => {
      const usuario = v('cUsuario'), password = v('cClave');
      if (usuario.length < 3 || password.length < 6) { alert('Revisa usuario y contraseña.'); return; }
      hacer(b, async () => {
        const { data, error } = await nube.functions.invoke('crear-cuenta-coach', { body: { p_pwd: '', coach_id: c.id, usuario, password } });
        if (error || data?.error) throw new Error(data?.error || error.message);
        alert(`Acceso listo para ${completo(c)}. Compártele el usuario y la contraseña que escribiste.`);
      }, ['coaches']);
    });
    al(raiz, 'borrar', b => {
      if (!confirm(`¿Eliminar a ${completo(c)}? No se puede deshacer.`)) return;
      hacer(b, async () => { await cambio('admin_delete_coach', { p_id: c.id }); A.volver(); }, ['coaches', 'rcoaches']);
    });
  };

  // ── Accesos de jugadoras ──
  const jugDe = (D, a) => D.jug.find(j => j.id === a.jugador_id) || {};
  const estado = a => a.usado ? 'Activada' : a.enviado ? 'Código enviado' : 'Sin enviar';
  VISTAS['Accesos de jugadoras'] = con(['accesos'], (e, D) => {
    const porEnviar = D.accesos.filter(a => !a.usado && !a.enviado && jugDe(D, a).email).length;
    return `<div class="ag"><strong>${D.accesos.filter(a => a.usado).length} de ${D.accesos.length}</strong><span>ya activaron su portal</span></div>` +
      (porEnviar ? boton('enviarCod', `Enviar código a ${porEnviar} papás`) : '') +
      caja(D.accesos.map(a => fila(esc(nombre(jugDe(D, a))), esc(corta(jugDe(D, a).categoria)), estado(a), abrir('Acceso', 'Acceso', { id: a.jugador_id }), a.usado ? 'bien' : '')));
  });
  async function mandarCodigo(j, a) {
    const mensaje = `Para que ${j.nombre} tenga su portal de jugadora:\n\n1. Entra a wolverines.mx/app y toca "Soy jugadora y tengo un código".\n2. Escribe este código: ${a.codigo}\n3. Elige su usuario y contraseña. No necesita correo.\n\nEl código es personal y sirve una sola vez.`;
    const r = await servicio(SB + '/functions/v1/send-email', { tipo: 'aviso', pwd: '', to: j.email, data: { nombre: j.tutor || 'Papá/Mamá', asunto: `Código de acceso de ${j.nombre}`, mensaje, categorias_label: corta(j.categoria) } });
    if (!r.ok) throw new Error('no se envió');
    await cambio2('app_admin_codigo_enviado', { p_jugador: j.id });
  }
  async function cambio2(f, a) { const { error } = await nube.rpc(f, a); if (error) throw error; }
  MONTAR['Accesos de jugadoras'] = raiz => {
    enlazar(raiz);
    al(raiz, 'enviarCod', async b => {
      const D = A.datos(), lista = D.accesos.filter(a => !a.usado && !a.enviado && jugDe(D, a).email);
      if (!confirm(`¿Enviar por correo el código a los papás de ${lista.length} jugadoras?`)) return;
      b.disabled = true;
      const fallos = [];
      for (const [i, a] of lista.entries()) {
        b.textContent = `Enviando ${i + 1} de ${lista.length}…`;
        try { await mandarCodigo(jugDe(D, a), a); } catch (x) { fallos.push(jugDe(D, a).nombre); }
      }
      D.accesos = await leer('accesos');
      A.pinta();
      alert(`Enviados: ${lista.length - fallos.length}.` + (fallos.length ? ' Fallaron: ' + fallos.join(', ') : ''));
    });
  };
  VISTAS.Acceso = con(['accesos'], (e, D) => {
    const a = D.accesos.find(x => x.jugador_id === e.id);
    if (!a) return caja([]);
    const j = jugDe(D, a);
    return `<div class="ag"><strong>${esc(a.codigo)}</strong><span>${esc(nombre(j))} · ${estado(a)}${a.usuario ? ' · usuario ' + esc(a.usuario) : ''}${a.correo ? ' · ' + esc(a.correo) : ''}</span></div>` +
      (a.usado ? '' : boton('uno', `Enviar a ${esc(j.email || 'sin correo')}`, '', j.email ? '' : 'disabled')) + boton('otro', 'Generar otro código', 'sec');
  });
  MONTAR.Acceso = (raiz, e) => {
    const D = A.datos(), a = D.accesos?.find(x => x.jugador_id === e.id);
    if (!a) return;
    al(raiz, 'uno', b => { if (confirm('¿Enviar el código por correo?')) hacer(b, async () => { await mandarCodigo(jugDe(D, a), a); alert('Enviado.'); }, ['accesos']); });
    al(raiz, 'otro', b => {
      if (!confirm(a.usado ? '¿Generar otro código? La cuenta que ya está ligada perderá el acceso.' : '¿Generar otro código? El anterior deja de servir.')) return;
      hacer(b, () => cambio2('app_codigo_jugadora', { p_jugador: e.id, p_nuevo: true }), ['accesos']);
    });
  };

  // ── Avisos ──
  const INFANTIL = A.CATS.slice(0, 5), JUVENIL = A.CATS.slice(5);
  function destinatarios(D, f) {
    const cats = f.grupo === 'infantil' ? INFANTIL : f.grupo === 'juvenil' ? JUVENIL : f.grupo === 'ambas' ? A.CATS : [f.grupo];
    const vistos = new Set(), r = [];
    const agregar = (n, correo) => { if (correo && !vistos.has(correo)) { vistos.add(correo); r.push({ nombre: n, email: correo }); } };
    const enCats = j => cats.includes(j.categoria) || cats.includes(j.categoria_secundaria);
    if (f.papas) D.jug.filter(enCats).forEach(j => agregar(j.tutor || 'Papá/Mamá', j.email));
    if (f.coaches) D.coaches.forEach(c => {
      const equipos = D.rcoaches.filter(x => x.coach_id === c.id).map(x => x.roster_id);
      const ids = new Set(D.miembros.filter(m => equipos.includes(m.roster_id)).map(m => m.jugador_id));
      if (D.jug.some(j => ids.has(j.id) && enCats(j))) agregar(c.nombre, c.email);
    });
    if (f.staff) D.staff.forEach(s => agregar(s.nombre, s.email));
    return { cats, r };
  }
  VISTAS.Avisos = con(['coaches', 'rcoaches', 'miembros', 'staff'], (e, D) => {
    e.f = e.f || { asunto: '', mensaje: '', grupo: 'infantil', papas: true, coaches: false, staff: false };
    const marca = (k, t) => `<label class="marcar"><input type="checkbox" id="av_${k}" ${e.f[k] ? 'checked' : ''}> ${t}</label>`;
    return '<div class="ac" style="padding:14px">' + campo('avAsunto', 'Asunto', e.f.asunto) +
      `<label>Mensaje<textarea id="avMensaje" rows="5">${esc(e.f.mensaje)}</textarea></label>` +
      lista('avGrupo', 'Para', [['infantil', 'Infantil (U6 a U12)'], ['juvenil', 'Juvenil (U14 en adelante)'], ['ambas', 'Todas las categorías'], ...A.CATS.map(c => [c, c])], e.f.grupo) +
      marca('papas', 'Papás') + marca('coaches', 'Coaches') + marca('staff', 'Staff') +
      `<p class="nota" id="avCuantos"></p></div>` + boton('enviar', 'Enviar aviso') +
      (e.resultado ? `<p class="nota" style="margin-bottom:10px">${esc(e.resultado)}</p>` : '') +
      '<h2>Staff que recibe avisos</h2>' + caja(D.staff.map(s => `<div class="af"><span>${esc(s.nombre)}<small>${esc(s.email)}</small></span><button type="button" class="quitar" data-a="qstaff" data-id="${s.id}">Quitar</button></div>`)) +
      '<div class="ac" style="padding:14px">' + campo('stNombre', 'Nombre') + campo('stCorreo', 'Correo', '', 'email') + boton('astaff', 'Agregar al staff', 'sec') + '</div>';
  });
  MONTAR.Avisos = (raiz, e) => {
    if (!$('avAsunto')) return;
    const D = A.datos();
    const leer = () => {
      e.f = { asunto: $('avAsunto').value, mensaje: $('avMensaje').value, grupo: $('avGrupo').value, papas: $('av_papas').checked, coaches: $('av_coaches').checked, staff: $('av_staff').checked };
      $('avCuantos').textContent = `Lo recibirán ${destinatarios(D, e.f).r.length} persona(s).`;
    };
    raiz.querySelectorAll('#avAsunto,#avMensaje,#avGrupo,#av_papas,#av_coaches,#av_staff').forEach(x => x.oninput = x.onchange = leer);
    leer();
    al(raiz, 'enviar', async b => {
      const asunto = v('avAsunto'), mensaje = v('avMensaje'), { cats, r } = destinatarios(D, e.f);
      if (!asunto || !mensaje) { alert('Falta el asunto o el mensaje.'); return; }
      if (!r.length) { alert('No hay destinatarios para esa selección.'); return; }
      if (!confirm(`¿Enviar este aviso a ${r.length} persona(s)?`)) return;
      b.disabled = true;
      let ok = 0; const fallos = [];
      for (const d of r) {
        b.textContent = `Enviando ${ok + fallos.length + 1} de ${r.length}…`;
        try {
          const res = await servicio(SB + '/functions/v1/send-email', { tipo: 'aviso', pwd: '', to: d.email, data: { nombre: d.nombre, asunto, mensaje, categorias_label: cats.join(', ') } });
          res.ok ? ok++ : fallos.push(d.nombre);
        } catch (x) { fallos.push(d.nombre); }
      }
      e.resultado = `Enviado a ${ok} persona(s).` + (fallos.length ? ` Falló con: ${fallos.join(', ')}` : '');
      if (ok) e.f = Object.assign(e.f, { asunto: '', mensaje: '' });
      A.pinta();
    });
    al(raiz, 'astaff', b => {
      const p_nombre = v('stNombre'), p_email = v('stCorreo');
      if (!p_nombre || !p_email) { alert('Falta nombre o correo.'); return; }
      hacer(b, () => cambio('admin_add_staff_aviso', { p_nombre, p_email }), ['staff']);
    });
    al(raiz, 'qstaff', b => { if (confirm('¿Quitar del staff?')) hacer(b, () => cambio('admin_delete_staff_aviso', { p_id: b.dataset.id }), ['staff']); });
  };

  // ── Rosters ──
  VISTAS.Rosters = con(['rosters', 'miembros', 'rcoaches'], (e, D) => caja(D.rosters.map(r =>
    fila(esc(r.nombre), `${D.miembros.filter(m => m.roster_id === r.id).length} jugadores · ${D.rcoaches.filter(c => c.roster_id === r.id).length} coaches`, null, abrir('Roster', 'Roster', { id: r.id })))) +
    '<div class="ac" style="padding:14px">' + campo('rosNombre', 'Nuevo roster', '', 'text', 'placeholder="Ej. U15 Femenil"') + boton('crear', 'Crear roster', 'sec') + '</div>');
  MONTAR.Rosters = raiz => {
    enlazar(raiz);
    al(raiz, 'crear', b => { const p_nombre = v('rosNombre'); if (!p_nombre) { alert('Ponle un nombre.'); return; } hacer(b, () => cambio('admin_create_roster', { p_nombre }), ['rosters']); });
  };

  VISTAS.Roster = con(['rosters', 'miembros', 'rcoaches', 'coaches'], (e, D) => {
    const ros = D.rosters.find(r => r.id === e.id);
    if (!ros) return caja([]);
    const ids = new Set(D.miembros.filter(m => m.roster_id === ros.id).map(m => m.jugador_id));
    const dentro = D.jug.filter(j => ids.has(j.id));
    const staff = D.rcoaches.filter(c => c.roster_id === ros.id);
    const anios = [...new Set(D.jug.map(j => String(j.fecha_nacimiento || '').slice(0, 4)).filter(Boolean))].sort().reverse();
    const quitar = (accion, datos) => `<button type="button" class="quitar" data-a="${accion}" ${datos}>Quitar</button>`;
    return `<div class="ag"><strong style="font-size:20px">${esc(ros.nombre)}</strong><span>${dentro.length} jugadores</span></div>` +
      '<h2>Coaches</h2>' + caja(staff.map(c => `<div class="af"><span>${esc(completo(D.coaches.find(x => x.id === c.coach_id) || {}))}<small>${esc(c.rol)}</small></span>${quitar('qcoach', `data-id="${c.coach_id}" data-rol="${c.rol}"`)}</div>`)) +
      '<div class="ac" style="padding:14px">' + lista('rcRol', 'Puesto', [['HC', 'Head coach'], ['Playcaller', 'Playcaller'], ['Asistente', 'Asistente']]) +
      lista('rcCoach', 'Coach', [['', 'Elegir…'], ...D.coaches.map(c => [c.id, completo(c)])]) + boton('acoach', 'Asignar coach', 'sec') + '</div>' +
      '<h2>Jugadores</h2><div class="ac" style="padding:14px">' + lista('rmJug', 'Agregar uno', [['', 'Elegir…'], ...D.jug.filter(j => !ids.has(j.id)).map(j => [j.id, `${nombre(j)} · ${corta(j.categoria)}`])]) + boton('ajug', 'Agregar', 'sec') +
      `<p class="nota">O agrega por año de nacimiento:</p><div class="anios">${anios.map(a => `<label class="marcar"><input type="checkbox" value="${a}"> ${a}</label>`).join('')}</div>` +
      lista('rmGen', 'Género', [['', 'Ambos'], ['Femenino', 'Femenino'], ['Masculino', 'Masculino']]) + boton('aanios', 'Agregar por año', 'sec') + '</div>' +
      caja(dentro.map(j => `<div class="af"><span>${esc(nombre(j))}<small>${esc(corta(j.categoria))}</small></span>${quitar('qjug', `data-id="${j.id}"`)}</div>`)) +
      '<h2>Roster</h2><div class="ac" style="padding:14px">' + campo('rosNuevo', 'Nombre', ros.nombre) + boton('renombrar', 'Guardar nombre', 'sec') + boton('borrar', 'Eliminar roster', 'sec peligro') + '</div>';
  });
  MONTAR.Roster = (raiz, e) => {
    const p_roster_id = e.id;
    al(raiz, 'acoach', b => { const p_coach_id = v('rcCoach'); if (!p_coach_id) { alert('Elige al coach.'); return; } hacer(b, () => cambio('admin_set_roster_coach', { p_roster_id, p_coach_id, p_rol: v('rcRol') }), ['rcoaches']); });
    al(raiz, 'qcoach', b => hacer(b, () => cambio('admin_remove_roster_coach', { p_roster_id, p_coach_id: b.dataset.id, p_rol: b.dataset.rol }), ['rcoaches']));
    al(raiz, 'ajug', b => { const p_jugador_id = v('rmJug'); if (!p_jugador_id) { alert('Elige al jugador.'); return; } hacer(b, () => cambio('admin_add_roster_miembro', { p_roster_id, p_jugador_id }), ['miembros']); });
    al(raiz, 'qjug', b => { if (confirm('¿Quitar del roster?')) hacer(b, () => cambio('admin_remove_roster_miembro', { p_roster_id, p_jugador_id: b.dataset.id }), ['miembros']); });
    al(raiz, 'aanios', b => {
      const p_anios = [...raiz.querySelectorAll('.anios input:checked')].map(x => Number(x.value));
      if (!p_anios.length) { alert('Elige al menos un año.'); return; }
      hacer(b, () => cambio('admin_bulk_add_roster_por_anios', { p_roster_id, p_anios, p_genero: v('rmGen') || null }), ['miembros']);
    });
    al(raiz, 'renombrar', b => { const p_nombre = v('rosNuevo'); if (p_nombre) hacer(b, () => cambio('admin_rename_roster', { p_id: p_roster_id, p_nombre }), ['rosters']); });
    al(raiz, 'borrar', b => {
      if (!confirm('¿Eliminar este roster? No borra jugadores ni coaches.')) return;
      hacer(b, async () => { await cambio('admin_delete_roster', { p_id: p_roster_id }); A.volver(); }, ['rosters', 'miembros', 'rcoaches']);
    });
  };

  // ── Juegos ──
  const cuando = j => `${j.dia || ''}${j.fecha ? ' ' + fecha(j.fecha) : ''} · ${j.hora || 'sin hora'}`;
  const porDia = (a, b) => String(a.fecha || '').localeCompare(String(b.fecha || '')) || String(a.hora || '').localeCompare(String(b.hora || ''));
  VISTAS.Juegos = con(['juegos', 'rosters'], (e, D) => {
    e.modo = e.modo || 'Publicados';
    const sel = D.juegos.filter(j => e.modo === 'Borradores' ? !j.publicado : e.modo === 'Archivo' ? j.publicado && j.archivado : j.publicado && !j.archivado).sort(porDia).slice(0, 120);
    return boton('nuevo', 'Agregar juego') + chips(['Publicados', 'Borradores', 'Archivo'], e.modo) +
      caja(sel.map(j => fila(esc(j.partido), esc([cuando(j), j.categoria, j.campo, j.pospuesto ? 'Pospuesto' : ''].filter(Boolean).join(' · ')), null, abrir('Juego', 'Juego', { id: j.id })))) +
      (e.modo === 'Borradores' && sel.length ? '<div class="ac" style="padding:14px">' + campo('puSemana', 'Semana o jornada', '', 'text', 'placeholder="Jornada 5"') + campo('puFecha', 'Fecha', '', 'date') + boton('publicar', 'Publicar rol') + '</div>' : '') +
      '<h2>Herramientas</h2>' + caja([
        fila('Jornada y sincronización', 'LTL Kids y PlayMKR', null, abrir('Sincronizar', 'Sincronizar')),
        fila('Importar rol', 'Desde un link o imagen, en el panel', null, 'data-panel="juegos"'),
      ]);
  });
  MONTAR.Juegos = raiz => {
    enlazar(raiz);
    al(raiz, 'nuevo', () => A.ir('Juego', { titulo: 'Nuevo juego' }));
    al(raiz, 'publicar', b => {
      const p_semana = v('puSemana'), p_fecha = v('puFecha') || null;
      if (!p_semana) { alert('Escribe la semana o jornada.'); return; }
      if (!confirm(`¿Publicar como "${p_semana}"? Lo publicado ahora pasa al archivo y el nuevo rol se ve de inmediato en la página.`)) return;
      hacer(b, () => cambio('admin_publicar_juegos', { p_semana, p_fecha }), ['juegos']);
    });
  };

  VISTAS.Juego = con(['juegos', 'rosters'], (e, D) => {
    const j = D.juegos.find(x => x.id === e.id) || { dia: 'Sábado' };
    return '<div class="ac" style="padding:14px">' + campo('jPartido', 'Partido', j.partido, 'text', 'placeholder="Equipo A vs Equipo B"') +
      lista('jDia', 'Día', [['Viernes', 'Viernes'], ['Sábado', 'Sábado']], j.dia) + campo('jFecha', 'Fecha', j.fecha, 'date') + campo('jHora', 'Hora', j.hora, 'text', 'placeholder="10:00"') +
      campo('jCampo', 'Campo', j.campo) + campo('jSede', 'Sede', j.sede) + campo('jCategoria', 'Categoría', j.categoria) + campo('jLiga', 'Liga', j.liga) +
      lista('jRoster', 'Equipo (roster)', [['', 'Sin equipo'], ...D.rosters.map(r => [r.id, r.nombre])], j.roster_id) +
      `<label class="marcar"><input type="checkbox" id="jPosp" ${j.pospuesto ? 'checked' : ''}> Pospuesto</label></div>` +
      boton('guardar', 'Guardar') + (e.id ? boton('borrar', 'Eliminar juego', 'sec peligro') : '');
  });
  MONTAR.Juego = (raiz, e) => {
    al(raiz, 'guardar', b => {
      if (!v('jPartido')) { alert('Falta el partido.'); return; }
      const d = {
        p_dia: v('jDia'), p_liga: v('jLiga') || null, p_categoria: v('jCategoria') || null, p_partido: v('jPartido'), p_hora: v('jHora') || null,
        p_campo: v('jCampo') || null, p_sede: v('jSede') || null, p_pospuesto: $('jPosp').checked, p_fecha: v('jFecha') || null, p_roster_id: v('jRoster') || null,
      };
      hacer(b, async () => { await cambio(e.id ? 'admin_update_juego' : 'admin_create_juego', e.id ? Object.assign({ p_id: e.id }, d) : d); A.volver(); }, ['juegos']);
    });
    al(raiz, 'borrar', b => { if (confirm('¿Eliminar este juego?')) hacer(b, async () => { await cambio('admin_delete_juego', { p_id: e.id }); A.volver(); }, ['juegos']); });
  };

  VISTAS.Sincronizar = con(['juegos'], e => {
    if (!e.j) {
      e.j = {};
      Promise.all(['ltlkids', 'playmkr'].map(f => servicio(API_PAGOS + '/jornada', { p_pwd: '', fuente: f }).then(d => { e.j[f] = d.jornada; }).catch(() => { })))
        .then(() => A.pinta());
    }
    const hoy = new Date().toLocaleDateString('en-CA');
    return '<div class="ac" style="padding:14px">' + campo('joLtl', 'LTL Kids (sábado), jornada', e.j.ltlkids, 'number') + boton('jltl', 'Guardar', 'sec') +
      campo('joPm', 'PlayMKR (viernes), jornada', e.j.playmkr, 'number') + boton('jpm', 'Guardar', 'sec') + boton('sync', 'Sincronizar juegos ahora') + '</div>' +
      '<h2>Posponer jornada completa</h2><div class="ac" style="padding:14px">' + lista('poDia', 'Liga', [['Sábado', 'Sábado'], ['Viernes', 'Viernes']]) + campo('poFecha', 'Fecha', hoy, 'date') + boton('posponer', 'Posponer', 'sec peligro') + '</div>';
  });
  MONTAR.Sincronizar = (raiz, e) => {
    const guardar = (fuente, id) => b => {
      const jornada = v(id);
      if (!/^\d+$/.test(jornada)) { alert('Escribe solo el número de jornada.'); return; }
      hacer(b, async () => { await servicio(API_PAGOS + '/jornada', { p_pwd: '', fuente, jornada }); e.j[fuente] = jornada; alert('Jornada actualizada.'); });
    };
    al(raiz, 'jltl', guardar('ltlkids', 'joLtl'));
    al(raiz, 'jpm', guardar('playmkr', 'joPm'));
    al(raiz, 'sync', b => { b.textContent = 'Sincronizando… (cerca de 1 minuto)'; hacer(b, async () => { const d = await servicio(API_PAGOS + '/sync-juegos', { p_pwd: '' }); alert('Sincronizado:\n' + (d.resumen || []).join('\n')); }, ['juegos']); });
    al(raiz, 'posponer', b => {
      const dia = v('poDia'), f = v('poFecha');
      const afectados = A.datos().juegos.filter(j => j.fecha === f && j.dia === dia && !j.pospuesto && !j.archivado);
      if (!afectados.length) { alert(`No hay juegos activos de ${dia} en esa fecha.`); return; }
      if (!confirm(`¿Posponer los ${afectados.length} juegos? Quedarán sin hora ni campo.`)) return;
      hacer(b, async () => {
        for (const j of afectados) {
          await cambio('admin_update_juego', { p_id: j.id, p_dia: j.dia, p_liga: j.liga, p_categoria: j.categoria, p_partido: j.partido, p_hora: null, p_campo: null, p_sede: j.sede, p_pospuesto: true, p_fecha: j.fecha, p_roster_id: j.roster_id });
        }
        // Si este aviso falla, el sync automático podría reactivarlos.
        await servicio(API_PAGOS + '/posponer-jornada', { p_pwd: '', fecha: f, dia });
        alert('Jornada pospuesta.');
      }, ['juegos']);
    });
  };

  // ── Bajas ──
  VISTAS.Bajas = (e) => {
    const D = A.datos();
    return D.bajas.map(j => `<div class="ac"><div class="af"><span>${esc(nombre(j))}<small>${esc([corta(j.categoria), j.baja_fecha ? 'Baja ' + fecha(j.baja_fecha) : '', j.baja_motivo].filter(Boolean).join(' · '))}</small></span><b class="mal">${A.deuda(j) > 0 ? dinero(A.deuda(j)) : ''}</b></div>${boton('reactivar', 'Reactivar', 'sec', `data-id="${j.id}"`)}</div>`).join('') || caja([]);
  };
  MONTAR.Bajas = raiz => al(raiz, 'reactivar', b => {
    const D = A.datos(), j = D.bajas.find(x => x.id === b.dataset.id);
    if (!confirm(`¿Reactivar a ${nombre(j)}? Regresa a sus rosters y recupera su acceso.`)) return;
    hacer(b, async () => {
      await cambio('admin_reactivar_jugador', { p_id: j.id });
      D.bajas = D.bajas.filter(x => x.id !== j.id);
      j.baja = false; D.jug.push(j); D.jug.sort((a, c) => nombre(a).localeCompare(nombre(c), 'es'));
      delete D.miembros;
    });
  });

  // ── Esquemas ──
  VISTAS.Esquemas = con(['esquemas'], (e, D) => D.esquemas.map(x => {
    const url = x.tipo === 'Video' ? x.link_externo : x.archivo_url;
    return `<div class="ac"><a class="af" href="${esc(url || '#')}" target="_blank" rel="noopener"><span>${esc(x.titulo)}<small>${esc([x.tipo, x.fecha, x.descripcion].filter(Boolean).join(' · '))}</small></span><b>Ver</b></a><div class="af"><span></span><button type="button" class="quitar" data-a="qesq" data-id="${x.id}">Eliminar</button></div></div>`;
  }).join('') + '<h2>Subir esquema</h2><div class="ac" style="padding:14px">' + campo('esTitulo', 'Título') + lista('esTipo', 'Tipo', [['Jugada', 'Jugada'], ['Scout', 'Scout'], ['Video', 'Video']]) +
    campo('esFecha', 'Fecha', '', 'date') + '<label id="esArchivoC">Archivo (PDF o imagen)<input id="esArchivo" type="file" accept="application/pdf,image/*"></label>' +
    '<label id="esLinkC" hidden>Link del video<input id="esLink" type="url"></label>' + campo('esDesc', 'Descripción (opcional)') + boton('subir', 'Subir') + '</div>');
  MONTAR.Esquemas = raiz => {
    if (!$('esTipo')) return;
    $('esTipo').onchange = () => { const video = v('esTipo') === 'Video'; $('esArchivoC').hidden = video; $('esLinkC').hidden = !video; };
    al(raiz, 'qesq', b => { if (confirm('¿Eliminar este esquema?')) hacer(b, () => cambio('admin_eliminar_esquema', { p_id: b.dataset.id }), ['esquemas']); });
    al(raiz, 'subir', b => {
      const titulo = v('esTitulo'), tipo = v('esTipo'), link = v('esLink'), archivo = $('esArchivo').files[0];
      if (!titulo) { alert('Falta el título.'); return; }
      if (tipo === 'Video' ? !link : !archivo) { alert(tipo === 'Video' ? 'Falta el link del video.' : 'Falta el archivo.'); return; }
      b.textContent = 'Subiendo…';
      hacer(b, async () => {
        let url = null;
        if (tipo !== 'Video') {
          const ruta = 'esquemas/' + tipo.toLowerCase() + '/' + Date.now() + '-' + archivo.name.replace(/[^a-zA-Z0-9._-]/g, '_');
          const { error } = await nube.storage.from('jugador-documentos').upload(ruta, archivo);
          if (error) throw error;
          url = nube.storage.from('jugador-documentos').getPublicUrl(ruta).data.publicUrl;
        }
        await cambio('admin_crear_esquema', { p_titulo: titulo, p_tipo: tipo, p_descripcion: v('esDesc') || null, p_archivo_url: url, p_link_externo: tipo === 'Video' ? link : null, p_fecha: v('esFecha') || null });
      }, ['esquemas']);
    });
  };
})();
