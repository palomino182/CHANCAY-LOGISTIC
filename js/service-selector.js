(() => {
  'use strict';
  function initSelector() {
  const catalog = window.CHANCAY_SERVICES;
  const company = window.CHANCAY_CONFIG.company;
  const section = document.querySelector('#selector-soluciones');
  const $ = selector => section.querySelector(selector);
  const form = document.querySelector('#quote-form');
  const services = catalog.services.filter(service => service.enabled);
  let selectedService = null, selectedMode = null;
  const icons = {
    document: 'M7 3h8l4 4v14H5V3h2 M14 3v5h5 M8 12h8 M8 16h6',
    warehouse: 'M3 21V8l9-5 9 5v13 M7 21V11h10v10 M7 15h10 M7 18h10',
    truck: 'M2 5h12v12H2Z M14 10h4l4 4v3h-8 M5 17a2 2 0 1 0 4 0 M16 17a2 2 0 1 0 4 0',
    plane: 'm3 10 7 2 7-7c3-3 5-2 2 1l-6 8 1 7-3 1-3-6-5-3Z',
    shield: 'M12 3 3 6v6c0 5 9 9 9 9s9-4 9-9V6Z M8 12l3 3 5-6'
  };
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.classList.add('need-icon');
    const path = document.createElementNS(svg.namespaceURI, 'path'); path.setAttribute('d', icons[name] || icons.document); svg.append(path); return svg;
  }
  function range(mode) {
    if (mode.minC === null && mode.maxC === null) return '';
    if (mode.minC === null) return `Hasta ${mode.maxC} °C`;
    return `${mode.minC} °C a ${mode.maxC} °C`;
  }
  const modeText = mode => mode.title + (range(mode) ? ` (${range(mode)})` : '');
  function message() {
    if (!selectedService) return '';
    const lines = [catalog.messages.opening.replace('{service}', selectedService.inquiryText)];
    if (selectedMode) lines.push(catalog.messages.modality.replace('{modality}', modeText(selectedMode)));
    lines.push(catalog.messages.closing);
    if (selectedMode) lines.push(catalog.messages.storageCaveat);
    return lines.join('\n');
  }
  const ready = () => Boolean(selectedService && (!selectedService.modalities.length || selectedMode));
  const emit = (eventName, channel) => window.ChancayCommercialEvents.emit(eventName, { serviceId: selectedService?.id, storageModeId: selectedMode?.id }, channel);
  function clearQuoteContext() {
    document.querySelector('#commercial-inquiry').hidden = true;
    document.querySelector('#commercial-service-id').value = '';
    document.querySelector('#commercial-mode-id').value = '';
    document.querySelector('#commercial-inquiry-label').textContent = '';
  }
  function choice(service) {
    const wrapper = el('div', 'need-choice'); const input = el('input', 'need-radio');
    input.type = 'radio'; input.name = 'logistics-need'; input.id = `need-${service.id}`; input.value = service.id;
    input.setAttribute('aria-controls', 'need-detail');
    const label = el('label', 'need-label'); label.htmlFor = input.id;
    const copy = el('span', 'need-label-copy'); copy.append(el('span', 'need-label-title', service.title));
    if (service.hint) copy.append(el('span', 'need-label-hint', service.hint));
    label.append(icon(service.icon), copy, el('span', 'need-check'));
    label.lastChild.setAttribute('aria-hidden', 'true'); wrapper.append(input, label); return wrapper;
  }
  function renderModes() {
    const container = $('#storage-options'); container.replaceChildren();
    const modes = catalog.storageModalities.filter(mode => mode.enabled && selectedService?.modalities.includes(mode.id));
    $('#storage-group').hidden = !selectedService?.modalities.length;
    for (const mode of modes) {
      const wrapper = el('div', 'mode-choice'); const input = el('input', 'need-radio');
      input.type = 'radio'; input.name = 'storage-mode'; input.value = mode.id; input.id = `mode-${mode.id}`;
      const label = el('label', 'mode-label'); label.htmlFor = input.id;
      label.append(el('span', 'mode-title', mode.title));
      if (range(mode)) label.append(el('span', 'mode-range', range(mode)));
      label.append(el('span', 'mode-description', mode.description)); wrapper.append(input, label); container.append(wrapper);
    }
  }
  function renderActions() {
    const actions = $('#need-actions'); actions.replaceChildren();
    for (const channel of catalog.channels.filter(item => item.enabled && (!selectedService || selectedService.channels.includes(item.id)))) {
      // Nuevos canales se incorporan mediante un adaptador aquí, sin duplicar servicios.
      if (!['whatsapp', 'quote'].includes(channel.id)) continue;
      const enabled = ready() && (channel.id !== 'whatsapp' || company.whatsapp.confirmed);
      const link = el('a', channel.id === 'whatsapp' ? 'button need-primary' : 'need-quote', channel.label);
      link.id = `need-${channel.id}`; link.dataset.needChannel = channel.id;
      if (enabled) {
        if (channel.id === 'whatsapp') { link.href = `https://wa.me/${company.phone.e164.replace(/\D/g, '')}?text=${encodeURIComponent(message())}`; link.target = '_blank'; link.rel = 'noopener'; }
        else link.href = '#contacto';
      } else { link.setAttribute('role', 'link'); link.setAttribute('aria-disabled', 'true'); link.tabIndex = -1; }
      actions.append(link);
    }
    $('#need-message').textContent = ready() ? message() : '';
    $('#need-message-preview').hidden = !ready();
    if (!ready()) $('#need-message-preview').open = false;
    $('#need-next-step').textContent = !selectedService ? 'Selecciona una necesidad para preparar tu consulta.' : !ready() ? 'Elige una modalidad de almacenamiento para continuar.' : company.whatsapp.confirmed ? 'Tu consulta está lista. Elige cómo quieres continuar.' : 'WhatsApp está pendiente de confirmación. Puedes preparar una cotización.';
  }
  function renderDetail() {
    $('#need-detail-title').textContent = selectedService?.title || 'Hablemos de tu operación.';
    $('#need-detail-description').textContent = selectedService?.description || 'Elige una necesidad logística. Prepararemos un mensaje para que puedas iniciar la conversación con nuestro equipo comercial.';
    $('#need-availability').textContent = selectedService?.availabilityNote || 'El alcance y la disponibilidad del servicio se confirman con el equipo comercial.';
    $('#need-reset').disabled = !selectedService;
    renderModes(); renderActions();
  }
  $('#need-options').replaceChildren(...services.map(choice));
  section.addEventListener('change', event => {
    if (event.target.name === 'logistics-need') {
      selectedService = services.find(service => service.id === event.target.value) || null; selectedMode = null;
      clearQuoteContext(); renderDetail(); emit('service_selected');
      $('#need-announcement').textContent = `${selectedService.title} seleccionado.${selectedService.modalities.length ? ' Elige una modalidad de almacenamiento.' : ' Consulta comercial lista.'}`;
    } else if (event.target.name === 'storage-mode') {
      selectedMode = catalog.storageModalities.find(mode => mode.enabled && selectedService?.modalities.includes(mode.id) && mode.id === event.target.value) || null;
      clearQuoteContext(); renderActions(); emit('storage_mode_selected');
      $('#need-announcement').textContent = `${modeText(selectedMode)} seleccionado. Consulta comercial lista.`;
    }
  });
  $('#need-reset').addEventListener('click', () => {
    selectedService = null; selectedMode = null; section.querySelectorAll('input[type="radio"]').forEach(input => { input.checked = false; });
    clearQuoteContext(); renderDetail(); $('#need-announcement').textContent = 'Selección restablecida.';
    $('#need-options input')?.focus({ preventScroll: true });
  });
  $('#need-actions').addEventListener('click', event => {
    const link = event.target.closest('[data-need-channel]'); if (!link) return;
    if (!ready() || link.getAttribute('aria-disabled') === 'true') { event.preventDefault(); return; }
    if (link.dataset.needChannel === 'whatsapp') { emit('whatsapp_clicked', 'whatsapp'); return; }
    const serviceField = document.querySelector('#service'); serviceField.value = selectedService.quoteFormValue;
    serviceField.dispatchEvent(new Event('change', { bubbles: true }));
    document.querySelector('#commercial-service-id').value = selectedService.id;
    document.querySelector('#commercial-mode-id').value = selectedMode?.id || '';
    document.querySelector('#commercial-inquiry-label').textContent = selectedService.fullTitle + (selectedMode ? ` · ${modeText(selectedMode)}` : '');
    document.querySelector('#commercial-inquiry').hidden = false; document.querySelector('#form-status').hidden = true;
    emit('quote_clicked', 'quote');
  });
  document.querySelector('#clear-commercial-inquiry').addEventListener('click', () => { clearQuoteContext(); document.querySelector('#service').focus(); });
  document.querySelector('#service').addEventListener('change', clearQuoteContext);
  document.querySelectorAll('[data-service]').forEach(link => link.addEventListener('click', clearQuoteContext));
  form.addEventListener('reset', clearQuoteContext);
  renderDetail();
  }
  // Renderizar al aproximarse a la sección evita trabajo de DOM durante el hero.
  const target = document.querySelector('#selector-soluciones');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); initSelector(); }
    }, { rootMargin: '350px 0px' });
    observer.observe(target);
  } else initSelector();
})();
