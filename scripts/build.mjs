// Compila src/index.html + songs/*.json + src/chords.json -> dist/index.html (un único archivo estático).
// Uso: node scripts/build.mjs          (compila)
//      node scripts/build.mjs --check  (solo valida las canciones, no escribe nada)
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');
const errors = [];

// Los tipos de acorde viven en src/chords.json; la app y este validador leen el mismo archivo.
const chords = JSON.parse(readFileSync(join(root, 'src', 'chords.json'), 'utf8'));
const QUALITIES = new Set(chords.qualities.map(x => x.q));
const ALIAS = chords.alias;
const CHORD = /^([A-G])([#b]?)(.*?)(?:\/([A-G])([#b]?))?$/;
const isStr = x => typeof x === 'string' && x.length > 0;

const songs = readdirSync(join(root, 'songs')).filter(f => f.endsWith('.json')).sort().map(f => {
  let song;
  try { song = JSON.parse(readFileSync(join(root, 'songs', f), 'utf8')); }
  catch (e) { errors.push(`${f}: JSON no válido (${e.message})`); return null; }
  if (!song || typeof song !== 'object') { errors.push(`${f}: debe ser un objeto`); return null; }
  if (f !== `${song.id}.json`) errors.push(`${f}: el nombre del archivo debe ser "${song.id}.json"`);
  for (const k of ['id', 'title', 'artist', 'key'])
    if (!isStr(song[k])) errors.push(`${f}: falta "${k}" (texto)`);
  if (!Array.isArray(song.sections) || !song.sections.length) {
    errors.push(`${f}: "sections" debe ser una lista con al menos una sección`);
    return song;
  }
  song.sections.forEach((sec, si) => {
    const where = `${f}: sección ${si + 1}`;
    if (!sec || !isStr(sec.name)) errors.push(`${where}: falta "name"`);
    if (!sec || !Array.isArray(sec.lines) || !sec.lines.length) return void errors.push(`${where}: "lines" debe ser una lista no vacía`);
    sec.lines.forEach((line, li) => {
      if (!Array.isArray(line) || !line.length) return void errors.push(`${where} fila ${li + 1}: debe ser una lista de acordes no vacía`);
      for (const c of line) {
        const m = isStr(c) && CHORD.exec(c);
        const q = m && (ALIAS[m[3]] ?? m[3]);
        if (!m || !QUALITIES.has(q)) errors.push(`${where} "${sec.name}": acorde no reconocido ${JSON.stringify(c)}`);
      }
    });
  });
  return song;
}).filter(Boolean);

const ids = songs.map(s => s.id);
for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) errors.push(`id repetido: ${id}`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
if (checkOnly) { console.log(`OK: ${songs.length} canciones válidas`); process.exit(0); }

// Versión: cada compilación local sube el número de parche en package.json.
// Con --no-bump se compila sin cambiar la versión.
const pkgPath = join(root, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
if (!process.argv.includes('--no-bump')) {
  const [maj, min, pat] = pkg.version.split('.').map(Number);
  pkg.version = `${maj}.${min}.${pat + 1}`;
  writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
}
const buildDate = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';

songs.sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title));
let html = readFileSync(join(root, 'src', 'index.html'), 'utf8');
for (const mark of ['/*SONGS*/', '/*CHORDS*/', '/*FONTS*/'])
  if (!html.includes(mark)) { console.error(`Falta el marcador ${mark} en src/index.html`); process.exit(1); }

// Fuentes incrustadas (sin depender de Google Fonts): solo el subconjunto latino.
const font = f => readFileSync(join(root, 'src', 'fonts', f)).toString('base64');
const fonts =
  `@font-face{font-family:'Figtree';font-style:normal;font-weight:400 700;font-display:swap;src:url(data:font/woff2;base64,${font('figtree-latin.woff2')}) format('woff2')}\n` +
  `@font-face{font-family:'Young Serif';font-style:normal;font-weight:400;font-display:swap;src:url(data:font/woff2;base64,${font('young-serif-latin.woff2')}) format('woff2')}`;

// "<" escapado para que ningún texto pueda cerrar la etiqueta <script>
const embed = o => JSON.stringify(o, null, 2).replace(/</g, '\u003c');
html = html.replace('/*SONGS*/', () => embed(songs)).replace('/*CHORDS*/', () => embed(chords)).replace('/*FONTS*/', () => fonts)
  .replaceAll('{{VERSION}}', pkg.version).replaceAll('{{BUILD_DATE}}', buildDate);
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'index.html'), html);
console.log(`dist/index.html v${pkg.version} listo con ${songs.length} canciones`);
