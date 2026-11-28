/**
 * Acesso à v51 original (tag `v51-original`) para os testes de paridade.
 *
 * A v51 é 1 arquivo `index.html` com o código dentro de uma IIFE. Este módulo:
 * - lê o `index.html` da tag com `git show` (com cache em `.cache/v51/`);
 * - separa o `<script>` principal;
 * - extrai só as declarações de topo pedidas, com as dependências, e roda no Node.
 *
 * Assim os testes comparam o código novo com a v51 "ao vivo", sem valores copiados à mão.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const CACHE_DIR = path.join(ROOT, '.cache', 'v51');
export const V51_TAG = 'v51-original';

/** Lê um arquivo da tag `v51-original`. */
export function v51File(file: string, encoding: BufferEncoding | null = 'utf8'): string | Buffer {
  const cached = path.join(CACHE_DIR, file);
  if (!fs.existsSync(cached)) {
    const buf = execFileSync('git', ['show', `${V51_TAG}:${file}`], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 });
    fs.mkdirSync(path.dirname(cached), { recursive: true });
    fs.writeFileSync(cached, buf);
  }
  return encoding ? fs.readFileSync(cached, encoding) : fs.readFileSync(cached);
}

export function v51Html(): string {
  return v51File('index.html') as string;
}

/** Corpo da IIFE do `<script>` principal (o último `<script>` sem tipo). */
export function v51MainScript(): string {
  const html = v51Html();
  const start = html.lastIndexOf('<script>');
  const end = html.lastIndexOf('</script>');
  return html.slice(start + '<script>'.length, end);
}

/** Conteúdo de um `<script type="text/x-glsl" id="glsl-...">` da v51. */
export function v51Shader(key: string): string {
  const html = v51Html();
  const re = new RegExp(`<script type="text/x-glsl" id="glsl-${key}">([\\s\\S]*?)</script>`);
  const m = re.exec(html);
  if (!m) throw new Error('shader não encontrado: ' + key);
  return m[1];
}

interface Decl { name: string; start: number; end: number; node: acorn.Node }

interface Stmt { start: number; end: number; refs: string[] }

let declCache: { src: string; decls: Map<string, Decl>; stmts: Stmt[] } | null = null;

const DOM_RE = /\b(document|window|navigator|addEventListener|localStorage|setTimeout|setInterval)\b/;

function topLevel(): { src: string; decls: Map<string, Decl>; stmts: Stmt[] } {
  if (declCache) return declCache;
  const src = v51MainScript();
  const ast = acorn.parse(src, { ecmaVersion: 'latest' }) as any;
  const body = ast.body[0].expression.callee.body.body as any[];
  const decls = new Map<string, Decl>();
  for (const n of body) {
    if (n.type === 'FunctionDeclaration') decls.set(n.id.name, { name: n.id.name, start: n.start, end: n.end, node: n });
    else if (n.type === 'VariableDeclaration') {
      for (const d of n.declarations) decls.set(d.id.name, { name: d.id.name, start: d.start, end: d.end, node: d });
    }
  }
  // Instruções de topo sem DOM (exemplo: `SCENES.forEach(...)` que preenche `SCENES_BY_KEY`).
  const stmts: Stmt[] = [];
  for (const n of body) {
    if (n.type !== 'ExpressionStatement') continue;
    const code = src.slice(n.start, n.end);
    if (DOM_RE.test(code)) continue;
    const refs = new Set<string>();
    walk.full(n, (x: any) => { if (x.type === 'Identifier' && decls.has(x.name)) refs.add(x.name); });
    stmts.push({ start: n.start, end: n.end, refs: [...refs] });
  }
  declCache = { src, decls, stmts };
  return declCache;
}

/** Nomes de topo que uma declaração usa. */
function refsOf(d: Decl, decls: Map<string, Decl>): string[] {
  const out = new Set<string>();
  walk.full(d.node as any, (n: any) => {
    if (n.type === 'Identifier' && decls.has(n.name) && n.name !== d.name) out.add(n.name);
  });
  return [...out];
}

/**
 * Carrega funções e constantes da v51.
 * @param names nomes de topo pedidos.
 * @param overrides valores que substituem declarações da v51 (exemplo: `uid` determinístico).
 * @param globals objetos globais simulados (exemplo: `document`).
 */
export function loadV51<T = Record<string, any>>(
  names: string[],
  overrides: Record<string, unknown> = {},
  globals: Record<string, unknown> = {},
): T {
  const { src, decls, stmts } = topLevel();
  const need = new Set<string>();
  const usedStmts = new Set<Stmt>();
  const stack = [...names];
  for (;;) {
    while (stack.length) {
      const n = stack.pop()!;
      if (need.has(n)) continue;
      if (!decls.has(n)) throw new Error('declaração não existe na v51: ' + n);
      need.add(n);
      if (n in overrides) continue;
      for (const r of refsOf(decls.get(n)!, decls)) stack.push(r);
    }
    // Uma instrução entra quando ela usa um nome já incluído; os outros nomes dela entram junto.
    let added = false;
    for (const st of stmts) {
      if (usedStmts.has(st) || !st.refs.some((r) => need.has(r) && !(r in overrides))) continue;
      usedStmts.add(st);
      added = true;
      for (const r of st.refs) if (!need.has(r)) stack.push(r);
    }
    if (!added && !stack.length) break;
  }
  type Part = { start: number; code: string };
  const parts: Part[] = [];
  for (const n of need) {
    const d = decls.get(n)!;
    if (d.name in overrides) parts.push({ start: d.start, code: `var ${d.name} = __o[${JSON.stringify(d.name)}];` });
    else if ((d.node as any).type === 'FunctionDeclaration') parts.push({ start: d.start, code: src.slice(d.start, d.end) });
    else parts.push({ start: d.start, code: 'var ' + src.slice(d.start, d.end) + ';' });
  }
  for (const st of usedStmts) parts.push({ start: st.start, code: src.slice(st.start, st.end) });
  parts.sort((a, b) => a.start - b.start);
  const gNames = Object.keys(globals);
  const code = `"use strict";\n${parts.map((p) => p.code).join('\n')}\nreturn {${[...need].join(',')}};`;
  const fn = new Function('__o', ...gNames, code);
  return fn(overrides, ...gNames.map((g) => globals[g])) as T;
}

/** `uid` determinístico para comparar slides gerados. */
export function seqUid(prefix = 'id_t'): () => string {
  let n = 0;
  return () => `${prefix}_${++n}`;
}

/** Medida falsa e determinística do texto (o Node não tem canvas). */
export function fakeMeasure(text: string, style: string, size: number): number {
  const k = style === 'script' ? 0.42 : 0.55;
  let w = 0;
  for (const ch of String(text)) w += /[MW]/.test(ch) ? 1.3 : /[il.,']/.test(ch) ? 0.4 : 1;
  return w * size * k;
}
