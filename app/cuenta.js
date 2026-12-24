// "Eliminar mi cuenta" (lo exige App Store). Usa las variables de index.html: nube, $, URL_SB, ANON.
window.eliminarCuenta = function () {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(10,20,45,.75);display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto';
  d.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="elT" style="background:#fff;color:#14213d;border-radius:16px;padding:22px;max-width:380px;width:100%">
    <b id="elT" style="display:block;font-size:19px;margin-bottom:10px">Eliminar mi cuenta</b>
    <p style="font-size:14px;line-height:1.5;margin:0 0 14px">Se borra tu <b>acceso</b> a la app (correo y contraseña). La ficha del jugador y el historial de pagos se quedan en la academia. No se puede deshacer.</p>
    <label style="display:block;font-size:13px;font-weight:700">Escribe ELIMINAR para confirmar
      <input autocomplete="off" autocapitalize="characters" style="display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:12px;font-size:16px;border:1px solid #c9d1e3;border-radius:10px"></label>
    <p role="alert" style="color:#b42318;font-size:13px;margin:10px 0 0" hidden></p>
    <button type="button" data-si disabled style="width:100%;margin-top:14px;padding:13px;border:0;border-radius:10px;background:#b42318;color:#fff;font:700 15px inherit;font-family:inherit;opacity:.45">Eliminar definitivamente</button>
    <button type="button" data-no style="width:100%;margin-top:8px;padding:12px;border:0;background:none;color:#235498;font-family:inherit;font-size:15px;font-weight:700">Cancelar</button>
  </div>`;
  const campo = d.querySelector('input'), si = d.querySelector('[data-si]'), error = d.querySelector('[role=alert]');
  campo.oninput = () => { si.disabled = campo.value.trim().toUpperCase() !== 'ELIMINAR'; si.style.opacity = si.disabled ? .45 : 1; };
  d.querySelector('[data-no]').onclick = () => d.remove();
  si.onclick = async () => {
    si.disabled = true; si.textContent = 'Eliminando…'; error.hidden = true;
    try {
      const { data: { session } } = await nube.auth.getSession();
      const r = await fetch(URL_SB + '/functions/v1/eliminar-cuenta', { method: 'POST', headers: { apikey: ANON, Authorization: 'Bearer ' + session.access_token } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'No se pudo eliminar la cuenta.');
      // La cuenta ya no existe: solo se limpia la sesión guardada en el teléfono.
      await nube.auth.signOut({ scope: 'local' }).catch(() => {});
      localStorage.removeItem('wolverines-app-auth');
      alert('Tu cuenta fue eliminada.');
      location.replace('/app/');
    } catch (e) {
      error.textContent = e.message; error.hidden = false;
      si.disabled = false; si.textContent = 'Eliminar definitivamente';
    }
  };
  document.body.appendChild(d);
  campo.focus();
};
document.addEventListener('click', e => { if (e.target.closest('[data-elim]')) window.eliminarCuenta(); });
