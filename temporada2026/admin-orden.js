// Orden del panel, igual que la app: Resumen, Jugadores, Cobranza, Tienda y Más.
// No cambia las secciones; solo las agrupa, agrega el inicio y las categorías.
(function () {
  const $id = id => document.getElementById(id);
  const fmt = n => '$' + Math.round(n).toLocaleString('es-MX');
  const MENU = [
    ['', ['resumen', 'Resumen']],
    ['', ['jugadores', 'Jugadores']],
    ['Cobranza', ['morosos', 'Atrasos'], ['pagos', 'Pagos y balance']],
    ['Tienda', ['tienda', 'Pedidos'], ['uniformes', 'Uniformes']],
    ['Más', ['coaches', 'Coaches'], ['avisos', 'Avisos'], ['rosters', 'Rosters'], ['juegos', 'Juegos'], ['bajas', 'Bajas'], ['esquemas', 'Esquemas']],
  ];

  // ── Menú ──
  const menu = document.querySelector('.tabs-row'), wrap = document.querySelector('#main .wrap');
  const resumenBtn = document.createElement('button');
  resumenBtn.className = 'tab-btn'; resumenBtn.id = 'tb-resumen'; resumenBtn.onclick = () => switchTab('resumen');
  const botones = { resumen: resumenBtn };
  menu.querySelectorAll('.tab-btn').forEach(b => { botones[b.id.slice(3)] = b; });
  menu.innerHTML = '';
  MENU.forEach(([grupo, ...items]) => {
    if (grupo) menu.insertAdjacentHTML('beforeend', `<div class="grupo">${grupo}</div>`);
    items.forEach(([clave, texto]) => { botones[clave].textContent = texto; menu.appendChild(botones[clave]); });
  });
  const logo = document.querySelector('.hdr-logo');
  logo.src = '/app/logo.png';
  document.querySelector('.hdr-title').textContent = 'Panel de administración';

  // ── Resumen ──
  const resumen = document.createElement('div');
  resumen.id = 'section-resumen';
  resumen.appendChild(document.querySelector('.stats-bar'));
  resumen.insertAdjacentHTML('beforeend', '<div id="resumen-cuerpo"></div>');
  wrap.insertBefore(resumen, $id('section-jugadores'));

  const sinDocs = r => !r.fields['Acta de Nacimiento'] || !r.fields['CURP Documento'] || !r.fields['Seguro Médico'];
  const deuda = r => getMesesVencidos()
    .filter(m => mesesAplicables(r.fields).indexOf(m) !== -1 && debeMes(r.fields, m))
    .reduce((s, m) => s + deudaRestante(r.fields, m), 0);

  function pintarResumen() {
    const atras = allRecords.filter(r => deuda(r) > 0);
    const total = atras.reduce((s, r) => s + deuda(r), 0);
    const entregar = pedidosRecords.filter(p => (p.estado_surtido || 'sin_ordenar') !== 'entregado').length;
    const fila = (accion, titulo, dato) => `<button type="button" class="fila" data-ir="${accion}"><span>${titulo}</span><b>${dato} ›</b></button>`;
    $id('resumen-cuerpo').innerHTML =
      `<div class="vencido"><strong>${fmt(total)}</strong><span>vencido sin cobrar</span></div>` +
      '<div class="columnas"><div><h3>Pendiente</h3><div class="caja">' +
      fila('morosos', 'Pagos atrasados', atras.length + ' jugadores') +
      fila('tienda', 'Pedidos por entregar', entregar) +
      fila('sindocs', 'Documentos faltantes', allRecords.filter(sinDocs).length + ' jugadores') +
      '</div></div><div><h3>Acciones</h3><div class="caja">' +
      fila('avisos', 'Publicar aviso', '') + fila('juegos', 'Juegos de la semana', '') + fila('rosters', 'Rosters', '') +
      '</div></div></div>';
    $id('resumen-cuerpo').querySelectorAll('[data-ir]').forEach(b => b.onclick = () => {
      if (b.dataset.ir !== 'sindocs') return switchTab(b.dataset.ir);
      $id('pago-filter').value = 'sindocs'; categoria = null; switchTab('jugadores'); renderTable();
    });
  }

  // ── Jugadores por categoría ──
  const CATS = ['U6 (2020-2021)', 'U8 (2018-2019)', 'U10 (2016-2017)', 'U12 Femenil (2014-2015)', 'U12 Varonil (2014-2015)', 'U14 (2012-2013)', 'U16 (2010-2011)', 'U18 (2008-2009)', 'Libre', 'Moms +30'];
  const corta = c => (c || 'Sin categoría').replace(/ \(.*\)/, '');
  const enCat = (r, c) => (r.fields['Categoría'] || '') === c || r.fields['Categoría Secundaria'] === c;
  let categoria = null; // null = lista de categorías, '*' = todos

  $id('pago-filter').insertAdjacentHTML('beforeend', '<option value="sindocs">Sin documentos</option>');
  const cats = document.createElement('div');
  cats.id = 'cats';
  document.querySelector('#section-jugadores .list-wrap').prepend(cats);

  const tablaOriginal = window.renderTable;
  window.renderTable = function () {
    tablaOriginal();
    const buscando = $id('search').value || anioFiltroSeleccionado.length || $id('pago-filter').value;
    const filas = [...$id('tbody').children];
    if ($id('pago-filter').value === 'sindocs') {
      filteredRecords.forEach((r, i) => { if (!sinDocs(r)) filas[i].style.display = 'none'; });
      filteredRecords = filteredRecords.filter(sinDocs);
      $id('empty-msg').style.display = filteredRecords.length ? 'none' : 'block';
      cats.innerHTML = '';
      return;
    }
    if (buscando) { cats.innerHTML = ''; return; }
    if (categoria === null) {
      $id('tbody').innerHTML = '';
      const todas = CATS.concat([...new Set(allRecords.map(r => r.fields['Categoría'] || ''))].filter(c => CATS.indexOf(c) === -1));
      cats.innerHTML = '<div class="caja">' + todas.map(c => [c, allRecords.filter(r => enCat(r, c)).length]).filter(x => x[1])
        .map(([c, n]) => `<button type="button" class="fila" data-cat="${c}"><span>${corta(c)}</span><b>${n} ›</b></button>`).join('') +
        `<button type="button" class="fila" data-cat="*"><span>Ver todos</span><b>${allRecords.length} ›</b></button></div>`;
    } else {
      if (categoria !== '*') {
        const lista = filteredRecords;
        lista.forEach((r, i) => { if (!enCat(r, categoria)) filas[i].style.display = 'none'; });
        filteredRecords = lista.filter(r => enCat(r, categoria));
      }
      cats.innerHTML = `<button type="button" class="atras" data-cat="">‹ Categorías · ${categoria === '*' ? 'Todos' : corta(categoria)}</button>`;
    }
    cats.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { categoria = b.dataset.cat || null; window.renderTable(); });
  };

  // ── Enganches con el panel ──
  const tabOriginal = window.switchTab;
  window.switchTab = function (tab) {
    resumen.style.display = tab === 'resumen' ? 'block' : 'none';
    resumenBtn.classList.toggle('active', tab === 'resumen');
    tabOriginal(tab);
    window.scrollTo(0, 0);
  };
  const statsOriginal = window.updateStats;
  window.updateStats = function () { statsOriginal(); pintarResumen(); };

  switchTab('resumen');
})();
