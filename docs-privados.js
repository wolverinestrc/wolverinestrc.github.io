// Actas, CURP, seguros y recetas son privados: al tocar su enlace se pide uno temporal.
// Cada página define window.docCredencial() con lo que la identifica ({pwd}, {token} o {jwt}).
(function () {
  var URL_FN = 'https://xaawoqyjavqcybafirri.supabase.co/functions/v1/documento';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhhYXdvcXlqYXZxY3liYWZpcnJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU1Mzg4MjcsImV4cCI6MjEwMTExNDgyN30.TdLuimBVQIILaaW0UtZDHDSoDpDomwmL6RbG-K-GDZ0';
  var SENSIBLE = /\/storage\/v1\/object\/public\/(documentos-privados\/|jugador-documentos\/(lesiones\/|[^/]+\/(acta|curpdoc|seguro)))/;

  document.addEventListener('click', async function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || !SENSIBLE.test(a.href)) return;
    e.preventDefault();
    var ventana = window.open('about:blank', '_blank'); // antes de esperar, para que no la bloqueen
    try {
      var c = (await window.docCredencial()) || {};
      var r = await fetch(URL_FN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + (c.jwt || ANON) },
        body: JSON.stringify({ url: a.href, pwd: c.pwd, token: c.token })
      });
      var j = await r.json();
      if (!r.ok || !j.url) throw new Error(j.error);
      if (ventana) { ventana.opener = null; ventana.location = j.url; } else location.href = j.url;
    } catch (err) {
      if (ventana) ventana.close();
      alert('No se pudo abrir el documento. Vuelve a iniciar sesión e inténtalo otra vez.');
    }
  }, true);
})();
