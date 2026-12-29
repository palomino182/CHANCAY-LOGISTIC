(() => {
  const root = document.querySelector('#integrated-options');
  const catalog = window.ChancayCommercialCatalog;
  const solutions = window.CHANCAY_SOLUTIONS.filter(s => s.enabled && catalog.resolve(s.serviceRefs).length);
  const selected = new Map(solutions.map(s => [s.id, catalog.resolve(s.serviceRefs)]));
  const make = (tag, className, text) => { const el = document.createElement(tag); if (className) el.className = className; if (text) el.textContent = text; return el; };
  /* v1.2 · «Splash» de marca: miniatura que emerge de la tarjeta con un destello de trazos rojo/azul.
     Escritorio: al pasar el cursor o enfocar. Táctil: cuando la tarjeta queda centrada en pantalla. Decorativo. */
  const burst = (() => {
    const colors = ['var(--red)', 'var(--navy)', '#6b85a6'], parts = [];
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + (i % 2 ? .12 : 0), r1 = 46 + (i % 3) * 4, r2 = r1 + 26 + (i % 4) * 9;
      parts.push(`<line pathLength="1" style="stroke:${colors[i % 3]};--i:${i % 4}" x1="${(Math.cos(a) * r1).toFixed(1)}" y1="${(Math.sin(a) * r1).toFixed(1)}" x2="${(Math.cos(a) * r2).toFixed(1)}" y2="${(Math.sin(a) * r2).toFixed(1)}"/>`);
      if (i % 2 === 0) parts.push(`<circle style="fill:${colors[(i + 1) % 3]};--i:${i % 4}" cx="${(Math.cos(a + .22) * (r2 + 6)).toFixed(1)}" cy="${(Math.sin(a + .22) * (r2 + 6)).toFixed(1)}" r="${2 + i % 3}"/>`);
    }
    return `<svg class="card-burst" viewBox="-110 -110 220 220" aria-hidden="true" focusable="false">${parts.join('')}</svg>`;
  })();
  function pop(s) {
    const wrap = make('div', 'card-pop'); wrap.setAttribute('aria-hidden', 'true'); wrap.innerHTML = burst;
    const img = make('img'); img.src = s.image; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.width = 300; img.height = 225;
    wrap.append(img); return wrap;
  }
  const emit = (event, s, channel = null) => window.ChancayCommercialEvents.emit(event, {solutionId:s.id, serviceRefs:selected.get(s.id)}, channel);
  const context = document.querySelector('#solution-inquiry');
  const chooser = document.querySelector('#quote-solution');
  const service = document.querySelector('#service');
  function clear() { context.hidden = true; chooser.value = ''; document.querySelector('#solution-id').value = ''; document.querySelector('#solution-services').value = ''; }
  function quote(s) {
    service.value = s.quoteFormValue; service.dispatchEvent(new Event('change', {bubbles:true}));
    context.hidden = false; chooser.value = s.id;
    document.querySelector('#solution-id').value = s.id;
    document.querySelector('#solution-services').value = JSON.stringify(selected.get(s.id).map(({serviceId,subserviceId}) => ({serviceId,subserviceId})));
    document.querySelector('#solution-summary').textContent = selected.get(s.id).map(r => r.title).join(' · ');
  }
  solutions.forEach(s => chooser.append(new Option(s.title, s.id)));
  chooser.addEventListener('change', () => { const s = solutions.find(s => s.id === chooser.value); if (s) { quote(s); emit('solution_selected', s); } else clear(); });
  service.addEventListener('change', clear);
  document.querySelectorAll('[data-service]').forEach(el => el.addEventListener('click', clear));
  document.querySelector('#quote-form').addEventListener('reset', clear);
  const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { emit('solution_viewed', solutions.find(s => s.id === entry.target.dataset.solution)); observer.unobserve(entry.target); } }), {threshold:0.25});
  /* La propuesta destacada conserva fotografía; las demás usan icono y, en móvil,
     se presentan en un carril horizontal para reducir el desplazamiento vertical. */
  const rest = make('div', 'integrated-rest'); rest.setAttribute('role', 'region'); rest.setAttribute('aria-label', 'Otras soluciones comerciales'); rest.tabIndex = 0;
  solutions.sort((a,b) => Number(b.featured)-Number(a.featured)).forEach(s => {
    const article = make('article', `integrated-card${s.featured ? ' integrated-feature' : ''}`); article.dataset.solution = s.id;
    if (s.featured) { const photo = make('img', 'integrated-photo'); photo.src = s.image; photo.alt = s.imageAlt; photo.loading = 'lazy'; photo.decoding = 'async'; photo.width = 1254; photo.height = 1254; article.append(photo); }
    if (!s.featured && s.image) article.append(pop(s));
    const body = make('div', 'integrated-copy');
    if (!s.featured) body.append(window.CHANCAY_ICONS.element(s.icon, 'integrated-icon'));
    body.append(make('p','eyebrow',s.eyebrow));
    const title = make('h3','',s.title); title.id = `solution-${s.id}`; article.setAttribute('aria-labelledby',title.id); body.append(title,make('p','',s.description));
    if (s.featured) {
      const flow = make('ol','integrated-flow'); selected.get(s.id).forEach(r => flow.append(make('li','',r.title))); body.append(flow);
      const details = make('details','associated-details'); details.append(make('summary','','Ajustar servicios de mi operación'));
      const group = make('fieldset'); group.append(make('legend','','Servicios para consultar'));
      selected.get(s.id).forEach(r => { const label = make('label'); const input = make('input'); input.type = 'checkbox'; input.checked = true; input.value = r.key; input.addEventListener('change', () => { selected.set(s.id,catalog.resolve(s.serviceRefs).filter(ref => [...group.querySelectorAll('input:checked')].some(i => i.value === ref.key))); update(); emit('associated_services_selected',s); if (chooser.value === s.id) quote(s); }); label.append(input,document.createTextNode(r.title)); group.append(label); }); details.append(group); body.append(details);
    }
    body.append(make('p','scope-label','Alcance a evaluar'));
    const list = make('ul','integrated-topics'); s.evaluationTopics.forEach(t => list.append(make('li','',t))); body.append(list);
    const actions = make('div','integrated-actions'); const q = make('a','button',s.quoteLabel); q.href = '#contacto'; q.dataset.solutionQuote = s.id; q.setAttribute('aria-label', `${s.quoteLabel}: ${s.title}`);
    const wa = make('a','text-link wa-link'); wa.append(window.CHANCAY_ICONS.element('whatsapp','wa-link-icon'), document.createTextNode(s.whatsappLabel)); wa.target = '_blank'; wa.rel = 'noopener'; wa.dataset.solutionWhatsapp = s.id; wa.setAttribute('aria-label', `${s.whatsappLabel === 'WhatsApp' ? `Consultar ${s.title} por WhatsApp` : `${s.whatsappLabel} por WhatsApp: ${s.title}`} (nueva pestaña)`);
    const status = make('p','solution-status'); status.setAttribute('role','status');
    function update() { const refs = selected.get(s.id); const available = refs.length > 0; chooser.querySelector(`option[value="${s.id}"]`).disabled = !available; if (!available && chooser.value === s.id) clear(); q.setAttribute('aria-disabled',String(!available)); wa.setAttribute('aria-disabled',String(!available)); const confirmed = Boolean(window.ChancayContact.whatsapp); wa.hidden = !confirmed; if (available && confirmed) wa.href = window.ChancayContact.whatsappUrl(`${s.inquiry} Servicios a evaluar: ${refs.map(r => r.title).join(', ')}. ${s.closing}`); else wa.removeAttribute('href'); status.textContent = available ? '' : 'Selecciona al menos un servicio para continuar.'; }
    q.addEventListener('click', e => { if (!selected.get(s.id).length) { e.preventDefault(); return; } quote(s); emit('solution_selected',s); emit('quote_clicked',s,'quote'); });
    wa.addEventListener('click', e => { if (!selected.get(s.id).length || !window.ChancayContact.whatsapp) { e.preventDefault(); return; } emit('solution_selected',s); emit('whatsapp_clicked',s,'whatsapp'); });
    actions.append(q,wa); body.append(actions,status); article.append(body); (s.featured ? root : rest).append(article); update(); observer.observe(article);
  });
  root.append(rest);
  if (matchMedia('(hover: none)').matches && 'IntersectionObserver' in window) {
    const popper = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('is-popped', e.isIntersecting)), {threshold: 0.85});
    rest.querySelectorAll('.integrated-card').forEach(card => popper.observe(card));
  }
  let campaignState = null;
  let campaignTimer;
  function promotions() {
    clearTimeout(campaignTimer);
    const next = window.CHANCAY_PROMOTIONS.flatMap(c => catalog.campaignReady(c) ? [Date.parse(c.startsAt),Date.parse(c.endsAt)] : []).filter(t => t > Date.now());
    if (next.length) campaignTimer = setTimeout(promotions,Math.min(2147483647,Math.max(1,Math.min(...next)-Date.now()+10)));
    const state = JSON.stringify(window.CHANCAY_PROMOTIONS.filter(c => catalog.campaignActive(c)));
    if (state === campaignState) return;
    campaignState = state;
    document.querySelectorAll('.solution-promotion').forEach(el => el.remove());
    window.CHANCAY_PROMOTIONS.filter(c => catalog.campaignActive(c)).forEach(c => {
      const article = root.querySelector(`[data-solution="${c.solutionId}"] .integrated-copy`); if (!article) return;
      const details = make('details','solution-promotion'); details.append(make('summary','',c.name),make('p','',c.benefit));
      const dates = new Intl.DateTimeFormat('es-PE',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Lima'});
      details.append(make('p','',`${dates.format(new Date(c.startsAt))} – ${dates.format(new Date(c.endsAt))} (Lima). Sedes: ${c.siteIds.map(id => window.CHANCAY_SITES.find(s => s.id === id).name).join(', ')}`));
      for (const [heading,items] of [['Condiciones',c.conditions],['Restricciones',c.restrictions]]) { details.append(make('strong','',heading)); const ul = make('ul'); items.forEach(t => ul.append(make('li','',t))); details.append(ul); }
      details.querySelector('summary').addEventListener('click',e => { if (!catalog.campaignActive(c)) { e.preventDefault(); promotions(); return; } window.ChancayCommercialEvents.emit('promotion_clicked',{solutionId:c.solutionId,promotionId:c.id}); }); article.append(details);
    });
  }
  promotions(); document.addEventListener('visibilitychange', () => { if (!document.hidden) promotions(); });
})();
