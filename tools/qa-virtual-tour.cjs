/* QA del recorrido virtual 3D (Drafts 01.8 y 01.8.1, área a la intemperie): auditoría de datos operativos en los recursos públicos,
   funciones del visor, integración comercial, responsive (375–1920), accesibilidad y respaldo sin WebGL.
   Requiere el servidor local (npm start). Capturas en docs/qa/screenshots/tour (fuera de git). */
const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const BASE = 'http://127.0.0.1:4173';
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs/qa/screenshots/tour');
const WIDTHS = [375, 390, 768, 1024, 1440, 1920];
const checks = []; const ok = name => { checks.push(name); console.log('  ✓ ' + name); };

/* 1. Auditoría estática: ningún recurso público contiene datos ni términos operativos. */
function audit() {
  const skip = new Set(['node_modules', '.git', 'docs', 'tools']);
  const files = [];
  (function walk(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { if (skip.has(e.name)) continue; const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else if (/\.(html|js|json|css|svg|txt|md)$/i.test(e.name)) files.push(p); } })(ROOT);
  const tourFiles = files.filter(f => /chorrillos-3|virtual-tour|models[\\/]/.test(f));
  const banned = [/MAESTRO/i, /\.xlsx/i, /DISPO-ALM/i, /disponib/i, /ocupad/i, /ocupaci/i, /\blibres?\b/i, /\bllena\b/i, /Intemperie [12]|"i[12]"/i, /\bvac[ií][oa]s?\b/i, /\b2[,.]?300\b/, /posiciones/i, /\baforo/i, /\bPP\b/, /Resaltar lo libre/i, /\bfree\b/, /\bocc\b/, /"cap"/, /"pc"|"po"|"pf"/, /Torre[oó]n|Caseta|Garita|vigilancia/i, /Puerta (norte|sur)/i, /SS\.HH/i, /Dep[oó]sito \d/i, /"af"|"note"|"util"|"mx"/, /16800|11200|14300|28,?000|13,?368|13,?400|\b5,?000 m/];
  const hits = [];
  for (const f of tourFiles) {
    const text = fs.readFileSync(f, 'utf8');
    for (const re of banned) { const m = text.match(re); if (m) hits.push(`${path.relative(ROOT, f)}: ${m[0]}`); }
  }
  assert.deepEqual(hits, [], 'Términos operativos en recursos públicos del recorrido:\n' + hits.join('\n'));
  ok(`auditoría de ${tourFiles.length} archivos públicos del recorrido: sin datos operativos`);
  const model = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/models/chorrillos-3/model.json'), 'utf8'));
  assert.deepEqual(Object.keys(model).sort(), ['areas', 'columns', 'extraRoofs', 'glass', 'marks', 'racks', 'ramps', 'roofs', 'schema', 'site', 'slabs', 'terrain', 'units', 'upper', 'vehicles', 'walls'].sort());
  for (const a of model.areas) assert.ok(Object.keys(a).every(k => ['id', 'kind', 'lv', 'c', 'b', 'p', 'tri', 'grade'].includes(k)), 'campo no permitido en ' + a.id);
  /* Intemperie: una sola zona, el lote exterior completo; sin subdivisiones derivadas de ocupación. */
  const yards = model.areas.filter(a => a.kind === 'yard');
  assert.equal(yards.length, 1, 'debe existir exactamente un área a la intemperie');
  assert.deepEqual(yards[0].p, [[[-151.6, 9.2, -3.4, 9.2, -3.4, 99.4, -151.6, 99.4]]], 'la zona debe ser el lote completo del plano');
  assert.ok(!model.areas.some(a => /^i\d/.test(a.id)) && !/"(load|cut|free|occ|cap)"/.test(JSON.stringify(model)));
  ok('intemperie: una única zona = lote exterior del plano, sin subdivisiones ni geometría derivada de ocupación');
  assert.ok(!('load' in model) && !('mob' in model) && !('cir' in model) && !('tow' in model) && !('lab' in model));
  ok('modelo: solo geometría en lista blanca (sin carga, ocupación, mobiliario, trazos ni seguridad)');
  const all = files.map(f => path.relative(ROOT, f));
  assert.ok(!all.some(f => /Disponibilidad|\.xlsx|\.dwg|\.pdf/i.test(f)), 'archivo original, Excel o plano en el sitio');
  ok('sin archivo original, Excel ni planos entre los recursos publicados');
}

