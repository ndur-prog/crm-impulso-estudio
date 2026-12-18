// Servidor local que imita a Vercel: sirve los archivos con las MISMAS cabeceras
// de vercel.json (CSP incluida) y comprime con gzip. Así las pruebas detectan
// cualquier cosa que la política de seguridad bloquearía en producción.
// Uso: node tests/servidor.js [puerto]
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const RAIZ = path.join(__dirname, '..');
const PUERTO = Number(process.argv[2]) || 8770;
const conf = JSON.parse(fs.readFileSync(path.join(RAIZ, 'vercel.json'), 'utf8'));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.csv': 'text/csv; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const patron = (src) => new RegExp('^' + src.replace(/\(\.\*\)/g, '.*') + '$');

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let ruta = path.normalize(path.join(RAIZ, url === '/' ? 'index.html' : url));
  if (!ruta.startsWith(RAIZ)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(ruta) && fs.statSync(ruta).isDirectory()) ruta = path.join(ruta, 'index.html');
  conf.headers.filter((h) => patron(h.source).test(url)).forEach((h) => h.headers.forEach(({ key, value }) => res.setHeader(key, value)));
  if (!fs.existsSync(ruta)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('404'); }
  const tipo = TIPOS[path.extname(ruta)] || 'application/octet-stream';
  let cuerpo = fs.readFileSync(ruta);
  res.setHeader('Content-Type', tipo);
  if (!res.hasHeader('Cache-Control')) res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  if (/gzip/.test(req.headers['accept-encoding'] || '') && /text|javascript|json|svg|csv|markdown/.test(tipo)) {
    cuerpo = zlib.gzipSync(cuerpo);
    res.setHeader('Content-Encoding', 'gzip');
  }
  res.writeHead(200);
  res.end(cuerpo);
}).listen(PUERTO, () => console.log(`CRM en http://localhost:${PUERTO}/ (cabeceras de vercel.json)`));
