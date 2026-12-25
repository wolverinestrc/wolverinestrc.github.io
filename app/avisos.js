// Avisos en el iPhone. Usa las variables de index.html: nube, $, URL_SB, ANON.
// En el navegador (sin la app) no hace nada, salvo el botón de administración.
(function () {
  const plugin = () => window.Capacitor?.isNativePlatform?.() && window.Capacitor.isPluginAvailable('WolvAvisos')
    ? window.Capacitor.Plugins.WolvAvisos : null;
  const CLAVE = 'wolv_push';

  async function registrar() {
    const p = plugin();
    if (!p) return;
    const r = await p.activar();
    if (!r.permitido) return;
    // Apple tarda unos segundos en entregar los tokens: se reintenta.
    for (let i = 0; i < 5; i++) {
      const t = await p.estado();
      if (t.push) {
        await nube.rpc('registrar_push', { p_token: t.push, p_inicio: t.inicio || null });
        localStorage.setItem(CLAVE, t.push);
        if (t.inicio) return;
      }
      await new Promise(ok => setTimeout(ok, 3000));
    }
  }

  // nube se crea en el script que viene después: se conecta al terminar de cargar la página.
  addEventListener('load', () => {
    let listo = false;
    nube.auth.onAuthStateChange((_e, sesion) => {
      if (!sesion) { listo = false; return; }
      if (!listo) { listo = true; setTimeout(() => registrar().catch(e => console.warn('avisos', e)), 1500); }
    });
    $('bSalir').addEventListener('click', () => {
      const t = localStorage.getItem(CLAVE);
      if (t) nube.rpc('quitar_push', { p_token: t }).then(() => localStorage.removeItem(CLAVE));
    }, true);
  });

  // Administración: aviso para todos (eventos, cambios de horario).
  function mandar() {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(10,20,45,.75);display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto';
    d.innerHTML = `<form style="background:#fff;color:#14213d;border-radius:16px;padding:22px;max-width:380px;width:100%">
      <b style="display:block;font-size:19px;margin-bottom:12px">Mandar aviso a todos</b>
      <label style="display:block;font-size:13px;font-weight:700">Título<input name="t" required maxlength="60" style="display:block;width:100%;box-sizing:border-box;margin:6px 0 12px;padding:12px;font-size:16px;border:1px solid #c9d1e3;border-radius:10px"></label>
      <label style="display:block;font-size:13px;font-weight:700">Mensaje<textarea name="m" required maxlength="180" rows="3" style="display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:12px;font:16px inherit;font-family:inherit;border:1px solid #c9d1e3;border-radius:10px"></textarea></label>
      <p role="alert" style="font-size:13px;margin:10px 0 0" hidden></p>
      <button style="width:100%;margin-top:14px;padding:13px;border:0;border-radius:10px;background:#235498;color:#fff;font-family:inherit;font-size:15px;font-weight:700">Enviar</button>
      <button type="button" data-no style="width:100%;margin-top:8px;padding:12px;border:0;background:none;color:#235498;font-family:inherit;font-size:15px;font-weight:700">Cerrar</button></form>`;
    const f = d.querySelector('form'), aviso = d.querySelector('[role=alert]'), boton = f.querySelector('button');
    d.querySelector('[data-no]').onclick = () => d.remove();
    f.onsubmit = async e => {
      e.preventDefault();
      if (!confirm('El aviso le llega a todos los que tienen la app. ¿Enviar?')) return;
      boton.disabled = true; aviso.hidden = false; aviso.textContent = 'Enviando…';
      const { data: { session } } = await nube.auth.getSession();
      const r = await fetch(URL_SB + '/functions/v1/avisos', { method: 'POST',
        headers: { apikey: ANON, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ tipo: 'evento', titulo: f.t.value, mensaje: f.m.value }) }).catch(() => null);
      const j = r ? await r.json().catch(() => ({})) : {};
      aviso.textContent = j.ok ? `Enviado a ${j.enviados} teléfono(s).` : (j.error || 'No se pudo enviar.');
      boton.disabled = !!j.ok;
    };
    document.body.appendChild(d);
  }
  // Administración: marcador de mentira, solo a su propio teléfono.
  let paso = 0;
  async function probar() {
    const { data: { session } } = await nube.auth.getSession();
    const r = await fetch(URL_SB + '/functions/v1/avisos', { method: 'POST',
      headers: { apikey: ANON, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ tipo: 'prueba', paso: ++paso }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (!j.ok) alert(j.error || 'No se pudo enviar.');
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-aviso]')) mandar();
    if (e.target.closest('[data-prueba]')) probar();
  });
})();
