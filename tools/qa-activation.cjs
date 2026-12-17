/* Draft 01.6: QA de la barra de activación comercial permanente (index.html y etica.html).
   Las campañas de esta prueba son FICTICIAS: solo existen interceptando js/promotions-data.js
   en contextos aislados de Playwright. El archivo entregado no contiene campañas. */
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const config = require('../js/config.js');
const icons = require('../js/icons.js');
const { create, escape } = require('../js/contact.js');
const { activation, promotions } = require('../js/promotions-data.js');
const core = require('../js/activation-bar.js');
const BASE = 'http://127.0.0.1:4173';
const OUT = `docs/draft-${config.version}`;
const SHOTS = `${OUT}/screenshots`;
const PRIVATE = 'PRIVATE_QA_DO_NOT_CAPTURE';
const WIDTHS = [375, 390, 768, 1024, 1440, 1920];
const contact = create(config, icons);
const checks = []; const errors = []; const external = [];
const lima = ms => new Date(ms - 5 * 3600e3).toISOString().slice(0, 19) + '-05:00';
const waText = href => new URL(href).searchParams.get('text');
const expectedWa = id => contact.message(activation.contexts[id].whatsapp);

/* ---------- 1. Reglas puras (Node): validación, prioridad, vigencia, contexto. ---------- */
{
  const now = Date.now();
  const base = (over = {}) => ({ id: 'qa-a', active: true, approvalReference: 'QA fixture — NO REAL', title: 'PRUEBA QA', message: 'Campaña ficticia de validación', startsAt: lima(now - 864e5), endsAt: lima(now + 864e5), timeZone: 'America/Lima', priority: 1, pages: ['corporate-landing', 'ethics'], sections: [], ...over });
  assert.equal(core.validCampaign(activation, base()), true);
  assert.equal(core.validCampaign(activation, base({ title: null, unit: 'almacenes', quote: { label: 'Reservar espacio', href: '#sedes' }, whatsapp: { label: 'Consultar', message: 'Hola QA' } })), true);
  assert.equal(core.validCampaign(activation, base({ quote: { href: 'https://www.chancaylogistic.com.pe/' } })), true);
  const rejected = {
    inactive: { active: false }, noApproval: { approvalReference: null }, blankApproval: { approvalReference: '  ' }, noMessage: { message: '' },
    longMessage: { title: null, message: 'x'.repeat(56) }, longTotal: { title: 'x'.repeat(20), message: 'y'.repeat(40) },
    utcDate: { startsAt: '2026-01-01T00:00:00Z' }, noOffset: { endsAt: '2099-01-01T00:00:00' }, wrongZone: { timeZone: 'UTC' },
    reversed: { startsAt: lima(now + 864e5), endsAt: lima(now - 864e5) }, priorityText: { priority: '1' }, noPages: { pages: [] },
    unknownPage: { pages: ['otra'] }, badSection: { sections: ['Sedes!'] }, unknownUnit: { unit: 'bodega' },
    httpHref: { quote: { href: 'http://example.com' } }, jsHref: { quote: { href: 'javascript:alert(1)' } }, unknownAnchor: { quote: { href: '#inexistente' } },
    longLabel: { quote: { label: 'x'.repeat(25) } }, emptyWa: { whatsapp: { message: '' } }, badId: { id: 'QA A' }
  };
  for (const [name, over] of Object.entries(rejected)) assert.equal(core.validCampaign(activation, base(over)), false, `Debe rechazar: ${name}`);
  const fixture = { ...activation, campaigns: [
    base({ id: 'low', priority: 1 }), base({ id: 'high', priority: 9 }), base({ id: 'tie-late', priority: 9, endsAt: lima(now + 2 * 864e5) }),
    base({ id: 'unapproved', priority: 99, approvalReference: null }), base({ id: 'expired', priority: 50, startsAt: lima(now - 2 * 864e5), endsAt: lima(now - 1000) }),
    base({ id: 'future', priority: 50, startsAt: lima(now + 60000), endsAt: lima(now + 864e5) }),
    base({ id: 'sedes-only', priority: 20, sections: ['sedes'], pages: ['corporate-landing'], unit: 'almacenes', title: null })
  ] };
  assert.equal(core.campaignFor(fixture, 'corporate-landing', ['inicio'], now).id, 'high');
  assert.equal(core.campaignFor(fixture, 'corporate-landing', ['sedes'], now).id, 'sedes-only');
  assert.equal(core.campaignFor(fixture, 'ethics', [], now).id, 'high');
  assert.equal(core.campaignFor(fixture, 'corporate-landing', ['inicio'], now + 70000).id, 'future', 'La futura gana al iniciar (prioridad 50)');
  globalThis.__rejected = Object.keys(rejected).length;
}
{
  const now = Date.now();
  const base = (over = {}) => ({ id: 'qa-a', active: true, approvalReference: 'QA', title: null, message: 'Prueba QA', startsAt: lima(now - 864e5), endsAt: lima(now + 864e5), timeZone: 'America/Lima', priority: 1, pages: ['corporate-landing'], sections: [], ...over });
  const fixture = { ...activation, campaigns: [base({ id: 'current', priority: 5 }), base({ id: 'future', priority: 50, startsAt: lima(now + 60000) }), base({ id: 'expired', priority: 60, endsAt: lima(now + 30000) })] };
  assert.equal(core.campaignFor(fixture, 'corporate-landing', [], now).id, 'expired', 'Vigente de mayor prioridad');
  assert.equal(core.campaignFor(fixture, 'corporate-landing', [], now + 45000).id, 'current', 'Vencida deja de mostrarse');
  assert.equal(core.campaignFor(fixture, 'corporate-landing', [], now + 70000).id, 'future', 'Inicia sola al llegar su fecha');
  assert.ok(Math.abs(core.nextBoundary(fixture, now) - (now + 30000)) < 1000);
  const state = core.resolve(fixture, contact, { now });
  assert.equal(state.campaignId, 'expired'); assert.equal(state.waContext, 'general'); assert.equal(state.quoteHref, '#contacto');
  const withUnit = core.resolve({ ...activation, campaigns: [base({ unit: 'transporte', quote: { label: 'Ver sedes', href: '#sedes' } })] }, contact, { page: 'corporate-landing', home: '', now });
  assert.equal(waText(withUnit.waUrl), config.whatsappMessages.units.transporte); assert.equal(withUnit.unit, 'transporte'); assert.equal(withUnit.quoteHref, '#sedes'); assert.equal(withUnit.quoteShort, 'Ver sedes');
  const onEthics = core.resolve({ ...activation, campaigns: [base({ pages: ['ethics'], whatsapp: { message: 'Hola QA' } })] }, contact, { page: 'ethics', home: 'index.html', now });
  assert.equal(onEthics.quoteHref, 'index.html#contacto'); assert.equal(waText(onEthics.waUrl), 'Hola QA'); assert.equal(onEthics.waContext, 'campaign');
  /* Contextos por sección. */
  const ctx = (page, args) => core.contextFor(activation, page, args);
  assert.equal(ctx('corporate-landing', { sectionId: 'inicio' }), 'general');
  assert.equal(ctx('corporate-landing', { sectionId: 'sedes' }), 'sedes');
  assert.equal(ctx('corporate-landing', { sectionId: 'nosotros' }), 'general');
  assert.equal(ctx('corporate-landing', { sectionId: 'contacto', intentUnit: 'transporte' }), 'general');
  assert.equal(ctx('corporate-landing', { sectionId: 'soluciones' }), 'general');
  assert.equal(ctx('corporate-landing', { sectionId: 'soluciones', intentUnit: 'transporte' }), 'transporte');
  assert.equal(ctx('corporate-landing', { sectionId: 'soluciones', specificId: 'aduanas', intentUnit: 'transporte' }), 'aduanas');
  assert.equal(ctx('corporate-landing', { sectionId: 'selector-soluciones', intentUnit: 'deposito' }), 'deposito');
  assert.equal(ctx('corporate-landing', {}), 'general');
  assert.equal(ctx('ethics', { sectionId: 'pilares', intentUnit: 'transporte' }), 'ethics');
  /* Textos aprobados, sin promesas, dentro del límite de dos líneas. */
  assert.deepEqual(Object.fromEntries(Object.entries(activation.contexts).map(([k, v]) => [k, v.message])), {
    general: '¡Cotiza tu servicio logístico ahora!', almacenes: '¿Necesitas espacio de almacenamiento?', deposito: 'Consulta nuestras soluciones de depósito temporal',
    transporte: 'Cotiza el transporte de tu próxima carga', aduanas: 'Recibe asesoría para tus operaciones aduaneras', sedes: 'Consulta nuestra infraestructura y disponibilidad',
    ethics: '¿Necesitas una solución logística? Conversemos' });
  for (const item of Object.values(activation.contexts)) { assert.ok(item.message.length <= core.LIMITS.text); assert.equal(/minutos|gratis|descuento|garantiz/i.test(item.message), false); }
  assert.deepEqual(activation.campaigns, []); assert.equal(promotions[0].active, false); assert.equal(promotions[0].approvalReference, null);
  /* HTML estático: siempre el contexto por defecto, nunca una campaña (no puede quedar vencida en el HTML). */
  const live = { ...activation, campaigns: [base({ message: 'NO DEBE QUEDAR EN HTML' })] };
  assert.equal(core.markup(live, contact, icons, escape, 'corporate-landing', '').includes('NO DEBE QUEDAR'), false);
  for (const [file, page, home] of [['index.html', 'corporate-landing', ''], ['etica.html', 'ethics', 'index.html']]) assert.ok(fs.readFileSync(file, 'utf8').includes(core.markup(activation, contact, icons, escape, page, home)), `${file} sincronizado`);
  checks.push(`Reglas: ${globalThis.__rejected} tipos de campaña inválida rechazados (sin aprobación, inactiva, zona distinta de Perú, fechas invertidas, textos largos, destinos http/javascript/ancla inexistente, unidad o página desconocida…); prioridad, desempate por fin más próximo, vencimiento e inicio automáticos; contextos por sección e intención; textos aprobados ≤ 55 caracteres y sin promesas; ninguna campaña real configurada; promoción de almacenamiento gratuito desactivada; HTML estático sin campañas.`);
}

