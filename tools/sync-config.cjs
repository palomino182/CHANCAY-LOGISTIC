/* Genera el HTML estático de todas las páginas desde las fuentes únicas:
   js/config.js (canales), js/ethics-data.js (ética), js/promotions-data.js (barra comercial) y partials/ (cabecera y pie comunes).
   El runtime también aplica la configuración; no se requieren builds para navegar.
   Uso: npm run sync  ·  Verificación: node tools/sync-config.cjs --check */
const fs = require('node:fs');
const path = require('node:path');
const config = require('../js/config.js');
const icons = require('../js/icons.js');
const { create, escape } = require('../js/contact.js');
const ethics = require('../js/ethics.js').create(require('../js/ethics-data.js'), icons);
const contact = create(config, icons);
const units = require('../js/services-data.js').businessUnits;
const { activation } = require('../js/promotions-data.js');
const activationBar = require('../js/activation-bar.js');
const rootDir = path.resolve(__dirname, '..');
const partial = name => fs.readFileSync(path.join(rootDir, 'partials', `${name}.html`), 'utf8').replace(/^<!--[\s\S]*?-->\r?\n/, '').trimEnd();
const pages = [
  { file: 'index.html', home: '', current: null },
  { file: 'etica.html', home: 'index.html', current: 'ethics' },
  { file: 'chorrillos-3.html', home: 'index.html', current: 'virtual-tour-chorrillos-3' }
];
for (const unit of units) if (!config.whatsappMessages.units[unit.id]) console.warn(`Unidad sin mensaje de WhatsApp propio: ${unit.id} (se usará el general).`);

function render(source, page) {
  let html = source;
  const block = (name, content) => { html = html.replace(new RegExp(`(<!--${name}-->)[\\s\\S]*?(<!--/${name}-->)`, 'g'), (_, open, close) => `${open}${content}${close}`); };
  /* Plantillas comunes con enlaces relativos a la página. */
  for (const name of ['header', 'footer']) block(`partial:${name}`, partial(name).replaceAll('{{home}}', page.home).replaceAll('{{ethicsCurrent}}', page.current === 'ethics' ? ' aria-current="page"' : ''));
  block('activation-bar', activationBar.markup(activation, contact, icons, escape, page.current || 'corporate-landing', page.home));
  block('contact-channels', contact.channelsHtml());
  block('social-links', contact.socialHtml('footer'));
  block('social-header', contact.socialHtml('icons'));
  for (const [name, content] of Object.entries(ethics.blocks)) block(name, content);
  html = html.replace(/<(section|div)\b([^>]*\bdata-ethics-section="(\w+)"[^>]*)>/g, (_, tag, attributes, name) => `<${tag}${attributes.replace(/\shidden(?:="[^"]*")?/, '')}${ethics.sections[name] ? '' : ' hidden'}>`);
  /* Iconos decorativos estáticos (js/icons.js), presentes también sin JavaScript. */
  html = html.replace(/(<span\b[^>]*\bdata-icon="([a-z-]+)"[^>]*>)(?:<svg[\s\S]*?<\/svg>)?(<\/span>)/g, (_, open, name, close) => `${open}${icons.markup(name)}${close}`);
  html = html.replace(/<(span)([^>]*data-company-text="([^"]+)"[^>]*)>[\s\S]*?<\/span>/g, (_, tag, attributes, key) => `<${tag}${attributes}>${escape(contact.texts[key])}</${tag}>`);
  html = html.replace(/<a\b([^>]*data-company-link="([^"]+)"[^>]*)>([\s\S]*?)<\/a>/g, (match, attributes, key, content) => {
    if (attributes.includes('data-channel-id=')) return match; // tarjetas generadas: ya contienen su canal concreto
    const label = attributes.match(/data-company-label="([^"]+)"/);
    const context = attributes.match(/data-wa-context="([^"]+)"/);
    const waSite = attributes.match(/data-wa-site="([^"]+)"/);
    attributes = attributes.replace(/\s(?:href="[^"]*"|hidden(?:="[^"]*")?)/g, '');
    let href = contact.links[key];
    if (key === 'whatsapp' && href) href = contact.whatsappUrl(contact.message(context ? context[1] : 'general', waSite ? { site: waSite[1] } : {}));
    attributes += href ? ` href="${escape(href)}"` : ' hidden';
    return `<a${attributes}>${label ? escape(contact.texts[label[1]]) : content}</a>`;
  });
  html = html.replace(/<a\b([^>]*data-official-path="([^"]*)"[^>]*)>/g, (_, attributes, relative) => `<a${attributes.replace(/\s+href="[^"]*"/, '')} href="${escape(new URL(relative, config.company.website).href)}">`);
  if (page.file === 'index.html') html = html.replace(/<title>[^<]+<\/title>/, `<title>${escape(config.company.name)} | Soluciones logísticas integrales</title>`);
  else html = html.replace(/(<title>[^<|]+\| )[^<]+(<\/title>)/, `$1${escape(config.company.name)}$2`);
  html = html.replace(/(<meta property="og:title" content=")CHANCAY LOGISTIC/, `$1${escape(config.company.name)}`);
  return html;
}

let stale = false;
for (const page of pages) {
  const file = path.join(rootDir, page.file);
  const source = fs.readFileSync(file, 'utf8');
  const html = render(source, page);
  if (process.argv.includes('--check')) { if (html !== source) { console.error(`${page.file} desactualizado: ejecutar npm run sync.`); stale = true; } }
  else fs.writeFileSync(file, html);
}
if (process.argv.includes('--check')) { if (stale) process.exitCode = 1; else console.log(`HTML sincronizado (${pages.map(p => p.file).join(', ')}).`); }
else console.log(`Sincronizado: ${pages.map(p => p.file).join(', ')}.`);