(async () => {
  console.log('▶ qa-virtual-tour');
  audit();
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const errors = []; const external = [];
  const ctx = async (options = {}) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
    context.on('request', r => { const u = r.url(); if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:') && !u.startsWith('https://wa.me/')) external.push(u); }); // wa.me: solo por clic del visitante (interceptado)
    await context.route('https://wa.me/**', r => r.fulfill({ contentType: 'text/plain', body: 'QA' }));
    return context;
  };
  const watch = (page, label) => { page.on('pageerror', e => errors.push(`${label}: ${e.message}`)); page.on('console', m => { if (m.type() === 'error') errors.push(`${label}: ${m.text()}`); }); };
  const ready = page => page.waitForSelector('.tour-stage.is-ready', { timeout: 40000 });

  /* 2. Funciones del visor. */
  {
    const context = await ctx(); const page = await context.newPage(); watch(page, 'tour');
    await page.addInitScript(() => { window.__events = []; document.addEventListener('chancay:commercial', e => window.__events.push(e.detail)); });
    await page.goto(BASE + '/chorrillos-3.html'); await ready(page);
    assert.equal(await page.locator('h1').innerText(), 'Explora Chorrillos 3');
    assert.equal(await page.locator('.tour-back').getAttribute('href'), 'index.html#sedes');
    assert.equal(await page.locator('.header .brand img').count(), 1); assert.equal(await page.locator('footer').count(), 1);
    assert.match(await page.locator('meta[name=robots]').getAttribute('content'), /noindex/);
    assert.match(await page.locator('.tour-note').innerText(), /Modelo tridimensional referencial de las instalaciones\. Las características técnicas están sujetas a validación comercial\./);
    ok('página: cabecera, pie, retorno a sedes, título, nota referencial y noindex');
    assert.equal(await page.locator('.tour-canvas').count(), 1);
    assert.equal(await page.locator('[data-tour-controls]').isVisible(), true);
    const wa0 = decodeURIComponent(await page.locator('[data-tour-whatsapp]').getAttribute('href'));
    assert.ok(wa0.startsWith('https://wa.me/51981317823?text=Hola, he realizado el recorrido virtual de las instalaciones de Chorrillos 3 y me gustaría recibir información sobre sus servicios de almacenamiento y soluciones logísticas.'));
    ok('visor cargado; WhatsApp general con el número centralizado y el mensaje del brief');
    await page.click('[data-item="nave-3"]'); await page.waitForTimeout(400);
    assert.equal(await page.locator('[data-item="nave-3"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.tour-sheet-title').innerText(), 'Nave 3');
    const sheet = await page.locator('[data-tour-sheet]').innerText();
    assert.match(sheet, /4,229\.76 m²/); assert.match(sheet, /13\.47 m/); assert.match(sheet, /15\.11 m/); assert.match(sheet, /referencial/i);
    assert.doesNotMatch(sheet, /disponib|ocupad|libre|llena|posiciones|pallet|aforo|Intemperie [12]/i);
    const wa3 = decodeURIComponent(await page.locator('[data-tour-whatsapp]').getAttribute('href'));
    assert.match(wa3, /revisé la Nave 3/); assert.doesNotMatch(wa3, /disponib/i);
    ok('selección de nave: botón activo, ficha referencial (área y alturas), WhatsApp contextual sin disponibilidad');
    for (const n of ['nave-1', 'nave-2', 'nave-4', 'nave-5', 'intemperie']) { await page.click(`[data-item="${n}"]`); await page.waitForTimeout(150); assert.doesNotMatch(await page.locator('[data-tour-sheet]').innerText(), /disponib|ocupad|libre|llena|posiciones|pallet|aforo|Intemperie [12]/i); }
    ok('fichas de las 5 naves y del área exterior sin términos de disponibilidad u ocupación');
    await page.click('.tour-sheet-back'); await page.waitForTimeout(300);
    assert.equal(await page.locator('.tour-sheet-title').innerText(), 'Selecciona una instalación');
    assert.equal(await page.locator('[data-action=home]').getAttribute('aria-pressed'), 'true');
    ok('regreso a la vista general');
    await page.click('[data-action=plan]'); assert.equal(await page.locator('[data-action=plan]').getAttribute('aria-pressed'), 'true');
    await page.click('[data-action=home]'); assert.equal(await page.locator('[data-action=home]').getAttribute('aria-pressed'), 'true');
    await page.click('[data-action=roofs]'); assert.equal(await page.locator('[data-action=roofs]').getAttribute('aria-pressed'), 'true');
    await page.click('[data-action=spin]'); assert.equal(await page.locator('[data-action=spin]').getAttribute('aria-pressed'), 'true');
    await page.click('[data-action=reset]'); assert.equal(await page.locator('[data-action=roofs]').getAttribute('aria-pressed'), 'false'); assert.equal(await page.locator('[data-action=spin]').getAttribute('aria-pressed'), 'false');
    ok('vista 3D, planta, techos, giro automático y restablecer');
    await page.waitForTimeout(1500);
    assert.equal(await page.locator('[data-tour-progress]').isHidden(), true, 'el recorrido no debe iniciar solo');
    await page.click('[data-action=tour]'); await page.waitForTimeout(500);
    assert.equal(await page.locator('[data-action=tour]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.tour-sheet-title').innerText(), 'Selecciona una instalación', 'el recorrido empieza por la vista general');
    assert.match(await page.locator('[data-action=tour]').innerText(), /Detener/);
    await page.click('[data-action=tour]'); assert.equal(await page.locator('[data-action=tour]').getAttribute('aria-pressed'), 'false');
    await page.click('[data-action=tour]'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    assert.equal(await page.locator('[data-action=tour]').getAttribute('aria-pressed'), 'false');
    ok('recorrido: solo por clic, empieza en la vista general, se detiene con el botón y con Escape');
    /* Recorrido completo (pasos acortados solo en la prueba): naves → intemperie → vista general. */
    await page.evaluate(() => { window.CHANCAY_TOUR_SITES['chorrillos-3'].tour.stepMs = 700; });
    const seen = new Set();
    await page.click('[data-action=tour]');
    for (let i = 0; i < 60 && (await page.locator('[data-action=tour]').getAttribute('aria-pressed')) === 'true'; i++) { seen.add(await page.locator('.tour-sheet-title').innerText()); await page.waitForTimeout(150); }
    for (const t of ['Nave 1', 'Nave 2', 'Nave 3', 'Nave 4', 'Nave 5', 'Almacenamiento a la intemperie']) assert.ok(seen.has(t), 'el recorrido no pasó por ' + t + ': ' + [...seen]);
    assert.equal(await page.locator('.tour-sheet-title').innerText(), 'Selecciona una instalación'); assert.equal(await page.locator('[data-action=home]').getAttribute('aria-pressed'), 'true');
    ok('recorrido completo: 5 naves y área a la intemperie, retorno a la vista general');
    /* Área a la intemperie: selección desde el panel. */
    await page.click('[data-item="intemperie"]'); await page.waitForTimeout(1500);
    assert.equal(await page.locator('[data-item="intemperie"]').getAttribute('aria-pressed'), 'true');
    const yard = await page.locator('[data-tour-sheet]').innerText();
    assert.match(yard, /Almacenamiento a la intemperie/); assert.match(yard, /Área exterior destinada a soluciones de almacenamiento de mercancías que no requieren infraestructura techada/);
    assert.doesNotMatch(yard, /Superficie total|Tipos de carga|Características operativas|Servicios complementarios|m²|disponib|ocupad|libre|vac[ií]/i);
    assert.equal(await page.locator('[data-tour-sheet] dl').count(), 0, 'sin atributos pendientes de validación');
    ok('intemperie desde el panel: ficha comercial sin atributos pendientes, cifras ni disponibilidad');
    const label = page.locator('.tour-label.is-active');
    assert.equal(await label.innerText(), 'Área a la intemperie');
    assert.equal(await label.evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(200, 16, 46)');
    const sb = await page.locator('[data-tour-stage]').boundingBox(), lb = await label.boundingBox();
    const dx = Math.abs(lb.x + lb.width / 2 - (sb.x + sb.width / 2)) / sb.width, dy = Math.abs(lb.y + lb.height / 2 - (sb.y + sb.height / 2)) / sb.height;
    assert.ok(dx < 0.2 && dy < 0.25, `cámara no centrada en la zona (dx ${dx.toFixed(2)}, dy ${dy.toFixed(2)})`);
    ok('intemperie: cámara centrada sobre la zona y resaltado con el rojo corporativo');
    const waY = decodeURIComponent(await page.locator('[data-tour-whatsapp]').getAttribute('href'));
    assert.ok(waY.endsWith('Hola, he explorado las instalaciones de Chorrillos 3 mediante el recorrido virtual y me gustaría recibir información sobre sus soluciones de almacenamiento a la intemperie.'), waY);
    assert.match(await page.locator('[data-tour-cta="quote"]').getAttribute('href'), /consulta=intemperie/);
    ok('intemperie: WhatsApp contextualizado (número centralizado, sin disponibilidad) y cotización con motivo propio');
    await page.locator('[data-tour-stage]').screenshot({ path: path.join(OUT, 'tour-1440-intemperie.png') });
    /* Selección directa desde el modelo: clic sobre la superficie del área. */
    await page.click('.tour-sheet-back'); await page.waitForTimeout(1300);
    const yl = await page.evaluate(() => { const l = [...document.querySelectorAll('.tour-label')].find(e => e.textContent === 'Área a la intemperie' && !e.hidden); const r = l.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height + 14 }; });
    await page.mouse.click(yl.x, yl.y); await page.waitForTimeout(400);
    assert.equal(await page.locator('[data-item="intemperie"]').getAttribute('aria-pressed'), 'true');
    ok('intemperie: selección directa desde el modelo');
    await page.click('[data-action=reset]'); await page.waitForTimeout(300);
    assert.equal(await page.locator('.tour-sheet-title').innerText(), 'Selecciona una instalación'); assert.equal(await page.locator('[data-action=home]').getAttribute('aria-pressed'), 'true');
    ok('restablecer vista tras seleccionar el área a la intemperie');
    const canvas = page.locator('.tour-canvas'); await canvas.focus();
    for (const k of ['ArrowLeft', 'ArrowUp', '+', '-']) await page.keyboard.press(k);
    const box = await canvas.boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 20, { steps: 5 }); await page.mouse.up(); await page.mouse.wheel(0, -200);
    ok('teclado (flechas, + y −), arrastre y rueda sin errores');
    await page.locator('[data-tour-whatsapp]').click();
    const evs = await page.evaluate(() => window.__events.map(e => [e.eventName, e.messageContext, e.siteId, e.page.id]));
    assert.ok(evs.some(([n, c, s, p]) => n === 'whatsapp_clicked' && c === 'tour' && s === 'chorrillos' && p === 'virtual-tour-chorrillos-3'), JSON.stringify(evs));
    ok('analítica local: whatsapp_clicked con contexto tour, sede chorrillos y página del recorrido');
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.deepEqual(axe.violations.map(v => `${v.id}: ${v.nodes.length}`), []);
    ok('axe WCAG 2.1 AA sin violaciones (página del recorrido)');
    await context.close();
  }

  /* 3. Responsive: sin desbordes horizontales, controles y ficha accesibles. */
  for (const width of WIDTHS) {
    const context = await ctx({ viewport: { width, height: width < 768 ? 800 : 900 } }); const page = await context.newPage(); watch(page, `tour@${width}`);
    await page.goto(BASE + '/chorrillos-3.html'); await ready(page); await page.waitForTimeout(2600);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 0, `desborde horizontal de ${overflow}px a ${width}px`);
    const stage = await page.locator('[data-tour-stage]').boundingBox(); assert.ok(stage.height >= 330 && stage.width <= width, `visor ${stage.width}x${stage.height}`);
    assert.equal(await page.locator('.tour-panel-title').innerText(), 'Explora nuestras instalaciones'); assert.equal(await page.locator('[data-item]').count(), 6);
    for (const b of await page.locator('.tour-control:visible, .tour-item').all()) { const r = await b.boundingBox(); assert.ok(r.height >= 44, 'objetivo táctil < 44px'); }
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: path.join(OUT, `tour-${width}.png`), fullPage: true });
    await page.click('[data-item="nave-2"]'); await page.waitForTimeout(1500);
    await page.locator('.tour-layout').screenshot({ path: path.join(OUT, `tour-${width}-nave-2.png`) });
    await page.click('[data-item="intemperie"]'); await page.waitForTimeout(1500);
    assert.equal(await page.locator('.tour-label.is-active').isVisible(), true, `área exterior no visible al seleccionarla a ${width}px`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await page.locator('[data-tour-stage]').screenshot({ path: path.join(OUT, `tour-${width}-intemperie.png`) });
    /* Landing: tarjeta de acceso, sin visor ni Three.js. */
    const landing = await context.newPage(); watch(landing, `landing@${width}`);
    const requested = []; landing.on('request', r => requested.push(r.url()));
    await landing.goto(BASE + '/'); await landing.locator('.tour-access').scrollIntoViewIfNeeded(); await landing.waitForTimeout(700);
    assert.equal(await landing.locator('.tour-access').getAttribute('href'), 'chorrillos-3.html');
    assert.ok(!requested.some(u => /three|OrbitControls|model\.json|virtual-tour/.test(u)), 'la landing no debe cargar el visor');
    assert.ok(await landing.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `desborde en la landing a ${width}px`);
    await landing.locator('.tour-access').screenshot({ path: path.join(OUT, `landing-access-${width}.png`) });
    ok(`${width}px: 6 instalaciones, área exterior visible al seleccionarla, sin desborde, visor ${Math.round(stage.width)}×${Math.round(stage.height)}, objetivos ≥ 44px; landing con acceso y sin visor`);
    await context.close();
  }

  /* 4. Formulario existente precargado desde el recorrido (motivos de lista cerrada). */
  {
    const context = await ctx(); const page = await context.newPage(); watch(page, 'form');
    await page.goto(BASE + '/index.html?sede=chorrillos&ubicacion=chorrillos-3&consulta=visita#contacto');
    await page.waitForFunction(() => !document.querySelector('#site-inquiry').hidden);
    assert.equal(await page.locator('#site-inquiry-label').innerText(), 'Sede Chorrillos');
    assert.equal(await page.inputValue('#message'), 'Me gustaría coordinar una visita a las instalaciones de Chorrillos 3.');
    assert.equal(await page.inputValue('#service'), 'Almacenes');
    await page.goto(BASE + '/index.html?sede=chorrillos&consulta=%3Cscript%3E#contacto'); await page.waitForTimeout(300);
    assert.equal(await page.inputValue('#message'), '');
    await page.goto(BASE + '/index.html?sede=chorrillos&ubicacion=chorrillos-3&consulta=intemperie#contacto');
    await page.waitForFunction(() => document.querySelector('#message').value !== '');
    assert.equal(await page.inputValue('#message'), 'Realicé el recorrido virtual de Chorrillos 3 y me gustaría recibir información sobre almacenamiento a la intemperie.');
    ok('formulario: sede y motivo precargados (recorrido, visita, intemperie); parámetros desconocidos se ignoran');
    await context.close();
  }

  /* 5. Movimiento reducido y respaldo sin WebGL. */
  {
    const context = await ctx({ reducedMotion: 'reduce' }); const page = await context.newPage(); watch(page, 'reduced');
    await page.goto(BASE + '/chorrillos-3.html'); await ready(page);
    assert.equal(await page.locator('[data-action=spin]').isHidden(), true);
    await page.click('[data-action=tour]'); assert.equal(await page.locator('[data-action=tour]').getAttribute('aria-pressed'), 'true'); assert.equal(await page.locator('.tour-sheet-title').innerText(), 'Selecciona una instalación');
    ok('movimiento reducido: sin giro automático; el recorrido sigue disponible bajo demanda');
    await context.close();
    const ctx2 = await ctx(); const p2 = await ctx2.newPage(); watch(p2, 'nowebgl');
    await p2.addInitScript(() => { const orig = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...a) { return /webgl/.test(type) ? null : orig.call(this, type, ...a); }; });
    await p2.goto(BASE + '/chorrillos-3.html'); await p2.waitForFunction(() => /no permite/.test(document.querySelector('[data-tour-status]').textContent));
    assert.equal(await p2.locator('.tour-poster').isVisible(), true); assert.equal(await p2.locator('[data-tour-controls]').isHidden(), true);
    await p2.click('[data-item="nave-4"]'); assert.match(await p2.locator('[data-tour-sheet]').innerText(), /1,964\.88 m²/);
    ok('sin WebGL: imagen de respaldo, mensaje, selector y fichas operativos');
    await ctx2.close();
    const ctx3 = await ctx(); await ctx3.route('**/model.json', r => r.fulfill({ status: 500, body: '' })); const p3 = await ctx3.newPage();
    p3.on('pageerror', e => errors.push('modelfail: ' + e.message));
    await p3.goto(BASE + '/chorrillos-3.html'); await p3.waitForFunction(() => /No pudimos abrir/.test(document.querySelector('[data-tour-status]').textContent));
    assert.equal(await p3.locator('[data-tour-status] button').innerText(), 'Reintentar');
    ok('error de carga del modelo: mensaje y botón Reintentar');
    await ctx3.close();
  }

  await browser.close();
  const relevant = errors.filter(e => !/Failed to load resource.*500/.test(e));
  assert.deepEqual(relevant, [], 'Errores de consola:\n' + relevant.join('\n'));
  ok('sin errores de consola');
  assert.deepEqual([...new Set(external)], [], 'Solicitudes externas: ' + [...new Set(external)].join(', '));
  ok('sin solicitudes a terceros (Three.js, modelo e imágenes locales)');
  console.log(`\n${checks.length} comprobaciones OK`);
})().catch(e => { console.error('✗', e.message); process.exit(1); });
