/* Draft 01.4–01.5: mide la altura total y por sección en estado inicial (selector plegado,
   sin interacción) y guarda capturas de página completa en docs/draft-<versión>. Uso:
   node tools/measure-heights.cjs <etiqueta> [página]   (servidor local activo: npm start)
   p. ej. node tools/measure-heights.cjs etica-01.5 etica.html */
const { chromium } = require('playwright');
const fs = require('node:fs');
const label = process.argv[2] || 'current';
const pagePath = process.argv[3] || '';
const dir = `docs/draft-${require('../js/config.js').version}`;
const out = `${dir}/screenshots/${label}`;
const widths = [375, 390, 768, 1024, 1440, 1920];
const heights = { 375: 812, 390: 844, 768: 1024, 1024: 768, 1440: 900, 1920: 1080 };
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  await context.route(/^(?!http:\/\/127\.0\.0\.1:4173)/, route => route.abort());
  const page = await context.newPage();
  fs.mkdirSync(out, { recursive: true });
  const results = [];
  for (const width of widths) {
    await page.setViewportSize({ width, height: heights[width] });
    await page.goto(`http://127.0.0.1:4173/${pagePath}`);
    for (const image of await page.locator('img').all()) { await image.scrollIntoViewIfNeeded(); await image.evaluate(node => node.decode().catch(() => {})); }
    await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
    await page.waitForTimeout(300);
    const data = await page.evaluate(() => ({
      total: document.documentElement.scrollHeight,
      sections: [...document.querySelectorAll('.activation-bar, body > header, main > section, main > details, body > footer')]
        .map(node => ({ id: node.id || node.className.split(' ')[0] || node.tagName.toLowerCase(), height: Math.round(node.getBoundingClientRect().height) }))
    }));
    results.push({ width, viewportHeight: heights[width], screens: +(data.total / heights[width]).toFixed(1), ...data });
    await page.screenshot({ path: `${out}/${width}.png`, fullPage: true });
  }
  fs.writeFileSync(`${dir}/heights-${label}.json`, JSON.stringify({ label, date: new Date().toISOString(), state: 'Carga inicial, selector plegado, sin interacción, imágenes decodificadas', results }, null, 2));
  for (const r of results) console.log(`${r.width}px: ${r.total}px (${r.screens} pantallas)  ` + r.sections.map(s => `${s.id}:${s.height}`).join(' | '));
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
