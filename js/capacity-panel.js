/* v1.2 · Animación del panel de capacidad: línea de suelo, contenedores que se apilan y conteo de cifras.
   Sin JS o con movimiento reducido, las cifras finales ya están en el HTML y no se anima nada. */
(() => {
  const panel = document.querySelector('.capacity-panel');
  if (!panel || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const values = [...panel.querySelectorAll('[data-count]')];
  const format = n => n.toLocaleString('es-PE').replace(/,/g, '.');
  const paint = (el, n) => { el.textContent = el.dataset.prefix + format(n) + el.dataset.suffix; };
  values.forEach(el => paint(el, 0));
  panel.classList.add('is-animated');
  const run = () => {
    panel.classList.add('is-visible');
    const start = performance.now() + 900, duration = 1800;
    const tick = now => {
      const p = Math.min(1, Math.max(0, (now - start) / duration)), eased = 1 - Math.pow(1 - p, 3);
      values.forEach(el => paint(el, Math.round(Number(el.dataset.count) * eased)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const observer = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { observer.disconnect(); run(); } }, { threshold: 0.35 });
  observer.observe(panel);
})();
