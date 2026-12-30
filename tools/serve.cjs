const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.png':'image/png', '.webp':'image/webp', '.jpeg':'image/jpeg', '.txt':'text/plain', '.mp4':'video/mp4', '.webm':'video/webm', '.vtt':'text/vtt; charset=utf-8', '.svg':'image/svg+xml', '.json':'application/json; charset=utf-8' };
const server = http.createServer((req,res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + path.sep) || /(?:node_modules|\.git|docs|tools|partials)/.test(pathname)) { res.writeHead(403); res.end(); return; }
  /* Rangos de bytes para video bajo demanda (búsqueda sin descarga completa). */
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range && /\.(?:mp4|webm)$/.test(file)) {
    fs.stat(file, (error, stat) => {
      if (error) { res.writeHead(404); res.end('Not found'); return; }
      const start = range[1] ? Number(range[1]) : Math.max(0, stat.size - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), stat.size - 1) : stat.size - 1;
      if (start > end || start >= stat.size) { res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }); res.end(); return; }
      res.writeHead(206, { 'Content-Type': mime[path.extname(file)], 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'X-Robots-Tag': 'noindex, nofollow' });
      fs.createReadStream(file, { start, end }).pipe(res);
    });
    return;
  }
  fs.readFile(file, (error,data) => { res.writeHead(error ? 404 : 200, { 'Content-Type':mime[path.extname(file)] || 'application/octet-stream', 'X-Robots-Tag':'noindex, nofollow' }); res.end(error ? 'Not found' : data); });
});
server.listen(4173,'127.0.0.1',() => console.log('Local: http://127.0.0.1:4173'));
