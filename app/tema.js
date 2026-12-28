// Tema (claro / oscuro / automático) y las piezas del diseño tipo app.
(function () {
  const CLAVE = 'wolv_tema';
  const medio = matchMedia('(prefers-color-scheme: dark)');
  const elegido = () => localStorage.getItem(CLAVE) || 'auto';
  function aplicar() {
    const t = elegido();
    document.documentElement.classList.toggle('oscuro', t === 'oscuro' || (t === 'auto' && medio.matches));
    document.querySelectorAll('[data-tema]').forEach(b => b.classList.toggle('on', b.dataset.tema === t));
  }
  medio.addEventListener('change', aplicar);
  aplicar();
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-tema]');
    if (b) { localStorage.setItem(CLAVE, b.dataset.tema); aplicar(); }
  });

  // La foto de la tarjeta cambia cada vez que se abre la app.
  let foto = Number(sessionStorage.getItem('wolv_foto'));
  if (!foto) {
    foto = (Number(localStorage.getItem('wolv_foto')) || 0) % 16 + 1;
    localStorage.setItem('wolv_foto', foto); sessionStorage.setItem('wolv_foto', foto);
  }
  const svg = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const ICONOS = {
    pagos: 'M3 6h18v12H3zM3 10h18', calendario: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
    credencial: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z',
    asistencia: 'M4 4h16v16H4zM8 12l3 3 5-6', documentos: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
    tienda: 'M5 8h14l-1 13H6zM9 8a3 3 0 0 1 6 0', jugadas: 'M5 5l4 4M9 5L5 9M15 15a3 3 0 1 0 6 0a3 3 0 1 0-6 0M8 17c4 0 8-3 8-10M13 9l3-3 3 3',
    progreso: 'M4 20V10M10 20V4M16 20v-7M22 20H2', equipo: 'M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM2 21c0-7 14-7 14 0M17 11a3 3 0 0 0 0-6M22 20c0-4-2-5-4-6',
    aviso: 'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 22h4', cuentas: 'M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM2 21c0-7 14-7 14 0M19 8v6M16 11h6',
  };
  const esc = s => { const d = document.createElement('div'); d.textContent = s ?? ''; return d.innerHTML.replace(/"/g, '&quot;'); };

  window.UI = {
    // Saludo grande a la izquierda y la foto (o la W) a la derecha.
    cabeza({ saludo, titulo, foto: img, botones }) {
      return `<div class="hola"><div><small>${esc(saludo)}</small><h1>${esc(titulo)}</h1></div><div class="avatar"><img class="${img ? 'cara' : ''}" src="${esc(img || '/app/w.png')}" alt=""></div></div>` +
        (botones ? `<div class="pastillas">${botones}</div>` : '');
    },
    heroe({ etiqueta, titulo, detalle, pastilla, attr }) {
      const t = attr ? 'button type="button"' : 'div';
      return `<${t} class="heroe" ${attr || ''} style="background-image:linear-gradient(90deg,rgba(1,25,90,.95) 30%,rgba(1,25,90,.55) 65%,rgba(1,25,90,.1)),url('/app/fondos/${foto}.jpg')"><em>${esc(etiqueta)}</em><b>${esc(titulo)}</b>${detalle ? `<span>${esc(detalle)}</span>` : ''}${pastilla ? `<i>${esc(pastilla)}</i>` : ''}</${attr ? 'button' : 'div'}>`;
    },
    // Tarjeta del siguiente juego, a partir de la lista de juegos ya ordenada.
    juego(juegos, attr) {
      const hoy = new Date().toLocaleDateString('en-CA');
      const g = juegos.filter(x => !x.pospuesto && x.fecha && x.fecha >= hoy).sort((a, b) => String(a.fecha).localeCompare(b.fecha))[0];
      if (!g) return this.heroe({ etiqueta: 'PRÓXIMO JUEGO', titulo: 'Sin publicar', detalle: 'Aquí aparecerá el siguiente', attr });
      const n = Math.round((new Date(g.fecha + 'T12:00') - new Date(hoy + 'T12:00')) / 864e5);
      const dia = new Date(g.fecha + 'T12:00').toLocaleDateString('es-MX', { weekday: 'long' }).replace(/^./, c => c.toUpperCase());
      return this.heroe({ etiqueta: 'PRÓXIMO JUEGO', titulo: [dia, g.hora].filter(Boolean).join(' '), detalle: [g.partido, g.campo].filter(Boolean).join(' · '), pastilla: n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : `En ${n} días`, attr });
    },
    // [título, texto, color, icono, atributo] — si el atributo empieza con href, es un enlace.
    mosaicos(lista) {
      return `<div class="mosaicos">${lista.map(([t, s, color, ic, attr]) => {
        const a = attr.startsWith('href=');
        return `<${a ? 'a' : 'button type="button"'} class="tile" ${attr}><i style="background:${color}">${svg(ICONOS[ic])}</i><b>${t}</b><span>${esc(s)}</span></${a ? 'a' : 'button'}>`;
      }).join('')}</div>`;
    },
    apariencia() {
      const t = elegido();
      return '<h2>Apariencia</h2><div class="seg">' + [['claro', 'Claro'], ['oscuro', 'Oscuro'], ['auto', 'Automático']]
        .map(([k, n]) => `<button type="button" data-tema="${k}" class="${k === t ? 'on' : ''}">${n}</button>`).join('') + '</div>';
    },
  };
})();
