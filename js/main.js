/* Interacciones del navegador, compartidas por index.html y etica.html.
   Sin persistencia ni envío por red. */
(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const contact = window.ChancayContact;
  const events = window.ChancayCommercialEvents;

  /* Canales oficiales desde js/config.js (el HTML estático ya los trae vía npm run sync). */
  function initCorporate() {
    document.querySelectorAll('[data-contact-channels]').forEach(node => { node.innerHTML = contact.channelsHtml(); });
    document.querySelectorAll('[data-social-links]').forEach(node => { node.innerHTML = contact.socialHtml(node.dataset.socialLinks); });
    document.querySelectorAll('[data-company-text]').forEach(node => { node.textContent = contact.texts[node.dataset.companyText]; });
    document.querySelectorAll('[data-company-link]').forEach(node => {
      if (node.dataset.channelId || node.dataset.siteId) return; // enlaces con canal o sede concretos ya resueltos
      const key = node.dataset.companyLink;
      let href = contact.links[key];
      if (key === 'whatsapp' && href) href = contact.whatsappUrl(contact.message(node.dataset.waContext || 'general', node.dataset.waSite ? { site: node.dataset.waSite } : {}));
      if (!href) { node.hidden = true; node.removeAttribute('href'); return; }
      node.hidden = false; node.href = href;
      if (node.dataset.companyLabel) node.textContent = contact.texts[node.dataset.companyLabel];
    });
    document.querySelectorAll('[data-official-path]').forEach(node => { node.href = new URL(node.dataset.officialPath, window.CHANCAY_CONFIG.company.website).href; });
  }

  /* Analítica local por delegación. Los componentes con lógica propia (soluciones integradas,
     selector, barra comercial de js/activation-bar.js) emiten sus eventos y no usan estos atributos, por lo que no hay duplicados. */
  function placementOf(node) {
    const explicit = node.closest('[data-placement]')?.dataset.placement;
    if (explicit) return explicit;
    if (node.closest('.header')) return 'header';
    if (node.closest('footer')) return 'footer';
    return node.closest('section[id]')?.id || 'page';
  }
  function initAnalytics() {
    document.addEventListener('click', event => {
      const link = event.target.closest('a'); if (!link || link.getAttribute('aria-disabled') === 'true') return;
      const placement = placementOf(link);
      const key = link.dataset.companyLink;
      if (key === 'whatsapp') events.emit('whatsapp_clicked', { placement, messageContext: link.dataset.waContext || 'general', unitId: link.dataset.unit, siteId: link.dataset.siteId }, 'whatsapp');
      else if (key === 'phone' || key === 'email') events.emit('contact_channel_clicked', { placement }, key);
      else if (link.dataset.companySocial) events.emit('contact_channel_clicked', { placement: link.closest('nav.is-open') ? 'mobile-menu' : placement, socialNetwork: link.dataset.companySocial }, 'social');
      else if (link.matches('[data-quote-cta], [data-site-inquiry]')) events.emit('quote_clicked', { placement, unitId: link.dataset.unit, siteId: link.dataset.siteInquiry }, 'quote');
      else if (link.dataset.documentId || link.dataset.certificationId) events.emit('document_opened', { placement, documentId: link.dataset.documentId, certificationId: link.dataset.certificationId });
      else if (link.dataset.ethicsChannel) events.emit('ethics_channel_clicked', { placement });
    });
    document.querySelectorAll('[data-unit-card]').forEach(card => {
      card.querySelector('details')?.addEventListener('toggle', event => { if (event.target.open) events.emit('service_interest', { unitId: card.dataset.unitCard, placement: 'soluciones' }); });
    });
  }

  function initNavigation() {
    const toggle = $('.menu-toggle'); const nav = $('#navigation');
    const close = () => { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); };
    toggle.addEventListener('click', () => { const open = toggle.getAttribute('aria-expanded') !== 'true'; toggle.setAttribute('aria-expanded', String(open)); nav.classList.toggle('is-open', open); });
    nav.addEventListener('click', (event) => { if (event.target.closest('a')) close(); });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && nav.classList.contains('is-open')) { close(); toggle.focus(); } });
    document.addEventListener('click', (event) => { if (!event.target.closest('.header')) close(); });
    matchMedia('(min-width:1100px)').addEventListener('change', close);
  }
  function initQuoteForm() {
    const form = $('#quote-form'); const status = $('#form-status'); let attempted = false;
    if (!form) return; // páginas sin formulario (etica.html)
    const fields = [...form.querySelectorAll('[required]')];
    function validate(field) {
      let error = '';
      if (field.type === 'checkbox' ? !field.checked : !field.value.trim()) error = field.type === 'checkbox' ? 'Debes aceptar el tratamiento de datos para enviar tu solicitud.' : 'Completa este campo.';
      else if (field.type === 'email' && !field.validity.valid) error = 'Ingresa un correo válido, por ejemplo nombre@empresa.com.';
      else if (field.type === 'tel' && (!/^[+\d\s().-]+$/.test(field.value) || field.value.replace(/\D/g, '').length < 7 || field.value.replace(/\D/g, '').length > 15)) error = 'Ingresa un teléfono válido de 7 a 15 dígitos.';
      field.setAttribute('aria-invalid', String(Boolean(error))); $(`#${field.id}-error`).textContent = error; return !error;
    }
    document.querySelectorAll('[data-service]').forEach(link => link.addEventListener('click', () => { $('#service').value = link.dataset.service; if (attempted) validate($('#service')); status.hidden = true; }));
    fields.forEach(field => { for (const type of ['input', 'change']) field.addEventListener(type, () => { if (attempted) validate(field); status.hidden = true; }); });
    form.addEventListener('submit', (event) => {
      event.preventDefault(); attempted = true; status.hidden = true;
      const results = fields.map(validate); if (results.includes(false)) { fields[results.indexOf(false)].focus(); return; }
      /* Solo identificadores de catálogo: ningún valor escrito por la persona. */
      const unit = window.CHANCAY_SERVICES.businessUnits.find(item => item.quoteFormValue === $('#service').value);
      events.emit('quote_submitted', { placement: 'contacto', unitId: unit?.id, solutionId: $('#solution-id').value || null, serviceId: $('#commercial-service-id').value || null, siteId: $('#inquiry-site').value || null }, 'quote');
      /* Sin servidor: la solicitud se redacta aquí y la persona la envía desde su propio correo o
         WhatsApp a los canales comerciales confirmados. Este sitio no transmite ni guarda los datos. */
      const value = id => $(id)?.value.trim() || '';
      const text = node => (node && !node.closest('[hidden]') ? node.textContent.trim() : '');
      const lines = [
        'Solicitud de asesoría comercial', '',
        `Nombre: ${value('#name')}`, `Empresa: ${value('#company')}`, `Correo: ${value('#email')}`, `Teléfono: ${value('#phone')}`,
        `Servicio de interés: ${value('#service')}`,
        ...[['Solución', value('#quote-solution') && $('#quote-solution').selectedOptions[0]?.textContent.trim()], ['Consulta', text($('#commercial-inquiry-label'))], ['Sede', text($('#site-inquiry-label'))]]
          .filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
        ...(value('#message') ? ['', value('#message')] : [])
      ];
      const body = lines.join('\n');
      const contact = window.ChancayContact;
      const options = [];
      if (contact?.email) options.push(['Enviar por correo', `mailto:${contact.email.address}?subject=${encodeURIComponent('Solicitud de asesoría comercial – ' + value('#company'))}&body=${encodeURIComponent(body)}`, false]);
      if (contact?.whatsapp) options.push(['Enviar por WhatsApp', contact.whatsappUrl(body), true]);
      status.replaceChildren();
      const lead = document.createElement('p'); lead.className = 'form-status-title';
      lead.textContent = options.length ? 'Tu solicitud está lista. Elige cómo enviarla al equipo comercial:' : 'Tu solicitud está lista, pero no hay un canal disponible. Escríbenos por los canales de contacto.';
      const actions = document.createElement('div'); actions.className = 'form-status-actions';
      for (const [label, href, external] of options) { const a = document.createElement('a'); a.className = 'button' + (external ? ' button-whatsapp' : ''); a.href = href; a.textContent = label; if (external) { a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', label + ' (nueva pestaña)'); } actions.append(a); }
      const note = document.createElement('p'); note.className = 'form-status-note'; note.textContent = 'Se abrirá tu aplicación con el mensaje redactado para que lo revises antes de enviarlo. Este sitio no guarda tus datos.';
      status.append(lead, actions, note);
      status.hidden = false; status.focus(); form.reset(); attempted = false; fields.forEach(field => field.removeAttribute('aria-invalid'));
    });
  }
  /* La barra comercial ya funciona desde el HTML estático (mensaje general y enlaces).
     Su comportamiento dinámico (contexto, campañas, analítica) se carga tras el evento load para no
     competir con la portada en la ruta crítica. */
  function loadActivationBar() {
    const add = src => new Promise((resolve, reject) => { const s = document.createElement('script'); s.src = src; s.onload = resolve; s.onerror = reject; document.body.append(s); });
    const start = () => (window.CHANCAY_ACTIVATION ? Promise.resolve() : add('js/promotions-data.js')).then(() => add('js/activation-bar.js')).catch(() => {});
    if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
  }
  $('#year').textContent = new Intl.DateTimeFormat('es-PE', { year: 'numeric', timeZone: 'America/Lima' }).format(new Date());
  initCorporate(); initAnalytics(); initNavigation(); initQuoteForm(); if (document.querySelector('[data-activation-bar]')) loadActivationBar();
})();
