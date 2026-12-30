/* Ejecuta la comprobación de sincronización y todas las suites de QA en orden.
   Si el servidor local (127.0.0.1:4173) no está activo, lo inicia y lo detiene al terminar.
   Uso: npm run test:all   (resultados y capturas en docs/qa, fuera de git). */
const { spawn, spawnSync } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const suites = ['qa', 'qa-selector', 'qa-solutions', 'qa-conversion', 'qa-map', 'qa-ethics', 'qa-activation', 'qa-virtual-tour'];
const alive = () => new Promise(resolve => {
  http.get('http://127.0.0.1:4173/', res => { res.resume(); resolve(true); }).on('error', () => resolve(false));
});
const run = args => spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' }).status;

(async () => {
  require('node:fs').mkdirSync(path.join(root, 'docs/qa/screenshots'), { recursive: true });
  let server = null;
  if (!(await alive())) {
    server = spawn(process.execPath, ['tools/serve.cjs'], { cwd: root, stdio: 'ignore' });
    for (let i = 0; i < 50 && !(await alive()); i++) await new Promise(r => setTimeout(r, 100));
  }
  const results = [['sync --check', run(['tools/sync-config.cjs', '--check'])]];
  for (const suite of suites) {
    console.log(`\n▶ ${suite}`);
    results.push([suite, run([`tools/${suite}.cjs`])]);
  }
  if (server) server.kill();
  console.log('\nResumen:');
  for (const [name, status] of results) console.log(`  ${status === 0 ? 'OK   ' : 'FALLO'} ${name}`);
  process.exitCode = results.every(([, status]) => status === 0) ? 0 : 1;
})();
