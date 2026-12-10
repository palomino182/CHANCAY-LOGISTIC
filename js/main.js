/* Draft 01.1: browser-only interactions. No persistence or network submission. */
(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  function initCorporate() {
    const company = window.CHANCAY_CONFIG.company;
    const values = { name: company.name, ruc: company.ruc, email: company.email, phone: company.phone.display };
    const links = { phone: 'tel:' + company.phone.e164, email: 'mailto:' + company.email, website: company.website, whatsapp: 'https://wa.me/' + company.phone.e164.replace(/\D/g, '') };
    document.querySelectorAll('[data-company-text]').forEach(node => { node.textContent = values[node.dataset.companyText]; });
    document.querySelectorAll('[data-company-link]').forEach(node => {
      const key = node.dataset.companyLink;
      if (key === 'whatsapp' && !company.whatsapp.confirmed) { node.hidden = true; node.removeAttribute('href'); return; }
      node.hidden = false; node.href = links[key];
      if (node.dataset.companyLabel) node.textContent = values[node.dataset.companyLabel];
    });
    document.querySelectorAll('[data-official-path]').forEach(node => { node.href = new URL(node.dataset.officialPath, company.website).href; });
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
    const fields = [...form.querySelectorAll('[required]')];
    function validate(field) {
      let error = '';
      if (field.type === 'checkbox' ? !field.checked : !field.value.trim()) error = field.type === 'checkbox' ? 'Debes marcar el consentimiento para completar la demostración.' : 'Completa este campo.';
      else if (field.type === 'email' && !field.validity.valid) error = 'Ingresa un correo válido, por ejemplo nombre@empresa.com.';
      else if (field.type === 'tel' && (!/^[+\d\s().-]+$/.test(field.value) || field.value.replace(/\D/g, '').length < 7 || field.value.replace(/\D/g, '').length > 15)) error = 'Ingresa un teléfono válido de 7 a 15 dígitos.';
      field.setAttribute('aria-invalid', String(Boolean(error))); $(`#${field.id}-error`).textContent = error; return !error;
    }
    document.querySelectorAll('[data-service]').forEach(link => link.addEventListener('click', () => { $('#service').value = link.dataset.service; if (attempted) validate($('#service')); status.hidden = true; }));
    fields.forEach(field => { for (const type of ['input', 'change']) field.addEventListener(type, () => { if (attempted) validate(field); status.hidden = true; }); });
    form.addEventListener('submit', (event) => {
      event.preventDefault(); attempted = true; status.hidden = true;
      const results = fields.map(validate); if (results.includes(false)) { fields[results.indexOf(false)].focus(); return; }
      status.textContent = 'Demostración completada. Los datos no han sido enviados ni guardados. En la versión final, tu solicitud llegará al equipo comercial.';
      status.hidden = false; status.focus(); form.reset(); attempted = false; fields.forEach(field => field.removeAttribute('aria-invalid'));
    });
  }
  $('#year').textContent = new Intl.DateTimeFormat('es-PE', { year: 'numeric', timeZone: 'America/Lima' }).format(new Date());
  initCorporate(); initNavigation(); initQuoteForm();
})();
