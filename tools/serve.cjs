const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.png':'image/png', '.webp':'image/webp', '.jpeg':'image/jpeg', '.txt':'text/plain' };
const server = http.createServer((req,res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + path.sep) || /(?:node_modules|\.git|docs|tools)/.test(pathname)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (error,data) => { res.writeHead(error ? 404 : 200, { 'Content-Type':mime[path.extname(file)] || 'application/octet-stream', 'X-Robots-Tag':'noindex, nofollow' }); res.end(error ? 'Not found' : data); });
});
server.listen(4173,'127.0.0.1',() => console.log('Local: http://127.0.0.1:4173'));
