/* Genera el modelo público del recorrido virtual a partir del archivo de trabajo original.
   El original NO se versiona ni se publica: se lee desde la ruta indicada y no se modifica.
   Lista blanca: solo geometría arquitectónica. Se excluye por construcción todo dato operativo
   (ocupación, capacidades, posiciones, aforos, notas, rótulos de seguridad, mobiliario y trazos del plano).
   Uso: node tools/build-tour-model.cjs <ruta-del-html-original> [sitio]
   Salida: assets/models/<sitio>/model.json  ·  Además extrae Three.js (MIT) a assets/vendor/three/. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const [source, site = 'chorrillos-3'] = process.argv.slice(2);
if (!source || !fs.existsSync(source)) { console.error('Indica la ruta del archivo original: node tools/build-tour-model.cjs <archivo.html>'); process.exit(1); }
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(source, 'utf8');
const match = html.match(/window\.DATOS=(\{.*?\})<\/script>/s);
if (!match) { console.error('No se encontró el bloque de geometría en el archivo.'); process.exit(1); }
const D = JSON.parse(match[1]);

/* Redondeo a centímetros: suficiente para la escala del recorrido y reduce el peso. */
const r = value => Array.isArray(value) ? value.map(r) : typeof value === 'number' ? Math.round(value * 100) / 100 : value;

/* Áreas públicas: identificadores estables, sin nombres internos. Los nombres y fichas visibles
   viven en js/virtual-tour/sites/<sitio>.js (información autorizada), no en el modelo. */
const NAVES = { a1: 'nave-1', a2: 'nave-2', a2a: 'nave-2a', a2b: 'nave-2b', a3: 'nave-3', a4: 'nave-4', ar: 'nave-4-anexo', a5: 'nave-5' };
let volume = 0, tent = 0;
const areas = D.rooms.map(room => {
  if (NAVES[room.id]) return { id: NAVES[room.id], kind: 'nave', lv: r(room.lv), c: r(room.c), b: r(room.b), p: r(room.p) };
  if (room.id === 'o2') return { id: 'upper-01', kind: 'upper', lv: r(room.lv), p: r(room.p) };
  if (room.tri) return { id: `tent-${String(++tent).padStart(2, '0')}`, kind: 'tent', lv: r(room.lv), tri: r(room.tri) };
  return { id: `volume-${String(++volume).padStart(2, '0')}`, kind: 'volume', lv: r(room.lv), p: r(room.p) };
});
/* Almacenamiento a la intemperie (Draft 01.8.1): el lote exterior del plano, delimitado por los muros
   perimetrales del predio, como UNA sola zona. El original lo dibuja con un rectángulo fijo (LX0..LX1,
   LZ0..LZ1) y una cota con pendiente (ly). Se descarta su subdivisión en «Intemperie 1/2», que salía de
   la proporción de capacidades del archivo operativo: aquí no se lee ningún dato de ocupación. */
const app = html.split(/<script[^>]*>/).slice(1).map(part => part.split('</script>')[0]).find(code => code.includes('const LX0='));
const lot = app && app.match(/const LX0=(-?[\d.]+),LX1=(-?[\d.]+),LZ0=(-?[\d.]+),LZ1=(-?[\d.]+),ly=x=>([\d.]+)\+\(x-LX0\)\/\(LX1-LX0\)\*([\d.]+)/);
if (!lot) { console.error('No se encontró el lote exterior en el original: se omite el área a la intemperie.'); }
else {
  const [x0, x1, z0, z1, y0, dy] = lot.slice(1).map(Number);
  if (!(x1 > x0 && z1 > z0)) { console.error('Lote exterior inválido.'); process.exit(1); }
  areas.push({ id: 'yard-1', kind: 'yard', lv: r(y0 + dy / 2), c: r([(x0 + x1) / 2, (z0 + z1) / 2]), b: r([x0, z0, x1, z1]), p: [[r([x0, z0, x1, z0, x1, z1, x0, z1])]], grade: r([x0, y0, x1, y0 + dy]) });
}
/* Techo de las bahías abiertas del taller (en el original se calcula a partir de su recinto). */
const bays = D.rooms.find(room => room.id === 'tb');
const extraRoofs = bays ? [r([bays.b[0], bays.b[1], bays.b[2] + 0.6, bays.b[3], bays.lv + 5, bays.lv + 5.12])] : [];
/* Rótulos permitidos: solo referencias comerciales neutras (sin puertas ni elementos de seguridad). */
const MARKS = { 'Patio de maniobras': 'patio', Rampa: 'rampa' };
const marks = D.lab.filter(([text]) => MARKS[text]).map(([text, x, z, y]) => ({ key: MARKS[text], x: r(x), z: r(z), y: r(y) }));

