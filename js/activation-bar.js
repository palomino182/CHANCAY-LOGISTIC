/* Barra de activación comercial permanente (index.html y etica.html).
   Núcleo puro (navegador y Node/sync): contexto por sección, campañas vigentes y prioridad.
   Navegador: estabilización del contexto, intención del visitante, supresión durante el
   formulario y el menú móvil, impresiones locales (≥ 1 s) y foco de teclado nunca oculto.
   Sin red, cookies, almacenamiento ni datos personales. */
(function (root, factory) {
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  else root.ChancayActivationCore = core;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';
  const LIMITS = Object.freeze({ text: 55, title: 24, label: 24, shortLabel: 12, whatsapp: 300 });
  const LIMA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}-05:00$/;
  const text = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
  const slug = value => typeof value === 'string' && /^[a-z0-9-]{1,40}$/.test(value);
  const units = config => Object.values(config.contexts).map(item => item.unit).filter(Boolean);
  const homeAnchors = config => new Set(['inicio', ...Object.keys(config.pages['corporate-landing']?.sections || {})]);

  function validHref(config, href) {
    if (typeof href !== 'string') return false;
    if (href.startsWith('#')) return homeAnchors(config).has(href.slice(1));
    try { const url = new URL(href); return url.protocol === 'https:' && !url.username && !url.password; } catch { return false; }
  }

  /* Una campaña se publica solo si está completa, aprobada y con fechas de Perú válidas. */
  function validCampaign(config, campaign) {
    const c = campaign || {};
    const title = c.title == null || c.title === '' ? '' : c.title;
    return slug(c.id) && c.active === true && text(c.approvalReference, 200) && text(c.message, LIMITS.text) &&
      (title === '' || text(title, LIMITS.title)) && (title ? title.length + 1 : 0) + c.message.length <= LIMITS.text &&
      LIMA.test(c.startsAt || '') && LIMA.test(c.endsAt || '') && Date.parse(c.startsAt) < Date.parse(c.endsAt) &&
      c.timeZone === 'America/Lima' && Number.isFinite(c.priority) &&
      Array.isArray(c.pages) && c.pages.length > 0 && c.pages.every(page => Object.hasOwn(config.pages, page)) &&
      Array.isArray(c.sections) && c.sections.every(slug) &&
      (c.unit == null || units(config).includes(c.unit)) &&
      (c.quote == null || (typeof c.quote === 'object' && (c.quote.label == null || text(c.quote.label, LIMITS.label)) &&
        (c.quote.shortLabel == null || text(c.quote.shortLabel, LIMITS.shortLabel)) && (c.quote.href == null || validHref(config, c.quote.href)))) &&
      (c.whatsapp == null || (typeof c.whatsapp === 'object' && (c.whatsapp.label == null || text(c.whatsapp.label, LIMITS.label)) &&
        (c.whatsapp.message == null || text(c.whatsapp.message, LIMITS.whatsapp))));
  }
  const isLive = (config, campaign, now) => validCampaign(config, campaign) && Date.parse(campaign.startsAt) <= now && now < Date.parse(campaign.endsAt);

  /* Campaña aplicable: mayor prioridad; a igualdad, la que termina antes; luego el orden del archivo. */
  function campaignFor(config, page, sectionIds, now) {
    return (config.campaigns || []).map((campaign, index) => ({ campaign, index }))
      .filter(({ campaign }) => isLive(config, campaign, now) && campaign.pages.includes(page) &&
        (!campaign.sections.length || campaign.sections.some(id => sectionIds.includes(id))))
      .sort((a, b) => b.campaign.priority - a.campaign.priority || Date.parse(a.campaign.endsAt) - Date.parse(b.campaign.endsAt) || a.index - b.index)[0]?.campaign || null;
  }
  function nextBoundary(config, now) {
    const times = (config.campaigns || []).filter(c => validCampaign(config, c)).flatMap(c => [Date.parse(c.startsAt), Date.parse(c.endsAt)]).filter(t => t > now);
    return times.length ? Math.min(...times) : null;
  }
  function contextFor(config, page, { specificId = null, sectionId = null, intentUnit = null } = {}) {
    const rules = config.pages[page] || config.pages['corporate-landing'];
    const rule = rules.sections[specificId] ?? rules.sections[sectionId] ?? rules.default;
    const id = rule === 'intent' ? (units(config).includes(intentUnit) ? intentUnit : rules.default) : rule;
    return Object.hasOwn(config.contexts, id) ? id : rules.default;
  }

  /* Estado visible de la barra. `contact` = ChancayContact (mensajes y enlace oficial de WhatsApp). */
  function resolve(config, contact, { page = 'corporate-landing', home = '', specificId = null, sectionId = null, intentUnit = null, now = Date.now() } = {}) {
    const contextId = contextFor(config, page, { specificId, sectionId, intentUnit });
    const context = config.contexts[contextId];
    const campaign = campaignFor(config, page, [specificId, sectionId].filter(Boolean), now);
    const unit = campaign ? campaign.unit || null : context.unit || null;
    const rawHref = campaign?.quote?.href || config.quote.href;
    const quoteLabel = campaign?.quote?.label || config.quote.label;
    const waContext = campaign ? (campaign.whatsapp?.message ? 'campaign' : unit ? `units.${unit}` : 'general') : context.whatsapp;
    const waText = campaign?.whatsapp?.message || contact.message(waContext);
    const waUrl = contact.links.whatsapp ? contact.whatsappUrl(waText) : null;
    return Object.freeze({
      key: campaign ? `campaign:${campaign.id}` : `context:${contextId}`,
      campaignId: campaign?.id || null, contextId, unit,
      title: campaign?.title || null, message: campaign ? campaign.message : context.message,
      quoteLabel, quoteShort: campaign?.quote?.shortLabel || (quoteLabel === config.quote.label || quoteLabel.length > LIMITS.shortLabel ? config.quote.shortLabel : quoteLabel),
      quoteHref: rawHref.startsWith('#') ? `${home}${rawHref}` : rawHref, quoteExternal: !rawHref.startsWith('#'),
      waLabel: campaign?.whatsapp?.label || config.whatsappLabel, waContext, waUrl
    });
  }
  const waAria = label => label === 'WhatsApp' ? 'Escríbenos por WhatsApp (nueva pestaña)' : `${label}: WhatsApp (nueva pestaña)`;

  /* HTML estático (npm run sync): contexto por defecto de la página, sin campañas, para que nunca
     quede publicada una campaña vencida en el HTML. */
  function markup(config, contact, icons, escape, page, home) {
    const state = resolve(config, contact, { page, home, now: -Infinity });
    return `<aside class="activation-bar" data-activation-bar data-placement="activation-bar" aria-label="${escape(config.label)}"><div class="container activation-inner">` +
      `<p class="activation-message"><strong class="activation-title" data-activation-title hidden></strong><span data-activation-text>${escape(state.message)}</span></p>` +
      `<div class="activation-actions"><a class="activation-quote" data-activation-quote href="${escape(state.quoteHref)}"><span class="activation-long" data-activation-quote-label>${escape(state.quoteLabel)}</span><span class="activation-short" data-activation-quote-short>${escape(state.quoteShort)}</span></a>` +
      (state.waUrl ? `<a class="activation-wa" data-activation-whatsapp target="_blank" rel="noopener" href="${escape(state.waUrl)}" aria-label="${escape(waAria(state.waLabel))}">${icons.markup('whatsapp', 'activation-wa-icon')}<span class="activation-wa-label" data-activation-wa-label>${escape(state.waLabel)}</span></a>` : '') +
      `</div></div></aside>`;
  }
  return Object.freeze({ LIMITS, validCampaign, campaignFor, nextBoundary, contextFor, resolve, markup, waAria });
});