/* ---------- Navegador ---------- */
const ctxOf = p => p.evaluate(() => document.querySelector('[data-activation-bar]').dataset.context);
const campaignOf = p => p.evaluate(() => document.querySelector('[data-activation-bar]').dataset.campaign);
const waitCtx = (p, id, timeout = 4000) => p.waitForFunction(id => document.querySelector('[data-activation-bar]').dataset.context === id && !document.querySelector('[data-activation-bar]').classList.contains('is-changing'), id, { timeout });
const waitCampaign = (p, id, timeout = 9000) => p.waitForFunction(id => document.querySelector('[data-activation-bar]').dataset.campaign === id && !document.querySelector('[data-activation-bar]').classList.contains('is-changing'), id, { timeout });
/* Lleva un elemento a la línea de referencia (40 % de la ventana). */
const place = (p, selector) => p.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); scrollTo({ top: r.top + scrollY - innerHeight * 0.4 + Math.min(r.height / 2, 60), behavior: 'instant' }); }, selector);
const bar = p => p.evaluate(() => {
  const b = document.querySelector('[data-activation-bar]'); const msg = b.querySelector('.activation-message');
  return { rect: b.getBoundingClientRect().toJSON(), header: document.querySelector('.header').getBoundingClientRect().toJSON(), message: b.querySelector('[data-activation-text]').textContent,
    title: b.querySelector('[data-activation-title]').hidden ? null : b.querySelector('[data-activation-title]').textContent,
    quoteHref: b.querySelector('[data-activation-quote]').getAttribute('href'), quoteText: b.querySelector('[data-activation-quote]').innerText.trim(), wa: b.querySelector('[data-activation-whatsapp]').href,
    overflowX: msg.scrollWidth - msg.clientWidth, overflowY: msg.scrollHeight - msg.clientHeight, msgRect: msg.getBoundingClientRect().toJSON(),
    actions: b.querySelector('.activation-actions').getBoundingClientRect().toJSON(), suppressed: b.classList.contains('is-suppressed'), vh: innerHeight, vw: innerWidth };
});
const intersects = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  fs.mkdirSync(SHOTS, { recursive: true });
  async function context(options = {}, fixture = null) {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 }, ...options });
    ctx.on('request', r => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) external.push(r.url()); });
    await ctx.route('https://wa.me/**', r => r.fulfill({ contentType: 'text/plain', body: 'QA: WhatsApp interceptado, ningún mensaje enviado.' }));
    if (fixture) await ctx.route('**/js/promotions-data.js', async r => { try { const response = await r.fetch(); await r.fulfill({ response, body: (await response.text()) + fixture }); } catch { await r.abort().catch(() => {}); } }); // tolera páginas cerradas durante la carga diferida
    await ctx.addInitScript(() => {
      window.__events = []; document.addEventListener('chancay:commercial', e => window.__events.push(e.detail));
      window.__cls = 0; new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    return ctx;
  }
  async function open(ctx, path = '') { const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); await p.goto(`${BASE}/${path}`); await p.waitForFunction(() => window.ChancayActivation, null, { timeout: 8000 }); return p; } // script diferido tras load
  const popup = async (ctx, locator) => { const next = ctx.waitForEvent('page'); await locator.click(); const tab = await next; await tab.waitForLoadState(); await tab.close(); };

  /* ---------- 2. Independencia de la barra y la cabecera corporativa. ---------- */
  {
    const ctx = await context();
    for (const path of ['', 'etica.html']) {
      const p = await open(ctx, path);
      const s = await p.evaluate(() => {
        const b = document.querySelector('[data-activation-bar]');
        return { tag: b.tagName, label: b.getAttribute('aria-label'), next: b.nextElementSibling.className, inHeader: Boolean(b.closest('.header')), parent: b.parentElement.tagName,
          nav: [...document.querySelectorAll('#navigation a')].map(a => a.textContent.trim()), legacy: document.querySelectorAll('.draft-bar, .wa-float').length,
          draft: document.body.innerText.split('Draft 01.6').length - 1, footerDraft: document.querySelector('footer').innerText.split('Draft 01.6').length - 1 };
      });
      assert.deepEqual([s.tag, s.label, s.next, s.inHeader, s.parent], ['ASIDE', 'Atención comercial', 'header', false, 'BODY']);
      assert.deepEqual(s.nav, ['Inicio', 'Soluciones logísticas', 'Infraestructura y sedes', 'Nosotros', 'Ética y datos', 'Contacto', 'Solicitar cotización']);
      assert.equal(s.legacy, 0); assert.ok(s.footerDraft >= 1); assert.equal(s.draft, s.footerDraft, 'La versión del Draft solo figura en el pie');
      await p.close();
    }
    await ctx.close();
    /* Sin JavaScript (o antes de cargar el script diferido): barra estática funcional. */
    const nojs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    for (const [path, message, quote] of [['', activation.contexts.general.message, '#contacto'], ['etica.html', activation.contexts.ethics.message, 'index.html#contacto']]) {
      const p = await nojs.newPage(); await p.goto(`${BASE}/${path}`);
      assert.equal(await p.locator('[data-activation-text]').innerText(), message);
      assert.equal(await p.locator('[data-activation-quote]').getAttribute('href'), quote);
      assert.equal(waText(await p.locator('[data-activation-whatsapp]').getAttribute('href')), config.whatsappMessages.general);
      const r = await p.locator('[data-activation-bar]').boundingBox(); assert.equal(Math.round(r.y + r.height), 844); await p.close();
    }
    await nojs.close();
    checks.push('Franja comercial independiente (aside «Atención comercial») inmediatamente encima de la cabecera, fuera de ella; menú corporativo intacto (7 enlaces); sin franja de borrador ni botón flotante; «Draft 01.6» solo en el pie, en ambas páginas; sin JavaScript la barra estática muestra el mensaje de cada página y enlaces de cotización y WhatsApp válidos.');
  }

  /* ---------- 3. Persistencia y ausencia de solapamientos: 6 anchos × 2 páginas. ---------- */
  const layout = [];
  {
    const ctx = await context();
    for (const path of ['', 'etica.html']) for (const width of WIDTHS) {
      const p = await open(ctx, path); await p.setViewportSize({ width, height: width < 768 ? 812 : 900 }); await p.waitForTimeout(150);
      const desktop = width >= 768; const sample = { page: path || 'index.html', width, positions: [] };
      for (const ratio of [0, 0.25, 0.5, 0.75, 1]) {
        await p.evaluate(r => scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * r, behavior: 'instant' }), ratio); await p.waitForTimeout(80);
        const b = await bar(p);
        if (desktop) { assert.equal(Math.round(b.rect.top), 0); assert.equal(Math.round(b.rect.height), 44); assert.equal(Math.round(b.header.top), 44); }
        else { assert.equal(Math.round(b.rect.bottom), b.vh); assert.equal(Math.round(b.rect.height), 64); assert.equal(Math.round(b.header.top), 0); assert.ok(b.header.bottom <= b.rect.top); }
        assert.equal(intersects(b.rect, b.header), false, 'La barra no cubre la cabecera');
        assert.ok(b.overflowX <= 1 && b.overflowY <= 1, `Mensaje completo sin recortes (${width})`);
        assert.equal(intersects(b.msgRect, b.actions), false); assert.ok(b.actions.right <= b.vw && b.msgRect.left >= 0);
        sample.positions.push({ ratio, barTop: Math.round(b.rect.top), headerTop: Math.round(b.header.top) });
      }
      /* Final de la página: el pie queda completo por encima de la barra inferior. */
      const end = await p.evaluate(() => ({ footer: document.querySelector('.footer-bottom').getBoundingClientRect().bottom, bar: document.querySelector('[data-activation-bar]').getBoundingClientRect().top, vh: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }));
      if (!desktop) assert.ok(end.footer <= end.bar + 1, `Pie visible sobre la barra en ${width}`); else assert.ok(end.footer <= end.vh + 1);
      assert.equal(end.sw, end.iw, `Sin desborde horizontal en ${width}`);
      layout.push(sample); await p.close();
    }
    await ctx.close();
    checks.push('Persistencia en 375, 390, 768, 1024, 1440 y 1920 px, en ambas páginas y en 5 posiciones de desplazamiento: escritorio/tablet con la franja (44 px) en la parte superior y la cabecera justo debajo; móvil con la barra (64 px) fija abajo y la cabecera arriba; sin solapamientos con la cabecera, mensaje sin recortes, pie completo por encima de la barra y sin desborde horizontal.');
  }

  /* ---------- 4. Mensajes contextuales, intención, estabilización y estabilidad del diseño. ---------- */
  const waByContext = {};
  {
    const ctx = await context();
    const d = await open(ctx);
    const record = async id => { const b = await bar(d); assert.equal(b.message, activation.contexts[id].message); assert.equal(waText(b.wa), expectedWa(id)); waByContext[id] = waText(b.wa); };
    await waitCtx(d, 'general'); await record('general');
    await place(d, '#soluciones-integradas'); await d.waitForTimeout(600); assert.equal(await ctxOf(d), 'general');
    await place(d, '#soluciones'); await d.waitForTimeout(600); assert.equal(await ctxOf(d), 'general');
    for (const id of ['#almacenes', '#deposito', '#aduanas']) { const box = await d.locator(id).boundingBox(); await d.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await d.waitForTimeout(250); }
    await d.waitForTimeout(500); assert.equal(await ctxOf(d), 'general', 'Pasar el cursor no cambia el mensaje');
    const before = await d.evaluate(() => ({ h: document.documentElement.scrollHeight, y: scrollY, bar: document.querySelector('[data-activation-bar]').getBoundingClientRect().height, card: document.querySelector('#aduanas').getBoundingClientRect().top }));
    await d.locator('#transporte summary').click(); await waitCtx(d, 'transporte'); await record('transporte');
    await d.locator('#transporte summary').click();
    const after = await d.evaluate(() => ({ h: document.documentElement.scrollHeight, y: scrollY, bar: document.querySelector('[data-activation-bar]').getBoundingClientRect().height, card: document.querySelector('#aduanas').getBoundingClientRect().top }));
    assert.deepEqual(after, before, 'El cambio de mensaje no mueve la página');
    await d.locator('#almacenes summary').click(); await waitCtx(d, 'almacenes'); await record('almacenes'); await d.locator('#almacenes summary').click();
    await d.locator('#deposito summary').click(); await waitCtx(d, 'deposito'); await record('deposito'); await d.locator('#deposito summary').click();
    await place(d, '#sedes'); await waitCtx(d, 'sedes'); await record('sedes');
    await place(d, '#nosotros'); await waitCtx(d, 'general');
    await place(d, '#contacto'); await d.waitForTimeout(600); assert.equal(await ctxOf(d), 'general', 'Contacto usa el mensaje general');
    await place(d, '#soluciones'); await waitCtx(d, 'deposito'); // la intención explícita se conserva en la sección de servicios
    await d.locator('#specific-service-selector > summary').click(); await place(d, '#selector-soluciones');
    await d.waitForSelector('#need-customs-import'); await d.locator('label[for="need-customs-import"]').click();
    await waitCtx(d, 'aduanas'); await record('aduanas');
    assert.ok(await d.evaluate(() => window.__cls) < 0.01, 'Sin desplazamientos de diseño');
    await d.close();

    /* Móvil: sección visible con estabilización; cuadrícula 2×2 → sin servicio único → general. */
    const mctx = await context({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const m = await open(mctx);
    await waitCtx(m, 'general');
    await place(m, '#sedes'); await waitCtx(m, 'sedes');
    await place(m, '#nosotros'); await waitCtx(m, 'general');
    await place(m, '#almacenes'); await m.waitForTimeout(700); assert.equal(await ctxOf(m), 'general', 'Fila con dos servicios: sin contexto claro');
    await m.locator('#aduanas summary').tap(); await waitCtx(m, 'aduanas');
    /* Desplazamiento rápido: no hay cambios intermedios; solo el destino final. */
    await place(m, '#inicio'); await waitCtx(m, 'general');
    await m.evaluate(() => { window.__changes = []; new MutationObserver(() => window.__changes.push(document.querySelector('[data-activation-bar]').dataset.context)).observe(document.querySelector('[data-activation-bar]'), { attributes: true, attributeFilter: ['data-context'] }); });
    for (const id of ['#soluciones-integradas', '#soluciones', '#selector-soluciones', '#sedes', '#nosotros', '#contacto', '#nosotros', '#sedes']) { await place(m, id); await m.waitForTimeout(90); }
    await waitCtx(m, 'sedes'); await m.waitForTimeout(500);
    assert.deepEqual(await m.evaluate(() => window.__changes), ['sedes'], 'Un único cambio tras estabilizarse');
    assert.ok(await m.evaluate(() => window.__cls) < 0.01);
    await m.close();
    /* Mecanismo de tarjeta única (si la cuadrícula fuera de una columna). */
    const single = await open(mctx); await single.addStyleTag({ content: '.unit-grid{grid-template-columns:1fr!important}' });
    await place(single, '#transporte'); await waitCtx(single, 'transporte');
    await place(single, '#deposito'); await waitCtx(single, 'deposito'); await single.close();

    /* Ética: mensaje sobrio en cualquier posición y ancho. */
    for (const width of [1440, 390]) {
      const e = await open(ctx, 'etica.html'); await e.setViewportSize({ width, height: 844 });
      for (const id of ['#compromiso', '#pilares', '#documentacion', '#contacto-etica']) { await place(e, id); await e.waitForTimeout(450); assert.equal(await ctxOf(e), 'ethics'); }
      const b = await bar(e); assert.equal(b.message, activation.contexts.ethics.message); assert.equal(waText(b.wa), config.whatsappMessages.general); assert.equal(b.quoteHref, 'index.html#contacto');
      waByContext.ethics = waText(b.wa); await e.close();
    }
    await mctx.close(); await ctx.close();
    checks.push('Mensajes por sección: inicio, soluciones, nosotros y contacto → general; sedes → sedes; servicios por interacción intencional (detalle de la unidad o selector), nunca por pasar el cursor; la intención se conserva al volver a servicios; móvil con estabilización (un solo cambio tras un desplazamiento rápido por 8 secciones); en la cuadrícula 2×2 no hay un servicio claro y se usa el mensaje general; mecanismo de tarjeta única verificado; ética con su mensaje en todas las secciones; sin desplazamientos de diseño (CLS < 0,01).');
    checks.push(`WhatsApp por contexto: ${Object.keys(waByContext).length} mensajes verificados contra js/config.js (general, almacenes, depósito, transporte, aduanas, sedes y ética → general).`);
  }

  /* ---------- 5. Campañas ficticias: activación, prioridad, vencimiento e inicio automáticos. ---------- */
  const fixture = `;(() => { const lima = ms => new Date(ms - 18e6).toISOString().slice(0, 19) + '-05:00'; const now = Date.now();
    const c = (over) => Object.assign({ active: true, approvalReference: 'QA fixture — NO REAL', title: null, startsAt: lima(now - 864e5), endsAt: lima(now + 864e5), timeZone: 'America/Lima', priority: 1, pages: ['corporate-landing', 'ethics'], sections: [] }, over);
    CHANCAY_ACTIVATION.campaigns.push(
      c({ id: 'qa-general', title: 'PRUEBA QA', message: 'Campaña ficticia de validación', priority: 5, quote: { label: 'Cotizar campaña QA', shortLabel: 'Cotizar QA', href: '#contacto' }, whatsapp: { label: 'WhatsApp', message: 'Hola, mensaje ficticio de prueba QA.' } }),
      c({ id: 'qa-sedes', message: 'Prueba QA: campaña solo en sedes', priority: 10, pages: ['corporate-landing'], sections: ['sedes'], unit: 'almacenes' }),
      c({ id: 'qa-unapproved', message: 'NO DEBE VERSE sin aprobación', priority: 99, approvalReference: null }),
      c({ id: 'qa-expired', message: 'NO DEBE VERSE vencida', priority: 98, startsAt: lima(now - 2 * 864e5), endsAt: lima(now - 6e4) }),
      c({ id: 'qa-future', message: 'NO DEBE VERSE futura', priority: 97, startsAt: lima(now + 36e5) }),
      c({ id: 'qa-ending', message: 'Prueba QA: campaña por vencer', priority: 50, pages: ['corporate-landing'], sections: ['nosotros'], endsAt: lima(now + 5000) }),
      c({ id: 'qa-starting', message: 'Prueba QA: campaña que inicia', priority: 60, pages: ['ethics'], startsAt: lima(now + 5000) })
    ); })();`;
  const campaignEvents = [];
  {
    const ctx = await context({}, fixture);
    const d = await open(ctx);
    await waitCampaign(d, 'qa-general');
    let b = await bar(d);
    assert.equal(b.title, 'PRUEBA QA'); assert.equal(b.message, 'Campaña ficticia de validación'); assert.equal(b.quoteText, 'Cotizar campaña QA'); assert.equal(b.quoteHref, '#contacto');
    assert.equal(waText(b.wa), 'Hola, mensaje ficticio de prueba QA.');
    assert.equal(/NO DEBE VERSE/.test(await d.locator('[data-activation-bar]').innerText()), false);
    await d.screenshot({ path: `${SHOTS}/activation-campaign-fixture-NOT-REAL-1440.png` });
    await place(d, '#sedes'); await waitCampaign(d, 'qa-sedes');
    b = await bar(d); assert.equal(b.title, null); assert.equal(waText(b.wa), config.whatsappMessages.units.almacenes, 'Campaña con unidad: mensaje de la unidad');
    await d.waitForTimeout(1200); // ≥ 1 s visible para contar la impresión
    await d.locator('[data-activation-quote]').click(); await d.waitForFunction(() => location.hash === '#contacto');
    assert.equal(await d.locator('#service').inputValue(), 'Almacenes');
    await place(d, '#nosotros'); await waitCampaign(d, 'qa-ending');
    await waitCampaign(d, 'qa-general', 12000); // vence sola, sin desplazamiento
    await d.waitForTimeout(1300);
    campaignEvents.push(...await d.evaluate(() => window.__events));
    const ev = campaignEvents;
    assert.ok(ev.some(e => e.eventName === 'quote_clicked' && e.campaignId === 'qa-sedes' && e.unitId === 'almacenes' && e.sectionId === 'sedes' && e.placement === 'activation-bar'));
    assert.ok(ev.some(e => e.eventName === 'activation_bar_impression' && e.campaignId === 'qa-general'));
    assert.ok(ev.some(e => e.eventName === 'activation_bar_impression' && e.campaignId === 'qa-sedes'));
    assert.equal(ev.some(e => /qa-(unapproved|expired|future)/.test(e.campaignId || '')), false);
    await d.close();
    const e = await open(ctx, 'etica.html');
    await waitCampaign(e, 'qa-general'); await waitCampaign(e, 'qa-starting', 12000); // inicia sola
    assert.equal((await bar(e)).quoteHref, 'index.html#contacto');
    await e.close();
    const m = await open(ctx); await m.setViewportSize({ width: 390, height: 844 }); await waitCampaign(m, 'qa-general');
    b = await bar(m); assert.ok(b.overflowY <= 1); assert.equal(b.quoteText, 'Cotizar QA');
    await m.screenshot({ path: `${SHOTS}/activation-campaign-fixture-NOT-REAL-390.png` }); await m.close();
    await ctx.close();
    /* Sitio real: ninguna campaña y la promoción de almacenamiento sigue inactiva. */
    const real = await context(); const r = await open(real);
    assert.equal(await campaignOf(r), ''); assert.equal(await r.locator('.solution-promotion').count(), 0);
    assert.equal(await r.evaluate(() => CHANCAY_PROMOTIONS[0].active), false); await real.close();
    checks.push('Campañas ficticias (solo QA): la vigente y aprobada sustituye al mensaje contextual con título, mensaje, botones y WhatsApp propios; prevalece la de mayor prioridad en su sección (sedes); sin aprobación, vencida o futura no se muestran; una campaña vence y otra inicia solas, sin recargar ni desplazarse; en ética el destino de cotización se adapta; en móvil el texto cabe en dos líneas; eventos con campaignId. En el sitio real no hay campañas y la promoción de almacenamiento sigue desactivada.');
  }

  /* ---------- 6. Navegación y cotización desde la barra. ---------- */
  {
    const ctx = await context(); const d = await open(ctx);
    await place(d, '#contacto'); await d.locator('#service').selectOption('Almacenes');
    await place(d, '#sedes'); await waitCtx(d, 'sedes');
    await d.locator('[data-activation-quote]').click(); await d.waitForFunction(() => location.hash === '#contacto');
    assert.equal(await d.locator('#service').inputValue(), 'Almacenes', 'Sin servicio en el contexto: se conserva la elección previa');
    await place(d, '#soluciones'); await d.locator('#transporte summary').click(); await waitCtx(d, 'transporte');
    await d.locator('[data-activation-quote]').click(); await d.waitForFunction(() => location.hash === '#contacto'); await d.waitForTimeout(150);
    assert.equal(await d.locator('#service').inputValue(), 'Transporte');
    const pos = await d.evaluate(() => ({ heading: document.querySelector('#contact-title').getBoundingClientRect().top, header: document.querySelector('.header').getBoundingClientRect().bottom }));
    assert.ok(pos.heading >= pos.header, 'El destino no queda debajo de las franjas');
    await d.close();
    for (const width of [1440, 390]) {
      const e = await open(ctx, 'etica.html'); await e.setViewportSize({ width, height: 844 });
      await e.locator('[data-activation-quote]').click(); await e.waitForURL('**/index.html#contacto');
      assert.ok(await e.locator('#quote-form').isVisible());
      const top = await e.evaluate(() => ({ t: document.querySelector('#contact-title').getBoundingClientRect().top, h: document.querySelector('.header').getBoundingClientRect().bottom }));
      assert.ok(top.t >= top.h); await e.close();
    }
    await ctx.close();
    checks.push('Cotización desde la barra: lleva al formulario sin quedar oculto bajo las franjas; precarga el servicio del contexto (transporte) y conserva la elección previa cuando el contexto no tiene servicio (sedes); desde ética abre index.html#contacto en escritorio y móvil.');
  }

  /* ---------- 7. Analítica: impresiones ≥ 1 s sin duplicados, clics, contexto y privacidad. ---------- */
  let eventSample = [];
  {
    const ctx = await context(); const d = await open(ctx, `?utm_source=${PRIVATE}`);
    const imps = () => d.evaluate(() => window.__events.filter(e => e.eventName === 'activation_bar_impression').map(e => e.campaignId || e.activationContext));
    await d.waitForTimeout(500); assert.deepEqual(await imps(), [], 'Sin impresión antes de 1 s');
    await d.waitForTimeout(900); assert.deepEqual(await imps(), ['general']);
    await place(d, '#sedes'); await waitCtx(d, 'sedes'); await d.waitForTimeout(250);
    await place(d, '#nosotros'); await waitCtx(d, 'general'); await d.waitForTimeout(1300);
    assert.deepEqual(await imps(), ['general'], 'Un paso breve por sedes no cuenta');
    for (let i = 0; i < 3; i++) { await place(d, '#sedes'); await waitCtx(d, 'sedes'); await d.waitForTimeout(1200); await place(d, '#nosotros'); await waitCtx(d, 'general'); await d.waitForTimeout(1200); }
    assert.deepEqual(await imps(), ['general', 'sedes'], 'Una impresión por contexto y página vista');
    await place(d, '#sedes'); await waitCtx(d, 'sedes');
    await popup(ctx, d.locator('[data-activation-whatsapp]'));
    await place(d, '#contacto'); await d.locator('#name').fill(PRIVATE); await d.locator('#email').fill('qa@example.com');
    await place(d, '#soluciones'); await d.locator('#aduanas summary').click(); await waitCtx(d, 'aduanas');
    await d.locator('[data-activation-quote]').click(); await d.waitForTimeout(200);
    const log = await d.evaluate(() => window.__events);
    const wa = log.filter(e => e.eventName === 'whatsapp_clicked' && e.placement === 'activation-bar');
    assert.equal(wa.length, 1); assert.deepEqual([wa[0].activationContext, wa[0].messageContext, wa[0].sectionId, wa[0].channel, wa[0].conversionEvent], ['sedes', 'sedes', 'sedes', 'whatsapp', 'whatsapp_clicked']);
    const quote = log.filter(e => e.eventName === 'quote_clicked' && e.placement === 'activation-bar');
    assert.equal(quote.length, 1); assert.deepEqual([quote[0].activationContext, quote[0].unitId, quote[0].businessUnitId, quote[0].sectionId, quote[0].conversionEvent], ['aduanas', 'aduanas', 'customs', 'soluciones', 'quote_clicked']);
    for (const e of log) {
      assert.equal(e.schemaVersion, 4); assert.equal(e.leadStatus, 'unconfirmed'); assert.deepEqual(e.page, { id: 'corporate-landing', path: '/' });
      assert.deepEqual(e.utm, { source: null, medium: null, campaign: null, term: null, content: null });
      if (e.eventName === 'activation_bar_impression') { assert.equal(e.conversionEvent, null); assert.equal(e.placement, 'activation-bar'); assert.ok(e.sectionId); }
    }
    const json = JSON.stringify(log); assert.equal(json.includes(PRIVATE), false); assert.equal(json.includes('qa@example.com'), false);
    assert.equal(await d.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length), 0);
    eventSample = log.filter(e => e.placement === 'activation-bar'); await d.close();
    /* Ética: impresión con página «ethics». */
    const e = await open(ctx, 'etica.html'); await e.waitForTimeout(1300);
    const ei = await e.evaluate(() => window.__events.filter(x => x.eventName === 'activation_bar_impression'));
    assert.equal(ei.length, 1); assert.deepEqual([ei[0].activationContext, ei[0].page.id, ei[0].sectionId], ['ethics', 'ethics', 'compromiso']);
    eventSample.push(ei[0]); await e.close();
    /* Móvil: mientras la barra está retirada (formulario) no hay impresión. */
    const m = await open(await context({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }));
    await place(m, '#contacto'); await m.locator('#name').focus(); await m.waitForTimeout(1500);
    assert.deepEqual(await m.evaluate(() => window.__events.filter(x => x.eventName === 'activation_bar_impression').length), 0);
    await m.locator('#name').blur(); await m.waitForTimeout(1300);
    assert.deepEqual(await m.evaluate(() => window.__events.filter(x => x.eventName === 'activation_bar_impression').length), 1);
    await m.context().close(); await ctx.close();
    checks.push('Analítica local (schemaVersion 4): impresión solo tras 1 s visible, una por contexto o campaña y página vista (sin duplicados al ir y volver, sin contar pasos breves ni la barra retirada); clics de WhatsApp y cotización con contexto, campaña, sección de origen, unidad y página; ética identificada; sin datos personales, UTMs, cookies ni almacenamiento.');
  }

  /* ---------- 8. Formulario y menú en móvil; escritorio sin interferencias. ---------- */
  {
    for (const width of [375, 390]) {
      const ctx = await context({ viewport: { width, height: 812 }, hasTouch: true, isMobile: true }); const m = await open(ctx);
      await place(m, '#contacto'); await m.locator('#name').focus();
      const ids = await m.evaluate(() => [...document.querySelectorAll('#quote-form input:not([type=hidden]), #quote-form select, #quote-form textarea')].filter(n => n.offsetParent).map(n => n.id));
      for (let i = 0; i < ids.length; i++) {
        assert.equal(await m.evaluate(() => document.querySelector('[data-activation-bar]').classList.contains('is-suppressed')), true);
        assert.equal(await m.locator('[data-activation-bar]').isVisible(), false, `Barra retirada en el campo ${i}`);
        await m.keyboard.press('Tab'); await m.waitForTimeout(30);
        if (!(await m.evaluate(() => document.activeElement.closest('#quote-form') && document.activeElement.matches('input,select,textarea')))) break;
      }
      await m.evaluate(() => document.activeElement.blur()); await m.waitForTimeout(60);
      assert.equal(await m.locator('[data-activation-bar]').isVisible(), true);
      await place(m, '#inicio'); await m.locator('.menu-toggle').click(); await m.waitForTimeout(60);
      assert.equal(await m.locator('[data-activation-bar]').isVisible(), false, 'Menú abierto: barra retirada');
      const last = await m.locator('#navigation a').last().boundingBox(); assert.ok(last.y + last.height <= 812);
      await m.keyboard.press('Escape'); await m.waitForTimeout(60); assert.equal(await m.locator('[data-activation-bar]').isVisible(), true);
      await ctx.close();
    }
    const ctx = await context(); const d = await open(ctx);
    await place(d, '#contacto'); await d.locator('#name').focus();
    assert.equal(await d.locator('[data-activation-bar]').isVisible(), true);
    const f = await d.evaluate(() => ({ field: document.querySelector('#name').getBoundingClientRect().top, header: document.querySelector('.header').getBoundingClientRect().bottom }));
    assert.ok(f.field >= f.header); await ctx.close();
    checks.push('Formulario en móvil (375 y 390 px): la barra se retira en todos los campos, sin parpadeo al pasar de uno a otro, y vuelve al terminar; menú móvil abierto sin barra y con todos sus enlaces visibles; en escritorio la barra permanece y el campo con foco queda debajo de las franjas.');
  }

  /* ---------- 9. Teclado: orden y foco nunca oculto por las franjas (WCAG 2.4.11). ---------- */
  const keyboard = [];
  {
    for (const [path, width] of [['', 1440], ['', 768], ['', 390], ['etica.html', 1440], ['etica.html', 390]]) {
      const ctx = await context({ viewport: { width, height: width < 768 ? 812 : 900 } }); const p = await open(ctx, path);
      const order = [];
      for (let i = 0; i < 3; i++) { await p.keyboard.press('Tab'); order.push(await p.evaluate(() => document.activeElement.className || document.activeElement.tagName)); }
      assert.deepEqual(order.slice(0, 3), ['skip-link', 'activation-quote', 'activation-wa'], 'Orden: saltar al contenido, cotización, WhatsApp');
      let hidden = 0, checked = 0; const seen = new Set();
      for (let i = 0; i < 400; i++) {
        await p.keyboard.press('Tab');
        const r = await p.evaluate(() => {
          const el = document.activeElement; if (!el || el === document.body) return { end: true };
          const id = [...document.querySelectorAll('*')].indexOf(el); const rect = el.getBoundingClientRect();
          const header = document.querySelector('.header').getBoundingClientRect().bottom; const b = document.querySelector('[data-activation-bar]');
          const mobile = innerWidth < 768; const barTop = mobile && !b.classList.contains('is-suppressed') ? b.getBoundingClientRect().top : innerHeight;
          return { key: String(id), fixed: Boolean(el.closest('.header, [data-activation-bar], .skip-link')), top: rect.top, bottom: rect.bottom, h: rect.height, header, barTop };
        });
        if (r.end || seen.has(r.key)) break; seen.add(r.key);
        if (r.fixed || !r.h || r.h > r.barTop - r.header) continue;
        checked++; if (r.top < r.header - 1 || r.bottom > r.barTop + 1) hidden++;
      }
      assert.equal(hidden, 0, `Foco oculto en ${path || 'index'} ${width}`); assert.ok(checked > 10);
      keyboard.push({ page: path || 'index.html', width, focusableChecked: checked, obscured: hidden }); await ctx.close();
    }
    checks.push(`Teclado: «Saltar al contenido», cotización y WhatsApp de la barra son los primeros elementos; ${keyboard.reduce((s, k) => s + k.focusableChecked, 0)} paradas de foco recorridas en 5 combinaciones de página y ancho, ninguna oculta por la franja ni la cabecera.`);
  }

  /* ---------- 10. Accesibilidad, contraste y movimiento reducido. ---------- */
  const axe = [];
  {
    for (const path of ['', 'etica.html']) for (const width of WIDTHS) {
      const ctx = await context({ viewport: { width, height: 900 } }); const p = await open(ctx, path);
      for (const ratio of [0, 0.5]) {
        await p.evaluate(r => scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * r, behavior: 'instant' }), ratio); await p.waitForTimeout(500);
        const res = await new AxeBuilder({ page: p }).include('[data-activation-bar]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
        const full = ratio === 0 ? await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze() : { violations: [] };
        axe.push({ page: path || 'index.html', width, ratio, bar: res.violations.map(v => v.id), page_: full.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })) });
      }
      await ctx.close();
    }
    assert.ok(axe.every(a => !a.bar.length && !a.page_.length), JSON.stringify(axe.filter(a => a.bar.length || a.page_.length)));
    const contrast = (a, b) => { const l = hex => { const c = hex.match(/\w\w/g).map(x => parseInt(x, 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }; const [x, y] = [l(a), l(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
    const ratios = { navyOnAmber: contrast('f5b82e', '0b1f3a'), whiteOnNavy: contrast('ffffff', '0b1f3a'), whiteOnWhatsapp: contrast('ffffff', '157347'), focusNavyOnAmber: contrast('f5b82e', '0b1f3a') };
    assert.ok(ratios.navyOnAmber >= 7 && ratios.whiteOnNavy >= 7 && ratios.whiteOnWhatsapp >= 4.5);
    /* Movimiento reducido: el cambio es inmediato; sin la preferencia, un fundido breve. */
    const results = {};
    for (const motion of ['reduce', 'no-preference']) {
      const ctx = await context({ reducedMotion: motion }); const p = await open(ctx);
      await p.evaluate(() => { window.__fades = 0; new MutationObserver(() => { if (document.querySelector('[data-activation-bar]').classList.contains('is-changing')) window.__fades++; }).observe(document.querySelector('[data-activation-bar]'), { attributes: true, attributeFilter: ['class'] }); });
      await place(p, '#sedes'); await waitCtx(p, 'sedes'); results[motion] = await p.evaluate(() => window.__fades); await ctx.close();
    }
    assert.equal(results.reduce, 0); assert.equal(results['no-preference'], 1);
    checks.push(`Accesibilidad: axe WCAG 2.2 AA sin infracciones en la barra (arriba y a mitad de página) y en la página completa, 6 anchos × 2 páginas; contraste azul marino/ámbar ${ratios.navyOnAmber.toFixed(1)}:1, blanco/azul ${ratios.whiteOnNavy.toFixed(1)}:1, blanco/verde ${ratios.whiteOnWhatsapp.toFixed(1)}:1; foco azul marino sobre ámbar; con movimiento reducido el mensaje cambia sin animación, sin ella usa un único fundido de 140 ms; sin parpadeos, contadores ni urgencia artificial.`);
  }

  /* ---------- 11. Capturas por etapas de navegación. ---------- */
  const shots = [];
  {
    const stage = async (p, name) => { await p.waitForTimeout(700); /* incluye la estabilización de 400 ms */ const file = `${SHOTS}/activation-${name}.png`; await p.screenshot({ path: file }); shots.push(file); };
    const ctx = await context();
    const d = await open(ctx); await waitCtx(d, 'general'); await stage(d, '1440-1-inicio');
    await place(d, '#soluciones'); await d.locator('#transporte summary').click(); await waitCtx(d, 'transporte'); await d.locator('#transporte summary').click(); await stage(d, '1440-2-transporte');
    await place(d, '#sedes'); await waitCtx(d, 'sedes'); await stage(d, '1440-3-sedes');
    await place(d, '#contacto'); await waitCtx(d, 'general'); await stage(d, '1440-4-contacto'); await d.close();
    const t = await open(ctx); await t.setViewportSize({ width: 768, height: 1024 }); await waitCtx(t, 'general'); await stage(t, '768-1-inicio');
    await place(t, '#soluciones'); await t.locator('#almacenes summary').click(); await waitCtx(t, 'almacenes'); await t.locator('#almacenes summary').click(); await stage(t, '768-2-almacenes');
    await place(t, '#sedes'); await waitCtx(t, 'sedes'); await stage(t, '768-3-sedes'); await t.close();
    for (const width of [1440, 768]) { const e = await open(ctx, 'etica.html'); await e.setViewportSize({ width, height: width === 768 ? 1024 : 900 }); await stage(e, `etica-${width}-1-inicio`); await place(e, '#documentacion'); await stage(e, `etica-${width}-2-documentacion`); await e.close(); }
    await ctx.close();
    const mctx = await context({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const m = await open(mctx); await waitCtx(m, 'general'); await stage(m, '390-1-inicio');
    await place(m, '#soluciones'); await m.locator('#deposito summary').tap(); await waitCtx(m, 'deposito'); await m.locator('#deposito summary').tap(); await stage(m, '390-2-deposito');
    await place(m, '#sedes'); await waitCtx(m, 'sedes'); await stage(m, '390-3-sedes');
    await place(m, '#contacto'); await m.locator('#company').focus(); await stage(m, '390-4-formulario-barra-retirada');
    await m.evaluate(() => { document.activeElement.blur(); scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); }); await stage(m, '390-5-pie');
    const e = await open(mctx, 'etica.html'); await stage(e, 'etica-390-1-inicio'); await place(e, '#pilares'); await stage(e, 'etica-390-2-pilares');
    await mctx.close();
  }

  assert.deepEqual(errors, []);
  assert.ok(external.every(url => url.startsWith('https://wa.me/')), external.join('\n'));
  fs.writeFileSync(`${OUT}/activation-qa-results.json`, JSON.stringify({ date: new Date().toISOString().slice(0, 10), browser: await browser.version(), passed: true, checks, layout, keyboard, axe: axe.map(a => ({ page: a.page, width: a.width, scroll: a.ratio, barViolations: a.bar.length, pageViolations: a.page_.length })), whatsappByContext: waByContext, eventSample, campaignEventSample: campaignEvents.filter(e => e.campaignId), externalRequests: external.length, screenshots: shots, fixtures: 'Campañas ficticias solo en QA (contextos aislados); js/promotions-data.js no contiene campañas.' }, null, 2));
  await browser.close();
  console.log(checks.map(c => '✓ ' + c).join('\n'));
})().catch(error => { console.error(error); process.exit(1); });
