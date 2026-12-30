/* Página del recorrido virtual: selector de instalaciones (naves, áreas a la intemperie…), ficha
   referencial, controles del visor e integración comercial. El selector y las fichas funcionan aunque
   el visor 3D no cargue. El visor (Three.js + modelo) se descarga después del evento load, desde rutas locales. */
(() => {
  'use strict';
  const root = document.querySelector('[data-virtual-tour]'); if (!root) return;
  const site = window.CHANCAY_TOUR_SITES?.[root.dataset.virtualTour]; if (!site) return;
  const $ = selector => root.querySelector(selector);
  const contact = window.ChancayContact; const events = window.ChancayCommercialEvents;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = $('[data-tour-stage]'), status = $('[data-tour-status]'), list = $('[data-tour-items]'), sheet = $('[data-tour-sheet]');
  const controls = $('[data-tour-controls]'), progress = $('[data-tour-progress]'), live = $('[data-tour-live]');
  const btn = name => controls.querySelector(`[data-action="${name}"]`);
  const items = site.infrastructure, find = id => items.find(item => item.id === id) || null;
  /* Solo atributos validados: un valor null queda pendiente y no se muestra. */
  const rows = item => (item.sheet || []).filter(([, value]) => value != null && value !== '');
  let viewer = null, current = null;

  /* ---- Selector y ficha (sin dependencia del visor) ---- */
  const el = (tag, cls, text) => { const node = document.createElement(tag); if (cls) node.className = cls; if (text != null) node.textContent = text; return node; };
  for (const item of items) {
    const button = el('button', 'tour-item'); button.type = 'button'; button.dataset.item = item.id; button.dataset.type = item.type; button.setAttribute('aria-pressed', 'false');
    button.append(el('span', 'tour-item-name', item.name), el('span', 'tour-item-meta', item.meta || rows(item)[0]?.[1] || ''));
    list.append(el('li')); list.lastChild.append(button);
  }
  function renderSheet(id) {
    const item = find(id);
    sheet.hidden = false; sheet.replaceChildren();
    if (!item) {
      sheet.append(el('p', 'eyebrow', site.name), el('h2', 'tour-sheet-title', 'Selecciona una instalación'), el('p', 'tour-sheet-summary', 'Elige una instalación en el listado o directamente en el modelo para ver su ficha referencial.'));
      return;
    }
    sheet.dataset.type = item.type;
    sheet.append(el('p', 'eyebrow', item.eyebrow || 'Ficha técnica referencial'), el('h2', 'tour-sheet-title', item.title || item.name), el('p', 'tour-sheet-summary', item.summary));
    const valid = rows(item);
    if (valid.length) { const dl = el('dl', 'tour-sheet-data'); for (const [term, value] of valid) { const row = el('div'); row.append(el('dt', null, term), el('dd', null, value)); dl.append(row); } sheet.append(dl); }
    if (item.detail) sheet.append(el('p', 'tour-sheet-detail', item.detail));
    sheet.append(el('p', 'tour-sheet-note', valid.length ? site.sheetNote : 'Características sujetas a validación comercial y operativa.'));
    const back = el('button', 'tour-sheet-back', 'Volver a la vista general'); back.type = 'button'; back.dataset.action = 'home'; sheet.append(back);
  }
  function updateCommercial(id) {
    const item = find(id);
    const context = item ? item.whatsapp || 'tourArea' : 'tour';
    const text = contact?.message(context, { site: site.name, area: item?.name });
    const href = text && contact?.whatsappUrl(text);
    root.querySelectorAll('[data-tour-whatsapp]').forEach(link => { if (href) { link.href = href; link.hidden = false; } link.dataset.waContext = context; });
    const quote = root.querySelector('[data-tour-cta="quote"]');
    if (quote) quote.href = site.form.quote.replace('consulta=recorrido', `consulta=${item?.quoteReason || 'recorrido'}`);
  }
  function reflect(id) {
    current = id;
    for (const button of list.querySelectorAll('[data-item]')) button.setAttribute('aria-pressed', String(button.dataset.item === id));
    renderSheet(id); updateCommercial(id);
    const item = find(id);
    live.textContent = item ? `${item.name}: seleccionada.` : 'Vista general.';
  }
  function choose(id) {
    if (viewer) { viewer.stopTour(); viewer.select(id, true); } else reflect(id);
    setView(null);
  }
  list.addEventListener('click', event => { const button = event.target.closest('[data-item]'); if (!button) return; choose(button.getAttribute('aria-pressed') === 'true' ? null : button.dataset.item); });
  sheet.addEventListener('click', event => { if (event.target.closest('[data-action="home"]')) { if (viewer) viewer.home(); else reflect(null); stage.querySelector('canvas')?.focus({ preventScroll: true }); } });
  reflect(null);

  /* ---- Controles ---- */
  const pressed = (name, value) => btn(name)?.setAttribute('aria-pressed', String(Boolean(value)));
  function setView(view) { pressed('home', view === 'home'); pressed('plan', view === 'plan'); }
  function setTourUi(state) {
    const tour = btn('tour'); tour.setAttribute('aria-pressed', String(state.active)); tour.querySelector('span').textContent = state.active ? 'Detener recorrido' : 'Iniciar recorrido';
    progress.getAnimations?.().forEach(a => a.cancel());
    progress.hidden = !state.active || calm; // sin barra animada con movimiento reducido
    if (state.active) {
      live.textContent = `Recorrido: ${find(state.itemId)?.name || 'vista general'} (${state.index + 1} de ${state.total}).`;
      if (!calm && progress.animate) progress.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: state.ms, easing: 'linear', fill: 'forwards' });
    }
  }
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-action]'); if (!button || !viewer) return;
    const action = button.dataset.action;
    if (action === 'tour') { if (viewer.touring) viewer.stopTour(); else viewer.startTour(); }
    else if (action === 'home') viewer.home();
    else if (action === 'plan') viewer.plan();
    else if (action === 'roofs') pressed('roofs', viewer.setRoofs(!viewer.roofs));
    else if (action === 'spin') { viewer.stopTour(); pressed('spin', viewer.setSpin(!viewer.spinning)); }
    else if (action === 'reset') { viewer.setSpin(false); pressed('spin', false); pressed('roofs', viewer.setRoofs(false)); viewer.home(); }
  });
  if (calm) btn('spin').hidden = true;
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && viewer && (viewer.touring || viewer.selected)) { viewer.stopTour(); viewer.home(); } });

  /* ---- Carga diferida del visor ---- */
  const showStatus = (message, retry) => {
    status.hidden = false; stage.classList.remove('is-ready');
    status.replaceChildren(el('p', null, message));
    if (retry) { const again = el('button', 'button', 'Reintentar'); again.type = 'button'; again.addEventListener('click', start, { once: true }); status.append(again); }
  };
  const script = src => new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script'); s.src = src; s.async = false; s.onload = resolve; s.onerror = () => { s.remove(); reject(new Error(src)); }; document.head.append(s);
  });
  function fail(error) {
    console.warn('No se pudo abrir el visor 3D:', error?.message || error);
    viewer?.dispose(); viewer = null; stage.querySelector('canvas')?.remove(); controls.hidden = true; progress.hidden = true;
    showStatus('No pudimos abrir el visor 3D en este momento. Puedes revisar las instalaciones y sus fichas en el listado.', true);
  }
  async function start() {
    if (viewer) return;
    if (!window.ChancayVirtualTour?.supportsWebGL()) { controls.hidden = true; showStatus('Tu navegador o dispositivo no permite mostrar el modelo 3D. Puedes revisar las instalaciones y sus fichas en el listado.'); return; }
    showStatus('Cargando el modelo 3D…');
    try {
      const [model] = await Promise.all([
        fetch(site.model, { credentials: 'same-origin' }).then(r => { if (!r.ok) throw new Error(`modelo ${r.status}`); return r.json(); }),
        script('assets/vendor/three/three.min.js').then(() => script('assets/vendor/three/OrbitControls.js'))
      ]);
      if (!window.THREE?.OrbitControls) throw new Error('three');
      viewer = await window.ChancayVirtualTour.create({
        THREE: window.THREE, host: stage, labelsLayer: $('[data-tour-labels]'), model, site, reducedMotion: calm,
        onSelect: id => { reflect(id); if (id) setView(null); },
        onTour: setTourUi,
        onView: view => { if (view === 'spin-off') pressed('spin', false); else setView(view); },
        onError: fail
      });
      status.hidden = true; stage.classList.add('is-ready'); controls.hidden = false; setView('home');
      if (current) viewer.select(current, true);
    } catch (error) { fail(error); }
  }
  if (document.readyState === 'complete') start(); else addEventListener('load', () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 200)), { once: true });
  addEventListener('pagehide', () => { viewer?.dispose(); viewer = null; });

  /* ---- Analítica local (sin datos personales, sin envío por red) ---- */
  root.addEventListener('click', event => {
    const link = event.target.closest('a[data-tour-cta]'); if (!link || !events) return;
    if (link.dataset.tourCta === 'whatsapp') { event.stopPropagation(); events.emit('whatsapp_clicked', { placement: 'virtual-tour', messageContext: link.dataset.waContext, siteId: site.siteId }, 'whatsapp'); }
    else events.emit('quote_clicked', { placement: 'virtual-tour', siteId: site.siteId }, 'quote');
  });
})();
