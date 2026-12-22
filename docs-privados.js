// Actas, CURP, seguros y recetas son privados: al tocar su enlace se pide uno temporal.
// Cada página define window.docCredencial() con lo que la identifica ({pwd}, {token} o {jwt}).
(function () {
  var URL_FN = 'https://xaawoqyjavqcybafirri.supabase.co/functions/v1/documento';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhhYXdvcXlqYXZxY3liYWZpcnJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU1Mzg4MjcsImV4cCI6MjEwMTExNDgyN30.TdLuimBVQIILaaW0UtZDHDSoDpDomwmL6RbG-K-GDZ0';
  var SENSIBLE = /\/storage\/v1\/object\/public\/(documentos-privados\/|jugador-documentos\/(lesiones\/|[^/]+\/(acta|curpdoc|seguro)))/;

  function visor(url) {
    var caja = document.createElement('div');
    caja.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#01195a;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top)';
    var cerrar = document.createElement('button');
    cerrar.textContent = '✕ Cerrar documento';
    cerrar.style.cssText = 'padding:14px;border:0;background:#01195a;color:#fff;font-size:16px;font-weight:700';
    cerrar.onclick = function () { caja.remove(); };
    var marco = document.createElement('iframe');
    marco.src = url;
    marco.style.cssText = 'flex:1;border:0;width:100%;background:#fff';
    caja.appendChild(cerrar); caja.appendChild(marco); document.body.appendChild(caja);
  }

  document.addEventListener('click', async function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || !SENSIBLE.test(a.href)) return;
    e.preventDefault();
    var enApp = !!window.Capacitor; // en la app no hay pestañas: se muestra encima con botón para cerrar
    var ventana = enApp ? null : window.open('about:blank', '_blank'); // antes de esperar, para que no la bloqueen
    try {
      var c = (await window.docCredencial()) || {};
      var r = await fetch(URL_FN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + (c.jwt || ANON) },
        body: JSON.stringify({ url: a.href, pwd: c.pwd, token: c.token })
      });
      var j = await r.json();
      if (!r.ok || !j.url) throw new Error(j.error);
      if (enApp) visor(j.url); else if (ventana) { ventana.opener = null; ventana.location = j.url; } else location.href = j.url;
    } catch (err) {
      if (ventana) ventana.close();
      alert('No se pudo abrir el documento. Vuelve a iniciar sesión e inténtalo otra vez.');
    }
  }, true);
})();
