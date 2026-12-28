// Arma la tienda con el diseño de la app: encabezado, filtros y barra inferior.
(function () {
  const svg = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const productos = document.getElementById('products');
  const cuenta = document.getElementById('cart-count');

  productos.insertAdjacentHTML('beforebegin', '<div class="hola"><div><small>Wolverines</small><h1>Tienda</h1></div><div class="avatar"><img src="/app/w.png" alt=""></div></div><div class="filtros"></div>');
  const tarjetas = [...productos.children];
  const cat = t => t.querySelector('.product-cat').textContent.trim();
  const filtros = document.querySelector('.filtros');
  filtros.innerHTML = ['todo', ...new Set(tarjetas.map(cat))]
    .map((c, i) => `<button type="button" data-cat="${c}" class="${i ? '' : 'on'}">${c.charAt(0).toUpperCase() + c.slice(1)}</button>`).join('');
  filtros.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    filtros.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    tarjetas.forEach(t => t.hidden = b.dataset.cat !== 'todo' && cat(t) !== b.dataset.cat);
    scrollTo(0, 0);
  };

  document.body.insertAdjacentHTML('beforeend', `<nav class="barra-app"><a href="/app/">${svg('M3 11l9-8 9 8M5 10v10h14V10')}Inicio</a><button type="button" class="centro"><i>${svg('M5 8h14l-1 13H6zM9 8a3 3 0 0 1 6 0')}</i>Carrito</button><span></span></nav>`);
  const carrito = document.querySelector('.barra-app .centro');
  carrito.appendChild(cuenta); // el contador del carrito se muda a la barra
  carrito.onclick = () => toggleCart();
})();
