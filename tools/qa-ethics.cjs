/* Draft 01.5: QA de la página de Ética y Protección de la Información.
   Los documentos, certificaciones y canales «ficticios» solo existen como fixtures en esta
   prueba (interceptando js/ethics-data.js); el catálogo entregado no los contiene. */
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const config = require('../js/config.js');
const data = require('../js/ethics-data.js');
const BASE = 'http://127.0.0.1:4173';
const OUT = 'docs/draft-01.6';
const PRIVATE = 'PRIVATE_QA_DO_NOT_CAPTURE';
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const checks = []; const errors = [];
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  const external = []; context.on('request', r => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) external.push(r.url()); });
  await context.route('https://wa.me/**', r => r.fulfill({ contentType: 'text/plain', body: 'QA: interceptado.' }));
  await context.route('https://www.chancaylogistic.com.pe/**', r => r.fulfill({ contentType: 'text/plain', body: 'QA: web oficial interceptada.' }));
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => {
    window.__events = []; document.addEventListener('chancay:commercial', e => window.__events.push(e.detail));
    window.addEventListener('click', e => { if (e.target.closest?.('a[href^="tel:"],a[href^="mailto:"]')) e.preventDefault(); }, true);
  });

  /* 1. Navegación entre páginas. */
  await page.goto(BASE);
  assert.equal(await page.locator('#navigation a[href="etica.html"]').innerText(), 'Ética y datos');
  assert.equal(await page.locator('footer a[href="etica.html"]').count(), 1);
  await page.locator('#navigation a[href="etica.html"]').click(); await page.waitForURL('**/etica.html');
  assert.equal((await page.locator('h1').textContent()).replace(/\s+/g, ' ').trim(), 'Nuestro compromiso: Ética, transparencia y seguridad');
  assert.equal(await page.locator('#navigation a[aria-current="page"]').innerText(), 'Ética y datos');
  assert.equal(await page.locator('footer a[aria-current="page"]').innerText(), 'Ética y datos');
  const targets = await page.evaluate(() => [...document.querySelectorAll('a[href^="index.html"], a[href^="#"]')].map(a => a.getAttribute('href')));
  assert.ok(targets.length >= 20);
  for (const href of [...new Set(targets)]) {
    if (href.startsWith('#')) { assert.ok(await page.locator(href).count(), `Ancla ${href}`); continue; }
    const hash = href.split('#')[1];
    if (hash) assert.ok(await page.evaluate(async h => { const html = await (await fetch('index.html')).text(); return new DOMParser().parseFromString(html, 'text/html').getElementById(h) !== null; }, hash), `Destino ${href}`);
  }
  await page.locator('#navigation a[href="index.html#sedes"]').click(); await page.waitForURL('**/index.html#sedes');
  assert.ok(await page.locator('#sedes').isVisible());
  await page.goto(`${BASE}/etica.html`); await page.locator('.ethics-contact [data-quote-cta]').click(); await page.waitForURL('**/index.html#contacto');
  assert.ok(await page.locator('#quote-form').isVisible());
  await page.goto(`${BASE}/etica.html`); await page.locator('.breadcrumb a').click(); await page.waitForURL(url => url.pathname.endsWith('/index.html'));
  checks.push(`Menú y pie: «Ética y datos» en ambas páginas, aria-current en la página activa; ${new Set(targets).size} enlaces internos de etica.html con destino existente; regreso a sedes, contacto e inicio.`);

  /* 2. Solo información confirmada. */
  await page.goto(`${BASE}/etica.html`);
  assert.equal(await page.locator('.pillar-card').count(), 3);
  assert.deepEqual(await page.locator('.pillar-card h3').allInnerTexts(), ['Ética e integridad', 'Protección de la información', 'Valores y cumplimiento corporativo']);
  for (const link of await page.locator('.pillar-source a').all()) { assert.match(await link.getAttribute('href'), /^https:\/\/www\.chancaylogistic\.com\.pe\//); assert.equal(await link.getAttribute('rel'), 'noopener'); }
  assert.equal(await page.locator('.doc-row').count(), 1);
  const doc = page.locator('[data-document-id="privacy-policy"]');
  assert.equal(await doc.getAttribute('href'), 'https://www.chancaylogistic.com.pe/politicas-de-privacidad/'); assert.equal(await doc.getAttribute('target'), '_blank');
  assert.equal(await page.locator('[data-ethics-section="certifications"]').isVisible(), false);
  assert.equal(await page.locator('[data-ethics-section="channel"]').isVisible(), false);
  const body = await page.locator('main').innerText();
  for (const forbidden of [/c[oó]digo de [eé]tica/i, /seguridad de la informaci[oó]n/i, /pr[oó]ximamente/i, /pendiente/i, /certificad[oa]s?\b/i, /almaceneslima/i, /Javier Prado/i]) assert.equal(forbidden.test(body), false, `Texto no confirmado: ${forbidden}`);
  assert.equal(await page.locator('a:not([href]), a[href=""], a[href="#"], a[aria-disabled="true"], button:disabled').count(), 0);
  assert.equal(await page.locator('.pillar-index a').count(), 4);
  const noJs = await browser.newContext({ javaScriptEnabled: false }); const s = await noJs.newPage(); await s.goto(`${BASE}/etica.html`);
  assert.equal(await s.locator('.pillar-card').count(), 3); assert.equal(await s.locator('.doc-row').count(), 1);
  assert.equal(await s.locator('[data-ethics-section="certifications"]').isVisible(), false);
  assert.match(await s.locator('.channel-card[data-company-link="whatsapp"]').getAttribute('href'), /^https:\/\/wa\.me\/51981317823\?text=/);
  assert.equal(await s.locator('#navigation a[aria-current="page"]').count(), 1); await noJs.close();
  checks.push('Tres pilares con fuente oficial enlazada; un único documento publicado (Política de Privacidad oficial); certificaciones, canal ético, Código de Ética y PSI ausentes; sin datos de contacto por ratificar, enlaces vacíos ni botones inactivos; mismo contenido sin JavaScript.');

  /* 3. Configuración administrable con fixtures (solo QA). */
  const fixture = async (patch) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    await ctx.route('**/js/ethics-data.js', async r => { const response = await r.fetch(); await r.fulfill({ response, body: (await response.text()) + `;(${patch})(CHANCAY_ETHICS);` }); });
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => { window.__events = []; document.addEventListener('chancay:commercial', e => window.__events.push(e.detail)); window.addEventListener('click', e => { if (e.target.closest?.('a')) e.preventDefault(); }, true); });
    await p.goto(`${BASE}/etica.html`); return { ctx, p };
  };
  const full = await fixture(`d => {
    Object.assign(d.documents[1], { confirmed: true, file: 'assets/documents/qa-codigo-ficticio.pdf', summary: 'QA', updatedAt: '2026-01-15', format: 'PDF' });
    Object.assign(d.documents[2], { confirmed: false, url: 'https://example.com/qa.pdf' });
    d.documents.push({ id: 'qa-http', type: 'policy', title: 'QA inseguro', url: 'http://example.com/x', confirmed: true });
    d.certifications.push(
      { id: 'qa-valid', standard: 'QA NORMA FICTICIA', issuer: 'QA Entidad', scope: 'QA', number: 'QA-1', validFrom: '2020-01-01', validUntil: '2099-01-01', url: 'https://example.com/qa', confirmed: true },
      { id: 'qa-expired', standard: 'QA VENCIDA', issuer: 'QA', validUntil: '2021-01-01', url: 'https://example.com/v', confirmed: true },
      { id: 'qa-unconfirmed', standard: 'QA SIN CONFIRMAR', issuer: 'QA', validUntil: '2099-01-01', url: 'https://example.com/u', confirmed: false });
    d.ethicsChannel = { type: 'email', value: 'qa-ficticio@example.com', title: 'Canal QA', description: 'QA', confidential: true, anonymous: null, owner: 'QA', confirmed: true };
  }`);
  assert.equal(await full.p.locator('.doc-row').count(), 2);
  assert.equal(await full.p.locator('[data-document-id="code-of-ethics"]').getAttribute('href'), 'assets/documents/qa-codigo-ficticio.pdf');
  assert.equal(await full.p.locator('[data-document-id="qa-http"], [data-document-id="infosec-policy"]').count(), 0);
  assert.deepEqual(await full.p.locator('.cert-card h4').allInnerTexts(), ['QA NORMA FICTICIA']);
  assert.ok(await full.p.locator('[data-ethics-section="certifications"]').isVisible());
  assert.equal(await full.p.locator('[data-ethics-channel="email"]').getAttribute('href'), 'mailto:qa-ficticio@example.com');
  assert.match(await full.p.locator('.ethics-channel').innerText(), /Confidencial/); assert.equal(/anónim/i.test(await full.p.locator('.ethics-channel').innerText()), false);
  await full.p.locator('[data-document-id="code-of-ethics"]').click(); await full.p.locator('[data-certification-id="qa-valid"]').click(); await full.p.locator('[data-ethics-channel]').click();
  const fe = await full.p.evaluate(() => window.__events);
  assert.ok(fe.some(e => e.eventName === 'document_opened' && e.documentId === 'code-of-ethics' && e.documentType === 'ethics-code'));
  assert.ok(fe.some(e => e.eventName === 'document_opened' && e.certificationId === 'qa-valid'));
  assert.ok(fe.some(e => e.eventName === 'ethics_channel_clicked' && e.conversionEvent === null));
  const axeFull = await new AxeBuilder({ page: full.p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  assert.deepEqual(axeFull.violations.map(v => v.id), []);
  await full.p.locator('#documentacion').screenshot({ path: `${OUT}/screenshots/etica-fixture-NOT-REAL.png` });
  await full.ctx.close();
  const empty = await fixture(`d => { d.documents.forEach(x => { x.confirmed = false; }); }`);
  assert.equal(await empty.p.locator('#documentacion').isVisible(), false);
  assert.equal(await empty.p.locator('.pillar-index a').count(), 3); await empty.ctx.close();
  checks.push('Fixtures QA: documento local PDF publicado al confirmarse; no confirmados y URL http rechazados; certificación vigente visible, vencida y no confirmada ocultas; canal ético con solo las características declaradas; sin documentos, la sección y su entrada del índice desaparecen; eventos document_opened y ethics_channel_clicked (no conversión); axe sin infracciones con todo el contenido.');

  /* 4. Canales comerciales, barra comercial y analítica en etica.html. */
  await page.goto(`${BASE}/etica.html?utm_source=${PRIVATE}`);
  assert.equal(await page.locator('.wa-float').count(), 0);
  await page.evaluate(() => window.scrollTo(0, 900));
  const wa = page.locator('.channel-card[data-company-link="whatsapp"]');
  assert.equal(new URL(await wa.getAttribute('href')).searchParams.get('text'), config.whatsappMessages.general);
  assert.equal(await page.locator('.channel-card[data-company-link="phone"]').getAttribute('href'), 'tel:+51981317823');
  assert.equal(await page.locator('.channel-card[data-company-link="email"]').getAttribute('href'), 'mailto:jefecomercial@chancaylogistic.com.pe');
  const popup = async l => { const next = context.waitForEvent('page'); await l.click(); const t = await next; await t.waitForLoadState(); await t.close(); };
  await popup(wa); await popup(page.locator('[data-activation-whatsapp]')); await page.locator('.channel-card[data-company-link="phone"]').click();
  await popup(doc);
  const ev = await page.evaluate(() => window.__events);
  assert.ok(ev.some(e => e.eventName === 'whatsapp_clicked' && e.placement === 'contacto-etica'));
  assert.ok(ev.some(e => e.eventName === 'whatsapp_clicked' && e.placement === 'activation-bar' && e.activationContext === 'ethics' && e.messageContext === 'general'));
  assert.ok(ev.some(e => e.eventName === 'contact_channel_clicked' && e.channel === 'phone'));
  assert.ok(ev.some(e => e.eventName === 'document_opened' && e.documentId === 'privacy-policy'));
  for (const e of ev) { assert.deepEqual(e.page, { id: 'ethics', path: '/etica.html' }); assert.equal(e.leadStatus, 'unconfirmed'); }
  assert.equal(JSON.stringify(ev).includes(PRIVATE), false);
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length), 0);
  assert.ok(external.every(url => url.startsWith('https://wa.me/') || url.startsWith('https://www.chancaylogistic.com.pe/')));
  checks.push('etica.html: tarjetas WhatsApp (mensaje general), teléfono y correo; WhatsApp de la barra comercial con mensaje general; eventos con página «ethics», ubicación y sin datos personales, UTMs ni almacenamiento; red externa solo por clic explícito (interceptada).');

  /* 5. Responsive, accesibilidad y capturas. */
  const responsive = [];
  fs.mkdirSync(`${OUT}/screenshots`, { recursive: true });
  const mobile = await browser.newContext({ reducedMotion: 'reduce' }); const m = await mobile.newPage(); m.on('pageerror', e => errors.push(e.message));
  for (const width of [375, 390, 768, 1024, 1440, 1920]) {
    await m.setViewportSize({ width, height: 900 }); await m.goto(`${BASE}/etica.html`);
    for (const image of await m.locator('img').all()) { await image.scrollIntoViewIfNeeded(); await image.evaluate(n => n.decode().catch(() => {})); }
    await m.evaluate(() => window.scrollTo(0, 0)); await m.waitForTimeout(150);
    const layout = await m.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight, h1: document.querySelectorAll('h1').length, broken: [...document.images].filter(i => !i.complete || !i.naturalWidth).length }));
    assert.equal(layout.scrollWidth, width); assert.equal(layout.h1, 1); assert.equal(layout.broken, 0);
    assert.ok(await m.locator('.breadcrumb').isVisible()); assert.ok(await m.locator('.pillar-index').isVisible());
    const axe = await new AxeBuilder({ page: m }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    responsive.push({ width, height: layout.height, axeViolations: axe.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })) });
    await m.screenshot({ path: `${OUT}/screenshots/etica-${width}.png`, fullPage: true });
  }
  assert.ok(responsive.every(r => !r.axeViolations.length), JSON.stringify(responsive));
  await m.setViewportSize({ width: 390, height: 844 }); await m.goto(`${BASE}/etica.html`);
  await m.locator('.menu-toggle').click(); assert.ok(await m.locator('#navigation a[href="etica.html"]').isVisible());
  await m.keyboard.press('Escape'); assert.equal(await m.locator('.menu-toggle').getAttribute('aria-expanded'), 'false');
  await m.emulateMedia({ reducedMotion: 'reduce' }); assert.equal(await m.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto');
  await mobile.close();
  checks.push('Seis anchos sin desbordes, imágenes rotas ni infracciones axe WCAG 2.2 AA; un h1; ruta e índice visibles en móvil; menú móvil y Escape; movimiento reducido.');

  assert.deepEqual(errors, []);
  fs.writeFileSync(`${OUT}/ethics-qa-results.json`, JSON.stringify({ date: '2026-12-16', browser: await browser.version(), passed: true, checks, responsive, events: ev, fixtures: 'Documentos, certificaciones y canal ficticios solo en QA; el catálogo entregado no los contiene.' }, null, 2));
  await browser.close(); console.log(checks.map(c => '✓ ' + c).join('\n'));
})().catch(error => { console.error(error); process.exit(1); });