/* ---- Comportamiento en el navegador ---- */
(() => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const core = window.ChancayActivationCore; const config = window.CHANCAY_ACTIVATION;
  const contact = window.ChancayContact; const events = window.ChancayCommercialEvents;
  const bar = document.querySelector('[data-activation-bar]');
  if (!core || !config || !contact || !events || !bar) return;

  const page = Object.hasOwn(config.pages, document.body.dataset.pageId) ? document.body.dataset.pageId : 'corporate-landing';
  const home = page === 'corporate-landing' ? '' : 'index.html';
  const mobile = matchMedia('(max-width:767px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = selector => bar.querySelector(selector);
  const nodes = { title: $('[data-activation-title]'), text: $('[data-activation-text]'), quote: $('[data-activation-quote]'), quoteLabel: $('[data-activation-quote-label]'), quoteShort: $('[data-activation-quote-short]'), wa: $('[data-activation-whatsapp]'), waLabel: $('[data-activation-wa-label]') };
  const header = document.querySelector('.header');
  const STABLE_MS = 400, IMPRESSION_MS = 1000, FADE_MS = 140;
  let location = { specificId: null, sectionId: null }, intentUnit = null, state = null;
  let pendingKey = null, pendingTimer = 0, impressionTimer = 0, boundaryTimer = 0, fadeTimer = 0;
  const impressions = new Set(); const suppressedBy = new Set();

  /* Ubicación: la sección que cruza una línea al 40 % de la ventana. En móvil también la tarjeta
     de unidad, pero solo si es la única en esa línea (cuadrícula de una columna); si una fila
     mostrara varios servicios no habría un contexto claro (intención explícita o mensaje general).
     En escritorio y tablet, las unidades solo cambian el mensaje por interacción intencional. */
  const scopes = [...document.querySelectorAll('main section[id], main article[id]')];
  function locate() {
    const line = innerHeight * 0.4; let sectionId = null; const cards = [];
    for (const el of scopes) {
      const rect = el.getBoundingClientRect(); if (rect.top > line || rect.bottom <= line || !rect.height) continue;
      if (el.tagName === 'SECTION') sectionId = el.id; else cards.push(el.id);
    }
    return { specificId: mobile.matches && cards.length === 1 ? cards[0] : null, sectionId };
  }

  function visible() { return !suppressedBy.size && document.visibilityState === 'visible'; }
  function refs(extra = {}) {
    return { placement: 'activation-bar', campaignId: state.campaignId, activationContext: state.contextId, sectionId: location.specificId || location.sectionId, unitId: state.unit, ...extra };
  }
  function scheduleImpression() {
    clearTimeout(impressionTimer);
    if (!state || impressions.has(state.key) || !visible()) return;
    const key = state.key;
    impressionTimer = setTimeout(() => {
      if (!state || state.key !== key || !visible() || impressions.has(key)) return;
      impressions.add(key); events.emit('activation_bar_impression', refs());
    }, IMPRESSION_MS);
  }

  function paint(next) {
    nodes.title.hidden = !next.title; nodes.title.textContent = next.title || '';
    nodes.text.textContent = next.message;
    nodes.quote.href = next.quoteHref; nodes.quoteLabel.textContent = next.quoteLabel; nodes.quoteShort.textContent = next.quoteShort;
    if (next.quoteExternal) { nodes.quote.target = '_blank'; nodes.quote.rel = 'noopener'; } else { nodes.quote.removeAttribute('target'); nodes.quote.removeAttribute('rel'); }
    if (nodes.wa) {
      nodes.wa.hidden = !next.waUrl; if (next.waUrl) nodes.wa.href = next.waUrl;
      nodes.waLabel.textContent = next.waLabel; nodes.wa.setAttribute('aria-label', core.waAria(next.waLabel));
    }
    bar.dataset.campaign = next.campaignId || ''; bar.dataset.context = next.contextId;
  }
  function render(immediate = false) {
    clearTimeout(boundaryTimer);
    const now = Date.now();
    const next = core.resolve(config, contact, { page, home, ...location, intentUnit, now });
    const boundary = core.nextBoundary(config, now);
    if (boundary) boundaryTimer = setTimeout(() => render(), Math.min(2147483647, boundary - now + 10));
    const changed = !state || next.key !== state.key || next.quoteHref !== state.quoteHref || next.waUrl !== state.waUrl;
    const contentChanged = !state || next.message !== state.message || next.title !== state.title;
    const previousKey = state?.key; state = next;
    if (!changed) return;
    clearTimeout(fadeTimer); bar.classList.remove('is-changing');
    if (immediate || !contentChanged || reduced.matches || !previousKey) paint(next);
    else { bar.classList.add('is-changing'); fadeTimer = setTimeout(() => { paint(state); bar.classList.remove('is-changing'); }, FADE_MS); }
    if (next.key !== previousKey) scheduleImpression();
  }

  /* Estabilización: el contexto cambia solo tras 400 ms sin cambios de ubicación. */
  function onScroll() {
    const next = locate(); const key = `${next.specificId}|${next.sectionId}`;
    if (key === `${location.specificId}|${location.sectionId}`) { pendingKey = null; clearTimeout(pendingTimer); return; }
    if (key === pendingKey) return;
    pendingKey = key; clearTimeout(pendingTimer);
    pendingTimer = setTimeout(() => { pendingKey = null; location = locate(); render(); }, STABLE_MS);
  }
  let frame = 0;
  addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; onScroll(); }); }, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  mobile.addEventListener('change', () => { location = locate(); render(true); });

  /* Intención explícita (no se usa el paso del cursor): detalle de una unidad, botones de una
     unidad o elección en el selector, leídos del bus local de eventos. */
  document.addEventListener('chancay:commercial', event => {
    const detail = event.detail; if (!detail || detail.placement === 'activation-bar') return;
    let unit = null;
    if (['service_interest', 'quote_clicked', 'whatsapp_clicked'].includes(detail.eventName) && detail.unitId) unit = detail.unitId;
    else if (['service_selected', 'storage_mode_selected'].includes(detail.eventName) && detail.businessUnitId) unit = Object.values(config.contexts).find(item => item.businessUnitId === detail.businessUnitId)?.unit || null;
    if (unit && unit !== intentUnit && config.contexts[unit]) { intentUnit = unit; render(); }
  });

  /* Conversión: precarga el servicio del contexto (solo en la página con formulario). */
  nodes.quote.addEventListener('click', () => {
    render(true);
    const form = document.querySelector('#quote-form');
    if (form && state.unit && !state.quoteExternal) {
      const unit = window.CHANCAY_SERVICES?.businessUnits.find(item => item.id === state.unit);
      const field = form.querySelector('#service');
      if (unit && field) { field.value = unit.quoteFormValue; field.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    events.emit('quote_clicked', refs(), 'quote');
  });
  nodes.wa?.addEventListener('click', () => { render(true); events.emit('whatsapp_clicked', refs({ messageContext: state.waContext }), 'whatsapp'); });

  /* Móvil: se retira mientras se completa el formulario o el menú está abierto. */
  function suppress(reason, on) {
    const before = suppressedBy.size;
    if (on && mobile.matches) suppressedBy.add(reason); else suppressedBy.delete(reason);
    bar.classList.toggle('is-suppressed', suppressedBy.size > 0);
    if (before && !suppressedBy.size) scheduleImpression(); else if (suppressedBy.size) clearTimeout(impressionTimer);
  }
  const fields = 'input, select, textarea';
  const form = document.querySelector('#quote-form');
  if (form) {
    form.addEventListener('focusin', event => { if (event.target.matches(fields)) suppress('form', true); });
    form.addEventListener('focusout', () => setTimeout(() => { if (!form.contains(document.activeElement) || !document.activeElement.matches(fields)) suppress('form', false); }, 0));
  }
  const toggle = document.querySelector('.menu-toggle');
  if (toggle) new MutationObserver(() => suppress('menu', toggle.getAttribute('aria-expanded') === 'true')).observe(toggle, { attributes: true, attributeFilter: ['aria-expanded'] });
  mobile.addEventListener('change', () => { if (!mobile.matches) { suppressedBy.clear(); bar.classList.remove('is-suppressed'); scheduleImpression(); } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { render(); scheduleImpression(); } else clearTimeout(impressionTimer); });

  /* WCAG 2.4.11: el elemento con foco nunca queda debajo de las franjas persistentes.
     Con puntero pulsado no se desplaza: el elemento ya es visible y moverlo entre
     pointerdown y pointerup haría que el clic se perdiera (p. ej. la casilla de consentimiento). */
  let pointerDown = false;
  document.addEventListener('pointerdown', () => { pointerDown = true; }, true);
  ['pointerup', 'pointercancel'].forEach(type => document.addEventListener(type, () => { pointerDown = false; }, true));
  document.addEventListener('focusin', event => {
    if (pointerDown) return;
    const el = event.target; if (!(el instanceof Element) || el.closest('.header, [data-activation-bar]')) return;
    const rect = el.getBoundingClientRect(); if (!rect.height) return;
    const top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    const bottom = mobile.matches && !suppressedBy.size ? bar.getBoundingClientRect().top : innerHeight;
    if (rect.height > bottom - top) return;
    if (rect.top < top) scrollBy({ top: rect.top - top - 12, behavior: 'instant' });
    else if (rect.bottom > bottom) scrollBy({ top: rect.bottom - bottom + 12, behavior: 'instant' });
  });

  location = locate(); render(true);
  window.ChancayActivation = Object.freeze({
    isLive: id => Boolean(id) && state?.campaignId === id && core.validCampaign(config, config.campaigns.find(c => c.id === id)),
    contexts: () => Object.keys(config.contexts),
    state: () => state
  });
})();
