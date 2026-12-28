/* QA de conversión, canales, analítica local y video bajo demanda.
   WhatsApp se intercepta localmente (ningún mensaje se envía). El video de sede es un
   fixture ficticio inyectado solo en esta prueba; el catálogo entregado no contiene videos. */
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const config = require('../js/config.js');
const BASE = 'http://127.0.0.1:4173';
const PRIVATE = 'PRIVATE_QA_DO_NOT_CAPTURE';
const text = href => new URL(href).searchParams.get('text');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const checks = []; const errors = [];
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  const external = []; context.on('request', r => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) external.push(r.url()); });
  await context.route('https://wa.me/**', r => r.fulfill({ contentType: 'text/plain', body: 'QA: navegación interceptada, sin envío.' }));
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => {
    window.__events = []; document.addEventListener('chancay:commercial', e => window.__events.push(e.detail));
    window.addEventListener('click', e => { if (e.target.closest?.('a[href^="tel:"],a[href^="mailto:"]')) e.preventDefault(); }, true);
  });
  await page.goto(`${BASE}/?utm_source=${PRIVATE}`);
  const events = () => page.evaluate(() => window.__events);
  const popup = async locator => { const next = context.waitForEvent('page'); await locator.click(); const tab = await next; await tab.waitForLoadState(); await tab.close(); };

  /* 1. La barra comercial sustituye al botón flotante; WhatsApp siempre accesible. */
  assert.equal(await page.locator('.wa-float').count(), 0);
  const fab = page.locator('[data-activation-whatsapp]');
  assert.equal(await fab.isVisible(), true);
  assert.equal(text(await fab.getAttribute('href')), config.whatsappMessages.general);
  await page.evaluate(() => window.scrollTo(0, document.querySelector('.hero').offsetHeight + 400)); await page.waitForTimeout(700);
  assert.equal(await fab.isVisible(), true);
  assert.equal(text(await fab.getAttribute('href')), config.whatsappMessages.general);
  assert.match(await fab.getAttribute('aria-label'), /WhatsApp/);
  checks.push('Sin botón flotante independiente: WhatsApp de la barra comercial visible desde la portada y tras ella, con mensaje general y nombre accesible.');

  /* 2. Mensajes contextuales y general. */
  for (const [id, message] of Object.entries(config.whatsappMessages.units)) assert.equal(text(await page.locator(`.unit-card [data-wa-context="units.${id}"]`).getAttribute('href')), message);
  assert.equal(text(await page.locator('[data-wa-context="units.transporte"]').getAttribute('href')), 'Hola, estoy interesado en el servicio de transporte de carga de Chancay Logistic. Me gustaría solicitar información y una cotización.');
  assert.equal(text(await page.locator('.locations-toolbar [data-wa-context="sedes"]').getAttribute('href')), config.whatsappMessages.sedes);
  for (const link of await page.locator('[data-company-link="whatsapp"][data-wa-context="general"]').all()) assert.equal(text(await link.getAttribute('href')), config.whatsappMessages.general);
  assert.match(text(await page.locator('#site-context [data-wa-context="site"]').getAttribute('href')), /Sede Ate de Chancay Logistic/);
  await page.locator('[data-site="chorrillos"]').click();
  assert.match(text(await page.locator('#site-context [data-wa-context="site"]').getAttribute('href')), /Sede Chorrillos de Chancay Logistic/);
  const solutionMessage = text(await page.locator('[data-solution-whatsapp="storage"]').getAttribute('href'));
  assert.ok(solutionMessage.startsWith('Hola, estoy interesado en una solución de almacenamiento'));
  checks.push('Mensajes por unidad (incluido el ejemplo de Marketing para transporte), sedes, cada sede y soluciones; mensaje general en portada, contacto, pie y barra comercial.');

  /* 3. Sin datos no confirmados ni estados «próximamente». */
  /* Redes oficiales (Linktree): 6 en el pie («Síguenos»), 3 iconos en la cabecera ≥1280 px; enlaces seguros y etiquetados. */
  { const social = await page.locator('footer [data-company-social]').evaluateAll(as => as.map(a => [a.dataset.companySocial, a.target, a.rel, a.getAttribute('aria-label'), a.href]));
    assert.deepEqual(social.map(s => s[0]), ['instagram', 'linkedin', 'facebook', 'youtube', 'tiktok', 'whatsapp-channel']);
    for (const [, target, rel, label, href] of social) { assert.equal(target, '_blank'); assert.equal(rel, 'noopener noreferrer'); assert.match(label, /de Chancay Logistic \(nueva pestaña\)$/); assert.match(href, /^https:\/\/www\.(instagram|linkedin|facebook|youtube|tiktok|whatsapp)\.com\//); }
    assert.equal(await page.locator('footer .footer-social h2').innerText(), 'Síguenos');
    assert.deepEqual(await page.locator('.header-social a').evaluateAll(as => as.filter(a => a.offsetParent).map(a => a.dataset.companySocial)), ['instagram', 'linkedin', 'facebook', 'youtube', 'tiktok', 'whatsapp-channel'], 'Todas en cabecera ≥1440 px');
    await page.setViewportSize({ width: 1366, height: 900 });
    assert.deepEqual(await page.locator('.header-social a').evaluateAll(as => as.filter(a => a.offsetParent).map(a => a.dataset.companySocial)), ['instagram', 'linkedin', 'facebook'], 'Solo las principales entre 1280 y 1439 px');
    await page.setViewportSize({ width: 1440, height: 900 }); }
  assert.equal(await page.locator('.site-play, video').count(), 0);
  assert.equal(/pr[oó]ximamente/i.test(await page.locator('body').innerText()), false);
  assert.equal(await page.locator('#site-context .site-media img').count(), 1);
  assert.equal(await page.locator('.channel-card').count(), 3);
  checks.push('Redes sociales oficiales publicadas (6 en el pie, 3 iconos en cabecera de escritorio) con target _blank y rel noopener noreferrer; sin video oficial solo se muestra la fotografía, sin botones inactivos ni mensajes de «próximamente».');

  /* 4. Analítica local: eventos, contexto, sin duplicados ni datos personales. */
  await popup(fab);
  await popup(page.locator('.unit-card [data-wa-context="units.transporte"]'));
  await popup(page.locator('#site-context [data-wa-context="site"]'));
  await page.locator('.channel-card[data-company-link="phone"]').click();
  await page.locator('.channel-card[data-company-link="email"]').click();
  await page.locator('#transporte summary').click();
  await page.locator('[data-unit="almacenes"][data-quote-cta]').click();
  assert.equal(await page.locator('#service').inputValue(), 'Almacenes');
  await page.locator('.header [data-quote-cta]').click();
  await page.evaluate(() => { const a = document.querySelector('.unit-card [data-wa-context="units.aduanas"]'); a.addEventListener('click', e => e.preventDefault()); a.click(); a.click(); });
  await page.locator('#name').fill(PRIVATE); await page.locator('#company').fill(PRIVATE); await page.locator('#email').fill('qa@example.com'); await page.locator('#phone').fill('999999999');
  await page.locator('#service').selectOption('Transporte'); await page.locator('#message').fill(PRIVATE); await page.locator('#consent').check();
  await page.locator('.submit').click(); assert.match(await page.locator('#form-status').innerText(), /Tu solicitud está lista/);
  { const links = await page.locator('#form-status a').evaluateAll(as => as.map(a => [a.textContent, a.href, a.target]));
    assert.equal(links.length, 2); assert.match(links[0][1], /^mailto:jefecomercial@chancaylogistic\.com\.pe\?subject=/); assert.match(decodeURIComponent(links[0][1]), /Servicio de interés: Transporte/);
    assert.match(links[1][1], /^https:\/\/wa\.me\/51981317823\?text=/); assert.equal(links[1][2], '_blank'); assert.match(decodeURIComponent(links[1][1]), /Teléfono: 999999999/); }
  const log = await events();
  const find = (name, test = () => true) => log.filter(e => e.eventName === name && test(e));
  assert.equal(find('whatsapp_clicked', e => e.placement === 'activation-bar' && e.activationContext !== null).length, 1);
  assert.equal(find('whatsapp_clicked', e => e.unitId === 'transporte' && e.businessUnitId === 'transport' && e.messageContext === 'units.transporte').length, 1);
  assert.equal(find('whatsapp_clicked', e => e.siteId === 'chorrillos' && e.messageContext === 'site').length, 1);
  assert.equal(find('whatsapp_clicked', e => e.unitId === 'aduanas').length, 1, 'Doble clic deduplicado');
  assert.equal(find('contact_channel_clicked', e => e.channel === 'phone' && e.placement === 'contacto').length, 1);
  assert.equal(find('contact_channel_clicked', e => e.channel === 'email').length, 1);
  assert.equal(find('service_interest', e => e.unitId === 'transporte').length, 1);
  assert.equal(find('quote_clicked', e => e.unitId === 'almacenes' && e.channel === 'quote').length, 1);
  assert.equal(find('quote_submitted', e => e.unitId === 'transporte' && e.conversionEvent === 'quote_submitted').length, 1);
  for (const e of log) { assert.equal(e.schemaVersion, 4); assert.equal(e.leadStatus, 'unconfirmed'); assert.deepEqual(e.utm, { source: null, medium: null, campaign: null, term: null, content: null }); }
  assert.equal(JSON.stringify(log).includes(PRIVATE), false); assert.equal(JSON.stringify(log).includes('qa@example.com'), false);
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length), 0);
  assert.equal(external.filter(url => !url.startsWith('https://wa.me/')).length, 0);
  assert.equal(external.length, 3);
  checks.push('Eventos locales de WhatsApp (barra comercial, unidad, sede), teléfono, correo, interés por servicio, cotización y envío por correo o WhatsApp del visitante (mensaje redactado, sin servidor); doble clic deduplicado; sin datos personales, UTMs, almacenamiento ni red externa (solo 3 navegaciones interceptadas por clic explícito).');
  const eventsSample = log;

  /* 5. Responsive: barra inferior en móvil, WhatsApp solo icono, carril de soluciones, sin desbordes. */
  const mobile = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const m = await mobile.newPage(); m.on('pageerror', e => errors.push(e.message));
  await m.goto(BASE); await m.evaluate(() => window.scrollTo(0, 1600));
  const box = await m.locator('[data-activation-whatsapp]').boundingBox(); assert.ok(box.width >= 44 && box.height >= 44 && box.y + box.height <= 844);
  assert.equal(await m.locator('.activation-wa-label').evaluate(n => getComputedStyle(n).clipPath), 'inset(50%)');
  assert.ok(await m.locator('.integrated-rest').evaluate(n => n.scrollWidth > n.clientWidth));
  await m.locator('#name').focus(); await m.waitForTimeout(250); assert.equal(await m.locator('[data-activation-bar]').isVisible(), false);
  await m.locator('#name').blur(); await m.waitForFunction(() => !document.querySelector('[data-activation-bar]').classList.contains('is-suppressed')); assert.equal(await m.locator('[data-activation-bar]').isVisible(), true);
  const overflow = [];
  for (const width of [375, 390, 768, 1024, 1440, 1920]) { await m.setViewportSize({ width, height: 900 }); await m.waitForTimeout(100); overflow.push(await m.evaluate(() => document.documentElement.scrollWidth - innerWidth)); }
  assert.deepEqual(overflow, [0, 0, 0, 0, 0, 0]);
  checks.push('Móvil: barra comercial inferior con WhatsApp de 44 px solo icono y nombre accesible, retirada al escribir en el formulario; carril horizontal de soluciones; sin desborde horizontal en 6 anchos.');

  /* 6. Accesibilidad con el botón flotante visible. */
  const axeResults = [];
  for (const [p, width] of [[m, 390], [page, 1440]]) {
    await p.setViewportSize({ width, height: 900 }); await p.evaluate(() => window.scrollTo(0, 1600)); await p.waitForTimeout(300);
    const axe = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    axeResults.push({ width, violations: axe.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })) });
  }
  assert.ok(axeResults.every(r => !r.violations.length), JSON.stringify(axeResults));
  checks.push('axe WCAG 2.2 AA sin infracciones en 390 y 1440 px con la barra comercial visible.');
  await mobile.close();

  /* 7. Video de sede con fixture ficticio: portada, carga bajo demanda, eventos únicos. */
  const video = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  await video.route('**/js/sites-data.js', async r => { const response = await r.fetch(); await r.fulfill({ response, body: (await response.text()) + `;Object.assign(CHANCAY_SITES[0],{video:{title:'QA video ficticio',duration:'PT1M5S',sources:[{src:'assets/video/qa-not-real.webm',type:'video/webm'}]}});Object.assign(CHANCAY_SITES[1],{video:{title:'QA externo no permitido',sources:[{src:'https://example.com/x.mp4',type:'video/mp4'}]}});` }); });
  const videoRequests = []; video.on('request', r => { if (/\.(webm|mp4)/.test(r.url())) videoRequests.push(r.url()); });
  const v = await video.newPage(); await v.addInitScript(() => { window.__events = []; document.addEventListener('chancay:commercial', e => window.__events.push(e.detail)); });
  await v.goto(BASE); await v.locator('#sedes').scrollIntoViewIfNeeded(); await v.waitForTimeout(300);
  assert.equal(videoRequests.length, 0, 'Sin descarga antes del clic');
  const play = v.locator('.site-play'); assert.equal(await play.count(), 1); assert.match(await play.getAttribute('aria-label'), /QA video ficticio, 1 min 5 s/);
  await play.click();
  const element = v.locator('#site-context video');
  assert.equal(await element.getAttribute('preload'), 'none'); assert.equal(await element.evaluate(n => n.controls && !n.autoplay && !n.loop), true);
  await element.evaluate(n => { for (const type of ['play', 'play', 'ended', 'ended']) n.dispatchEvent(new Event(type)); });
  const videoEvents = await v.evaluate(() => window.__events.filter(e => e.eventName.startsWith('site_video')));
  assert.deepEqual(videoEvents.map(e => `${e.eventName}:${e.siteId}`), ['site_video_played:ate', 'site_video_completed:ate']);
  await v.locator('[data-site="chorrillos"]').click(); assert.equal(await v.locator('.site-play').count(), 0);
  assert.equal(await v.locator('#site-context .site-media img').count(), 1);
  assert.ok(videoRequests.every(url => url.startsWith(BASE + '/assets/video/')));
  await video.close();
  checks.push('Video por sede: portada con botón y duración, sin precarga ni descarga antes del clic, sin autoplay; play/ended contados una vez por sede; fuentes externas rechazadas (solo foto).');

  assert.deepEqual(errors, []);
  fs.writeFileSync('docs/qa/conversion-qa-results.json', JSON.stringify({ date: '2026-12-16', browser: await browser.version(), passed: true, checks, axe: axeResults, events: eventsSample, videoFixture: 'Ficticio, solo en QA; el catálogo entregado no contiene videos.' }, null, 2));
  await browser.close(); console.log(checks.map(c => '✓ ' + c).join('\n'));
})().catch(error => { console.error(error); process.exit(1); });
