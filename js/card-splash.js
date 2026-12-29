/* v1.2 · «Splash» de marca compartido: destello de trazos rojo/azul (SVG decorativo) y activación táctil.
   Lo usan las tarjetas de soluciones (detrás de la foto) y las de unidades de negocio (detrás del icono).
   En escritorio se activa con :hover/:focus-within (CSS); en táctil, cuando la tarjeta queda visible (.is-popped). */
(() => {
  const colors = ['var(--red)', 'var(--navy)', '#6b85a6'], parts = [];
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + (i % 2 ? .12 : 0), r1 = 46 + (i % 3) * 4, r2 = r1 + 26 + (i % 4) * 9;
    parts.push(`<line pathLength="1" style="stroke:${colors[i % 3]};--i:${i % 4}" x1="${(Math.cos(a) * r1).toFixed(1)}" y1="${(Math.sin(a) * r1).toFixed(1)}" x2="${(Math.cos(a) * r2).toFixed(1)}" y2="${(Math.sin(a) * r2).toFixed(1)}"/>`);
    if (i % 2 === 0) parts.push(`<circle style="fill:${colors[(i + 1) % 3]};--i:${i % 4}" cx="${(Math.cos(a + .22) * (r2 + 6)).toFixed(1)}" cy="${(Math.sin(a + .22) * (r2 + 6)).toFixed(1)}" r="${2 + i % 3}"/>`);
  }
  const burst = `<svg class="card-burst" viewBox="-110 -110 220 220" aria-hidden="true" focusable="false">${parts.join('')}</svg>`;
  function touch(cards) {
    if (!matchMedia('(hover: none)').matches || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('is-popped', e.isIntersecting)), {threshold: 0.85});
    cards.forEach(card => io.observe(card));
  }
  window.ChancaySplash = { burst, touch };
  const units = document.querySelectorAll('.unit-card');
  units.forEach(card => { const icon = card.querySelector('.unit-icon'); if (icon) icon.insertAdjacentHTML('beforeend', burst); });
  touch(units);
})();
