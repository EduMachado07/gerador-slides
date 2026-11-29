/**
 * Servidor estático da v51 original (tag `v51-original`) para os testes de ponta a ponta.
 * Uso: node tests/e2e/servers/v51-server.mjs <porta>
 *
 * O servidor lê os arquivos direto da tag com `git show`. Só a cópia servida recebe um gancho de teste
 * (`window.__refHook`) no fim da IIFE. O gancho expõe as funções que o teste de quadros de referência usa.
 * O código da v51 no repositório não muda.
 */
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';

const TAG = 'v51-original';
const PORT = Number(process.argv[2] || 4174);
const ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.json': 'application/json' };

export const HOOK_NAMES = [
  'buildProgramFromSong', 'ensureFontsReady', 'drawTexture', 'makeDitherCanvas', 'hashStr', 'fontStringFor',
  'boldFontDef', 'scriptFontDef', 'computeSlideLayout', 'LAYOUT_STYLE', 'computeLineStartsMs', 'totalDurationMsV2',
  'STAGGER_MS', 'drawFrame', 'lineEntryOfItem',
];

const files = new Map();
function load(file) {
  if (!files.has(file)) {
    let buf;
    try { buf = execFileSync('git', ['show', `${TAG}:${file}`], { cwd: ROOT, maxBuffer: 64 << 20 }); } catch { buf = null; }
    if (buf && file === 'index.html') {
      const html = buf.toString('utf8');
      const end = '\ninit();\n\n})();\n</script>';
      if (!html.includes(end)) throw new Error('fim da IIFE da v51 não encontrado');
      buf = Buffer.from(html.replace(end, `\ninit();\nwindow.__refHook = {${HOOK_NAMES.join(',')}};\n})();\n</script>`), 'utf8');
    }
    files.set(file, buf);
  }
  return files.get(file);
}

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '');
  if (p === '' || p.endsWith('/')) p += 'index.html';
  const buf = p.includes('..') ? null : load(p);
  if (!buf) { res.writeHead(404); res.end('não encontrado'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  res.end(buf);
}).listen(PORT, () => console.log(`v51 em http://localhost:${PORT}/`));
