/* v1.2 · Fondo rotativo del hero. La primera foto es la de siempre (LCP); las demás se descargan tras la carga.
   Cambia cada 7 s; se detiene con el botón de pausa, al pasar el cursor por el hero, con la pestaña oculta
   y, si el usuario prefiere movimiento reducido, no avanza solo. */
(() => {
  const box = document.querySelector('[data-hero-slides]'), controls = document.querySelector('[data-hero-controls]');
  if (!box || !controls) return;
  const slides = [...box.querySelectorAll('.hero-slide')];
  if (slides.length < 2) return;
  const hero = box.closest('.hero'), pause = controls.querySelector('.hero-pause'), dots = controls.querySelector('.hero-dots');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0, timer = null, paused = reduced, hovering = false;
  const buttons = slides.map((slide, i) => {
    const b = document.createElement('button'); b.type = 'button';
    b.setAttribute('aria-label', `Foto ${i + 1} de ${slides.length}: ${slide.dataset.label}`);
    b.addEventListener('click', () => { show(i); restart(); });
    dots.append(b); return b;
  });
  function load(slide) { if (slide.dataset.src) { slide.src = slide.dataset.src; slide.removeAttribute('data-src'); } }
  function show(i) {
    index = (i + slides.length) % slides.length; load(slides[index]); load(slides[(index + 1) % slides.length]);
    slides.forEach((s, n) => { const on = n === index; s.classList.toggle('is-active', on); s.setAttribute('aria-hidden', String(!on)); });
    buttons.forEach((b, n) => b.setAttribute('aria-current', String(n === index)));
  }
  function stop() { clearInterval(timer); timer = null; }
  function restart() { stop(); if (!paused && !hovering && !document.hidden) timer = setInterval(() => show(index + 1), 7000); }
  function setPaused(value) { paused = value; pause.setAttribute('aria-pressed', String(paused)); pause.setAttribute('aria-label', paused ? 'Reanudar fotos de fondo' : 'Pausar fotos de fondo'); restart(); }
  pause.addEventListener('click', () => setPaused(!paused));
  hero.addEventListener('mouseenter', () => { hovering = true; stop(); });
  hero.addEventListener('mouseleave', () => { hovering = false; restart(); });
  document.addEventListener('visibilitychange', restart);
  controls.hidden = false; show(0); setPaused(paused);
  const preload = () => slides.slice(1).forEach(load);
  if (document.readyState === 'complete') setTimeout(preload, 1500); else addEventListener('load', () => setTimeout(preload, 1500), { once: true });
})();