const model = {
  schema: 1, site, units: 'm',
  terrain: r(D.terr), walls: r(D.walls), columns: r(D.cols), glass: r(D.glass), roofs: r(D.roof),
  upper: { walls: r(D.up.w), glass: r(D.up.g), slabs: r(D.up.slab), columns: r(D.up.col) },
  racks: r(D.racks), vehicles: r(D.veh), ramps: D.ramp.map(item => ({ s: r(item.s), e: r(item.e), l0: r(item.l0), l1: r(item.l1), q: r(item.q) })),
  slabs: r(D.ext), areas, extraRoofs, marks
};
/* Verificación de lista blanca: el resultado no puede contener texto libre. */
const text = JSON.stringify(model);
const strings = [...new Set(text.match(/"[^"]*"/g).map(s => s.slice(1, -1)))];
const allowed = /^(schema|site|units|m|terrain|walls|columns|glass|roofs|upper|slabs|racks|vehicles|ramps|areas|extraRoofs|marks|s|e|l0|l1|q|id|kind|lv|c|b|p|tri|grade|key|x|y|z|nave|upper|tent|volume|yard|patio|rampa|[ABCMP]|[tc]|[wens]|nave-[0-9a-z-]+|upper-\d+|tent-\d+|volume-\d+|yard-\d+|chorrillos-3)$/;
const unexpected = strings.filter(s => !allowed.test(s));
if (unexpected.length) { console.error('Texto no permitido en el modelo:', unexpected); process.exit(1); }

const outDir = path.join(root, 'assets', 'models', site);
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'model.json'), text);
/* Ninguna geometría derivada de ocupación: sin carga, cortes ni subdivisiones exteriores. */
if (areas.filter(a => a.kind === 'yard').length > 1 || /"(load|cut|i1|i2|free|occ|cap)"/.test(text)) { console.error('Geometría derivada de ocupación detectada.'); process.exit(1); }
console.log(`Modelo: assets/models/${site}/model.json (${(text.length / 1024).toFixed(0)} KB, ${areas.length} áreas, ${marks.length} rótulos)`);

/* Three.js r147 y OrbitControls (MIT, © 2010-2022 Three.js Authors), tal como vienen embebidos. */
const scripts = html.split(/<script[^>]*>/).slice(1).map(part => part.split('</script>')[0]);
const three = scripts.find(s => s.includes('Three.js Authors') && s.includes('THREE='));
const orbit = scripts.find(s => s.includes('THREE.OrbitControls = OrbitControls'));
if (three && orbit) {
  const vendor = path.join(root, 'assets', 'vendor', 'three');
  fs.mkdirSync(vendor, { recursive: true });
  const files = [['three.min.js', three.trim() + '\n'], ['OrbitControls.js', orbit.trim() + '\n']];
  for (const [name, content] of files) fs.writeFileSync(path.join(vendor, name), content);
  const revision = (three.match(/REVISION\s*=\s*"(\d+)"|const [a-z]="(\d{3})"/) || []).slice(1).find(Boolean) || '147';
  fs.writeFileSync(path.join(vendor, 'source.json'), JSON.stringify({
    version: `r${revision}`, license: 'MIT', copyright: '2010-2022 Three.js Authors', homepage: 'https://threejs.org/',
    sources: files.map(([file, content]) => ({ file, origin: file === 'three.min.js' ? 'build/three.min.js' : 'examples/js/controls/OrbitControls.js', sha256: crypto.createHash('sha256').update(content).digest('hex') }))
  }, null, 2) + '\n');
  console.log(`Three.js r${revision}: assets/vendor/three/ (three.min.js, OrbitControls.js)`);
}
