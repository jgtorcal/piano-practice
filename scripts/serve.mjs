// Servidor local mínimo para dist/ (localhost cuenta como página segura, así que el MIDI funciona).
// Uso: npm start   ->   http://localhost:8080
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'index.html');
const port = Number(process.env.PORT) || 8080;
createServer((req, res) => {
  if (req.url.split('?')[0] !== '/') { res.writeHead(404).end('No encontrado'); return; }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end(readFileSync(file));
}).listen(port, '127.0.0.1', () => console.log(`Abre http://localhost:${port}  (Ctrl+C para parar)`));
