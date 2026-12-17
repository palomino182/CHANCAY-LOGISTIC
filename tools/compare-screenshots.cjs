/* Compone capturas comparativas «antes | después» a la misma escala, con rótulos.
   Uso: node tools/compare-screenshots.cjs <dir-antes> <dir-después>, rutas relativas a
   docs/draft-<versión>, p. ej. ../draft-01.4/screenshots/before-01.3 screenshots/after-01.4.
   Sin argumentos usa la comparación del Draft 01.4. */
const sharp = require('sharp');
const fs = require('node:fs');
const path = require('node:path');
const version = require('../js/config.js').version;
const [beforeArg = '../draft-01.4/screenshots/before-01.3', afterArg = '../draft-01.4/screenshots/after-01.4'] = process.argv.slice(2);
const base = path.join('docs', `draft-${version}`);
const dirs = [path.join(base, beforeArg), path.join(base, afterArg)];
const heights = dir => require(path.resolve(dir, '..', '..', `heights-${path.basename(dir)}.json`)).results;
const titles = dirs.map(dir => 'Draft ' + path.basename(dir).replace(/^.*-/, ''));
const before = heights(dirs[0]);
const after = heights(dirs[1]);
(async () => {
  for (const width of [390, 768, 1440]) {
    const scale = width === 390 ? 1 : width === 768 ? 0.6 : 0.4;
    const b = before.find(r => r.width === width), a = after.find(r => r.width === width);
    const w = Math.round(width * scale), gap = 40, top = 70;
    const load = async (dir) => sharp(path.join(dir, `${width}.png`)).resize({ width: w }).toBuffer({ resolveWithObject: true });
    const [left, right] = [await load(dirs[0]), await load(dirs[1])];
    const height = top + Math.max(left.info.height, right.info.height);
    const pct = ((1 - a.total / b.total) * 100).toFixed(1);
    const label = (x, title, detail) => `<text x="${x}" y="30" font-family="Segoe UI, Arial" font-size="20" font-weight="700" fill="#0b1f3a">${title}</text><text x="${x}" y="56" font-family="Segoe UI, Arial" font-size="15" fill="#536172">${detail}</text>`;
    const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2 + gap}" height="${top}">${label(0, titles[0], `${b.total.toLocaleString('es-PE')} px`)}${label(w + gap, titles[1], `${a.total.toLocaleString('es-PE')} px · −${pct} %`)}</svg>`);
    await sharp({ create: { width: w * 2 + gap, height, channels: 3, background: '#e9edf1' } })
      .composite([{ input: svg, left: 0, top: 0 }, { input: left.data, left: 0, top }, { input: right.data, left: w + gap, top }])
      .png().toFile(path.join(base, 'screenshots', `compare-${width}.png`));
    console.log(`compare-${width}.png`);
  }
})().catch(error => { console.error(error); process.exit(1); });
