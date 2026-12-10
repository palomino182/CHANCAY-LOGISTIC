/* Genera el fallback HTML estático desde la fuente única corporativa.
   El runtime también aplica la configuración; no se requieren builds para navegar. */
const fs = require('node:fs');
const path = require('node:path');
const config = require('../js/config.js');
const company = config.company;
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const textValues = { name: company.name, ruc: company.ruc, phone: company.phone.display, email: company.email };
const links = { phone: 'tel:' + company.phone.e164, email: 'mailto:' + company.email, website: company.website, whatsapp: 'https://wa.me/' + company.phone.e164.replace(/\D/g, '') };
const file = path.resolve(__dirname, '../index.html');
let html = fs.readFileSync(file, 'utf8');
html = html.replace(/<(span)([^>]*data-company-text="([^"]+)"[^>]*)>[\s\S]*?<\/span>/g, (_,tag,attributes,key) => `<${tag}${attributes}>${escape(textValues[key])}</${tag}>`);
html = html.replace(/<a\b([^>]*data-company-link="([^"]+)"[^>]*)>([\s\S]*?)<\/a>/g, (_,attributes,key,content) => {
  const label = attributes.match(/data-company-label="([^"]+)"/);
  attributes = attributes.replace(/\s(?:href="[^"]*"|hidden(?:="[^"]*")?)/g, '');
  attributes += key === 'whatsapp' && !company.whatsapp.confirmed ? ' hidden' : ` href="${escape(links[key])}"`;
  return `<a${attributes}>${label ? escape(textValues[label[1]]) : content}</a>`;
});
html = html.replace(/<a\b([^>]*data-official-path="([^"]*)"[^>]*)>/g, (_,attributes,relative) => `<a${attributes.replace(/\s+href="[^"]*"/,'')} href="${escape(new URL(relative, company.website).href)}">`);
html = html.replace(/<title>[^<]+<\/title>/, `<title>${escape(company.name)} | Soluciones logísticas integrales — Draft ${config.version}</title>`);
html = html.replace(/(<meta property="og:title" content=")[^"]+/, `$1${escape(company.name)} — Conectamos negocios. Movemos oportunidades.`);
html = html.replace(/Draft 0[\d.]+/g, `Draft ${config.version}`);
if (process.argv.includes('--check')) { if (html !== fs.readFileSync(file, 'utf8')) { console.error('HTML corporativo desactualizado: ejecutar npm run sync.'); process.exitCode = 1; } }
else fs.writeFileSync(file, html);
